// ARCS · Relevance「今天的一问」验收：三条路径 × 七幕的入口、内容、键盘/Esc/焦点、记录不变、390px 溢出与截图。
// 零依赖；复用 tests/browser-harness.mjs 启动本地静态服务器与无头 Chromium。
import fs from 'node:fs';
import path from 'node:path';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const { server, url } = await startStaticServer();
const b = await launchBrowser();
// 切换路径时若旧路径已有记录会弹确认框；这里自动确认，仅测试路线切换，不改产品行为。
b.cdp.on('Page.javascriptDialogOpening', () => { b.cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });

let pass = 0, fail = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; failures.push(name); console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}

const TRACKS = [
  { id: 'h1', name: '高一新学' },
  { id: 'review', name: '复习巩固' },
  { id: 'uni', name: '大学衔接' }
];
const ACTS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'];
const CN = ['第一幕', '第二幕', '第三幕', '第四幕', '第五幕', '第六幕', '第七幕'];
const KEYWORDS = { w1: ['取件码', '柜格'], w2: ['对比度', '参数'], w3: ['码表', '瞬时速度'], w4: ['水费', '分档'], w5: ['二维码'], w6: ['地图', '折线'], w7: ['充电', '模型'] };
const FIELDS = ['label', 'title', 'scene', 'question', 'hint', 'link'];

const desktopShot = path.join(ROOT, 'screenshots', 'arcs', 'today-desktop.png');
const mobileShot = path.join(ROOT, 'screenshots', 'arcs', 'today-mobile.png');
for (const file of [desktopShot, mobileShot]) { try { fs.rmSync(file, { force: true }); } catch (e) { /* noop */ } }

const rawRecord = () => b.evaluate(`localStorage.getItem('fm:record:v1')`);
const activeTrack = () => b.evaluate(`FMStore.get().trackId`);
function stepOf(raw, track, wid) {
  try {
    const rec = JSON.parse(raw || 'null');
    const s = rec && rec.story ? rec.story[track + ':' + wid] : null;
    return { step: (s && s.step) || 0, done: !!(s && s.done) };
  } catch (e) { return { step: -1, done: false }; }
}
async function gotoAct(wid, wait = 320) {
  await b.evaluate(`location.hash='#/window/${wid}'`);
  await b.sleep(wait);
}
async function phaseInfo(track, wid) {
  return JSON.parse(await b.evaluate(`(()=>{const r=FMStore.get();const t=${JSON.stringify(track)};const wid=${JSON.stringify(wid)};const s=r.story[t+':'+wid]||{step:0};const beats=FMStoryApp.beatsOf(FMStory.EPISODES[wid],t);const bt=s.step<beats.length?beats[s.step]:null;return JSON.stringify({step:s.step||0,type:bt?bt.type:'finale',correct:bt&&bt.type==='choice'?bt.options.findIndex(o=>o.correct):-1});})()`));
}
async function advanceOne(track, wid) {
  const p = await phaseInfo(track, wid);
  if (p.type === 'choice' && p.correct >= 0) {
    await b.evaluate(`document.querySelector('[data-story-option="${p.correct}"]')?.click()`);
    await b.sleep(75);
  }
  await b.evaluate(`document.querySelector('[data-story-next]')?.click()`);
  await b.sleep(60);
}

/* 真实键盘与鼠标输入（不走 DOM 合成事件） */
async function keyEvent(type, key, code, vk, text) {
  const params = { type, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
  if (text) params.text = text;
  await b.cdp.send('Input.dispatchKeyEvent', params);
}
async function pressEnter() {
  await keyEvent('keyDown', 'Enter', 'Enter', 13, '\r');
  await keyEvent('keyUp', 'Enter', 'Enter', 13);
  await b.sleep(80);
}
async function pressSpace() {
  await keyEvent('keyDown', ' ', 'Space', 32, ' ');
  await keyEvent('keyUp', ' ', 'Space', 32);
  await b.sleep(80);
}
async function pressEscape() {
  await keyEvent('rawKeyDown', 'Escape', 'Escape', 27);
  await keyEvent('keyUp', 'Escape', 'Escape', 27);
  await b.sleep(110);
}
async function pressTab() {
  // 真实 Tab 键：由浏览器执行对话框内的默认焦点移动，而不是脚本调用 focus()。
  await keyEvent('rawKeyDown', 'Tab', 'Tab', 9);
  await keyEvent('keyUp', 'Tab', 'Tab', 9);
  await b.sleep(70);
}
async function mouseClick(x, y) {
  await b.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await b.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await b.sleep(110);
}

const ENTRY_PROBE = `(()=>{
  const shell=document.querySelector('.vn-shell');
  const entries=[...document.querySelectorAll('[data-today-entry]')];
  const dialogs=[...document.querySelectorAll('[data-today-dialog]')];
  const btn=entries[0]?.querySelector('[data-today-open]');
  const rect=btn?.getBoundingClientRect();
  const dialog=dialogs[0];
  return JSON.stringify({
    hash: location.hash,
    wid: shell?.getAttribute('data-story-window') || '',
    entries: entries.length,
    dialogs: dialogs.length,
    hasProse: !!document.querySelector('.vn-prose'),
    stageTitle: document.querySelector('.vn-scene-title h1')?.innerText || '',
    text: btn?.innerText || '',
    label: btn?.querySelector('.vn-today-open-label')?.innerText || '',
    expanded: btn?.getAttribute('aria-expanded'),
    haspopup: btn?.getAttribute('aria-haspopup'),
    controls: btn?.getAttribute('aria-controls'),
    dialogId: dialog?.id || '',
    dialogOpen: !!dialog?.open,
    rect: rect ? {x:rect.x,y:rect.y,w:rect.width,h:rect.height,right:rect.right,bottom:rect.bottom} : null,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight
  });
})()`;

const OPEN_PROBE = `(()=>{
  const shell=document.querySelector('.vn-shell');
  const btn=shell?.querySelector('[data-today-open]');
  const d=shell?.querySelector('[data-today-dialog]');
  if(!d) return JSON.stringify({missing:true});
  const hint=d.querySelector('.vn-today-hint');
  const p=d.querySelector('.vn-today-hint p');
  const r=d.getBoundingClientRect();
  const xBtn=d.querySelector('.vn-today-x')?.getBoundingClientRect();
  const back=d.querySelector('.vn-today-back')?.getBoundingClientRect();
  const sum=d.querySelector('.vn-today-hint summary')?.getBoundingClientRect();
  const active=document.activeElement;
  return JSON.stringify({
    open: !!d.open,
    modal: d.matches(':modal'),
    expanded: btn?.getAttribute('aria-expanded'),
    activeId: active?.id || '',
    activeTag: active?.tagName || '',
    activeInDialog: !!(active && d.contains(active)),
    dialogRole: d.getAttribute('role') || 'dialog',
    modalAttr: d.getAttribute('aria-modal'),
    labelledby: d.getAttribute('aria-labelledby'),
    describedby: d.getAttribute('aria-describedby'),
    titleId: d.querySelector('#vn-today-title')?.id || '',
    sceneId: d.querySelector('#vn-today-scene')?.id || '',
    title: d.querySelector('#vn-today-title')?.textContent || '',
    scene: d.querySelector('#vn-today-scene')?.textContent || '',
    question: d.querySelector('.vn-today-question-text')?.textContent || '',
    hintOpen: !!hint?.open,
    hintHeight: p ? p.getBoundingClientRect().height : 0,
    hintVisible: !!(p && hint && p.checkVisibility && p.checkVisibility()),
    detailsHeight: hint ? hint.getBoundingClientRect().height : 0,
    hintSummary: hint?.querySelector('summary')?.textContent || '',
    hintText: hint?.querySelector('p')?.textContent || '',
    linkCaption: d.querySelector('.vn-today-link span')?.textContent || '',
    linkText: d.querySelector('.vn-today-link p')?.textContent || '',
    kicker: d.querySelector('.vn-today-kicker')?.innerText || '',
    footer: d.querySelector('.vn-today-foot')?.innerText || '',
    openDialogs: document.querySelectorAll('dialog[open]').length,
    scrollW: d.scrollWidth,
    clientW: d.clientWidth,
    rect: {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom},
    xSize: xBtn ? {w:xBtn.width,h:xBtn.height} : null,
    backSize: back ? {w:back.width,h:back.height} : null,
    sumHeight: sum ? sum.height : 0,
    docScrollW: document.documentElement.scrollWidth,
    docClientW: document.documentElement.clientWidth,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight
  });
})()`;

const CLOSED_PROBE = `(()=>{
  const shell=document.querySelector('.vn-shell');
  const btn=shell?.querySelector('[data-today-open]');
  const d=shell?.querySelector('[data-today-dialog]');
  const active=document.activeElement;
  const next=document.querySelector('[data-story-next]');
  return JSON.stringify({
    open: !!d?.open,
    expanded: btn?.getAttribute('aria-expanded'),
    activeIsOpener: active === btn,
    activeTag: active?.tagName || '',
    activeClass: active?.className || '',
    entries: document.querySelectorAll('[data-today-entry]').length,
    dialogs: document.querySelectorAll('[data-today-dialog]').length,
    openDialogs: document.querySelectorAll('dialog[open]').length,
    nextExists: !!next,
    nextDisabled: !!next?.disabled,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  });
})()`;

try {
  await b.viewport(1440, 1000);
  await b.goto(url);
  await b.evaluate('localStorage.clear()');
  await b.goto(url);
  await b.sleep(260);

  // ---------- 0. 模块与七条内容 ----------
  const moduleInfo = JSON.parse(await b.evaluate(`JSON.stringify({has: !!window.FMStoryToday, version: window.FMStoryToday?.version, windows: window.FMStoryToday?.windows, content: window.FMStoryToday?.content})`));
  const content = moduleInfo.content || {};
  check('“今天的一问”自包含模块已加载，暴露七幕内容', moduleInfo.has === true && moduleInfo.version === 1 && Array.isArray(moduleInfo.windows) && moduleInfo.windows.join(',') === ACTS.join(','));
  const contentProblems = [];
  const seenTitles = new Set();
  for (let i = 0; i < ACTS.length; i++) {
    const wid = ACTS[i];
    const item = content[wid];
    if (!item) { contentProblems.push(wid + ':missing'); continue; }
    for (const field of FIELDS) {
      if (typeof item[field] !== 'string' || item[field].trim().length < 2) contentProblems.push(wid + ':' + field);
    }
    if (!item.title || !item.scene || !item.question) continue;
    if (seenTitles.has(item.title)) contentProblems.push(wid + ':duplicateTitle');
    seenTitles.add(item.title);
    for (const kw of KEYWORDS[wid]) {
      if (!(item.title + item.scene + item.question + item.hint + item.link).includes(kw)) contentProblems.push(wid + ':keyword:' + kw);
    }
    if (!item.link.includes(CN[i]) || !item.link.includes('同一关系')) contentProblems.push(wid + ':link');
    if (!item.question.includes('？')) contentProblems.push(wid + ':questionMark');
  }
  check('七条“今天的一问”字段完整、内容互不重复且各自标明与第 N 幕的同一关系', contentProblems.length === 0, JSON.stringify(contentProblems));
  check('七条问题分别落在当代日常情境（取件码/对比度/码表/水费/二维码/地图/充电）', ACTS.every(wid => KEYWORDS[wid].every(kw => FIELDS.some(field => (content[wid]?.[field] || '').includes(kw)))));

  // ---------- 1. 桌面：三条路径 × 七幕 ----------
  for (let ti = 0; ti < TRACKS.length; ti++) {
    const track = TRACKS[ti];
    if (ti === 0) {
      await b.evaluate(`document.querySelector('[data-select-track="h1"]').click()`);
      await b.sleep(430);
    } else {
      await b.evaluate(`location.hash='#/'`);
      await b.sleep(320);
      await b.evaluate(`document.querySelector('[data-select-track="${track.id}"]').click()`);
      await b.sleep(470);
    }
    const nowTrack = await activeTrack();
    check(`路径 ${track.id} 已选中`, nowTrack === track.id, nowTrack);

    for (const wid of ACTS) {
      const n = Number(wid.slice(1));
      const item = content[wid];
      await gotoAct(wid);

      // 入口：轻量、可达、只出现一次，原历史舞台与对白仍在。
      const entry = JSON.parse(await b.evaluate(ENTRY_PROBE));
      const entryOk = entry.wid === wid && entry.hash === '#/window/' + wid && entry.entries === 1 && entry.dialogs === 1
        && entry.hasProse === true && entry.dialogOpen === false
        && entry.text.includes('今天的一问') && entry.text.includes('可选') && entry.label.includes(item.label)
        && entry.expanded === 'false' && entry.haspopup === 'dialog' && entry.controls === 'vn-today-dialog' && entry.dialogId === entry.controls
        && entry.rect && entry.rect.w >= 44 && entry.rect.h >= 44 && entry.rect.x >= 0 && entry.rect.right <= entry.innerWidth
        && entry.scrollWidth <= entry.innerWidth;
      check(`[${track.id}] ${wid} 有且仅有一个“今天的一问”入口，台口历史标题与对白未被替换`, entryOk, JSON.stringify({ ...entry, stageTitle: entry.stageTitle.slice(0, 24) }));

      const rawBefore = await rawRecord();
      const stepBefore = stepOf(rawBefore, track.id, wid).step;
      const openMode = wid === 'w5' ? 'enter' : wid === 'w6' ? 'space' : 'click';

      // 打开：点击或真实键盘 Enter / Space。
      if (openMode === 'enter' || openMode === 'space') {
        await b.evaluate(`document.querySelector('[data-today-open]').focus()`);
        if (openMode === 'enter') await pressEnter(); else await pressSpace();
        await b.sleep(50);
      } else {
        await b.evaluate(`document.querySelector('[data-today-open]').click()`);
        await b.sleep(90);
      }

      const opened = JSON.parse(await b.evaluate(OPEN_PROBE));
      const contentOk = opened.open === true && opened.modal === true && opened.expanded === 'true' && opened.activeId === 'vn-today-title'
        && opened.dialogRole === 'dialog' && opened.modalAttr === 'true'
        && opened.labelledby === opened.titleId && opened.titleId === 'vn-today-title'
        && opened.describedby === opened.sceneId && opened.sceneId === 'vn-today-scene'
        && opened.title === item.title && opened.scene === item.scene && opened.question === item.question && opened.hintText === item.hint && opened.linkText === item.link
        && opened.kicker.includes('第 ' + n + ' 幕') && opened.kicker.includes(item.label)
        && opened.footer.includes('不记进度')
        && opened.openDialogs === 1
        && opened.scrollW <= opened.clientW + 1
        && opened.hintOpen === false && opened.hintVisible === false;
      check(`[${track.id}] ${wid} ${openMode === 'click' ? '点击' : openMode === 'enter' ? '键盘 Enter' : '键盘 Space'} 打开第 ${n} 幕对应内容（标题/情境/问题/提示/回扣）`, contentOk, JSON.stringify({ open: opened.open, modal: opened.modal, activeId: opened.activeId, title: opened.title, expectTitle: item.title, hintOpen: opened.hintOpen, hintVisible: opened.hintVisible }));

      // 当前拍与记录在打开后未变（先于任何后续点击）。
      const rawOpened = await rawRecord();
      check(`[${track.id}] ${wid} 打开“今天的一问”不写记录、不改当前拍`, rawOpened === rawBefore && stepOf(rawOpened, track.id, wid).step === stepBefore, `step=${stepBefore}`);

      // 可选思考提示：默认收起，点开后显示，仍不写记录。
      await b.evaluate(`document.querySelector('.vn-today-dialog .vn-today-hint summary').click()`);
      await b.sleep(60);
      const hinted = JSON.parse(await b.evaluate(OPEN_PROBE));
      check(`[${track.id}] ${wid} 思考提示默认折叠，点开后显示且不写记录`, hinted.hintOpen === true && hinted.hintVisible === true && hinted.hintHeight > 0 && hinted.hintText === item.hint && (await rawRecord()) === rawBefore);

      // 截图：桌面端在第 1 幕、提示展开、动画结束后截取视口。
      if (track.id === 'h1' && wid === 'w1') {
        await b.sleep(320);
        await b.screenshot(desktopShot);
      }

      // 关闭：七幕轮换 Esc / 关闭按钮 / 底部收起 / 点击遮罩 / 键盘 Tab + Esc。
      let closeMethod = 'Esc';
      if (wid === 'w1') { await pressEscape(); }
      else if (wid === 'w2' || wid === 'w6') { closeMethod = '关闭按钮'; await b.evaluate(`document.querySelector('.vn-today-dialog .vn-today-x').click()`); await b.sleep(110); }
      else if (wid === 'w3') { closeMethod = '底部“收起”按钮'; await b.evaluate(`document.querySelector('.vn-today-dialog .vn-today-back').click()`); await b.sleep(110); }
      else if (wid === 'w4') {
        closeMethod = '点击遮罩';
        const r = hinted.rect;
        const x = r.x > 6 ? 4 : 2;
        const y = 4;
        if (r.x <= x && x <= r.right && r.y <= y && y <= r.bottom) { console.log('WARN 遮罩点击坐标落在对话框内', JSON.stringify(r)); }
        await mouseClick(x, y);
      } else if (wid === 'w5') {
        closeMethod = 'Tab 循环 + Esc';
        let inside = true;
        const tabs = [];
        for (let k = 0; k < 3; k++) {
          await pressTab();
          const focusInfo = JSON.parse(await b.evaluate(`JSON.stringify((()=>{const d=document.querySelector('.vn-today-dialog');const a=document.activeElement;return {inDialog:!!(a&&d&&d.contains(a)),tag:a?.tagName||'',cls:a?.className||'',text:(a?.innerText||'').slice(0,18)};})())`));
          tabs.push(focusInfo);
          if (!focusInfo.inDialog) inside = false;
        }
        check(`[${track.id}] w5 Tab 焦点始终留在对话框内`, inside, JSON.stringify(tabs));
        await pressEscape();
      } else { await pressEscape(); }

      const closed = JSON.parse(await b.evaluate(CLOSED_PROBE));
      const closeOk = closed.open === false && closed.expanded === 'false' && closed.activeIsOpener === true
        && closed.entries === 1 && closed.dialogs === 1 && closed.openDialogs === 0
        && closed.scrollWidth <= closed.innerWidth;
      check(`[${track.id}] ${wid} ${closeMethod} 关闭后 aria-expanded=false、焦点回到入口、无残留弹层与横向溢出`, closeOk, JSON.stringify(closed));
      const rawClosed = await rawRecord();
      check(`[${track.id}] ${wid} 关闭后完整记录与打开前逐字节一致`, rawClosed === rawBefore, `before=${String(rawBefore).length} after=${String(rawClosed).length}`);

      // 关闭后继续读：下一步可用，拍数 +1，重绘后入口仍在且无重复。
      await advanceOne(track.id, wid);
      const rawNext = await rawRecord();
      const afterNext = stepOf(rawNext, track.id, wid);
      const post = JSON.parse(await b.evaluate(CLOSED_PROBE));
      const nextOk = afterNext.step === stepBefore + 1 && rawNext !== rawBefore && post.entries === 1 && post.dialogs === 1
        && post.openDialogs === 0 && post.nextExists === true && post.nextDisabled === false && post.expanded === 'false';
      check(`[${track.id}] ${wid} 关闭后可继续阅读：下一拍 ${stepBefore}→${afterNext.step}，重绘后入口仍唯一`, nextOk, JSON.stringify({ stepBefore, afterNext, entries: post.entries, dialogs: post.dialogs, nextDisabled: post.nextDisabled }));

      // 第 1 幕高一新学：连续翻三拍后入口仍可再次打开（验证每次重绘后的增强与销毁清理）。
      if (track.id === 'h1' && wid === 'w1') {
        let guardOk = true;
        let expectStep = afterNext.step;
        for (let k = 0; k < 2; k++) {
          await advanceOne(track.id, wid);
          const s = stepOf(await rawRecord(), track.id, wid).step;
          const p = JSON.parse(await b.evaluate(CLOSED_PROBE));
          if (s !== expectStep + 1 || p.entries !== 1 || p.dialogs !== 1 || p.openDialogs !== 0) guardOk = false;
          expectStep = s;
        }
        check('[h1] w1 连续翻拍不被“今天的一问”卡住，重绘后入口始终唯一', guardOk);
        const rawReopen = await rawRecord();
        await b.evaluate(`document.querySelector('[data-today-open]').click()`);
        await b.sleep(90);
        const reopened = JSON.parse(await b.evaluate(OPEN_PROBE));
        const reopenOk = reopened.open === true && reopened.modal === true && reopened.title === item.title && reopened.openDialogs === 1;
        await pressEscape();
        const closedAgain = JSON.parse(await b.evaluate(CLOSED_PROBE));
        check('[h1] w1 连续翻拍后仍能重开弹层并用 Esc 关闭，焦点归位、记录不变', reopenOk && closedAgain.open === false && closedAgain.activeIsOpener === true && (await rawRecord()) === rawReopen);
      }
    }
  }

  // ---------- 2. 390px 手机：三条路径 × 七幕无横向溢出、触控区足够、Esc 可达 ----------
  await b.viewport(390, 844);
  await b.sleep(220);
  for (let ti = 0; ti < TRACKS.length; ti++) {
    const track = TRACKS[ti];
    await b.evaluate(`location.hash='#/'`);
    await b.sleep(300);
    await b.evaluate(`document.querySelector('[data-select-track="${track.id}"]').click()`);
    await b.sleep(450);

    for (const wid of ACTS) {
      const item = content[wid];
      await gotoAct(wid);
      const entry = JSON.parse(await b.evaluate(ENTRY_PROBE));
      const entryOk = entry.entries === 1 && entry.dialogs === 1 && entry.dialogOpen === false && entry.wid === wid
        && entry.hash === '#/window/' + wid
        && entry.scrollWidth <= entry.innerWidth && entry.bodyScrollWidth <= entry.innerWidth
        && entry.rect && entry.rect.x >= 0 && entry.rect.right <= entry.innerWidth && entry.rect.w >= 44 && entry.rect.h >= 44
        && entry.text.includes('今天的一问') && entry.label.includes(item.label);
      check(`[390px ${track.id}] ${wid} 入口在视口内、无横向溢出、触控区 ≥44px`, entryOk, JSON.stringify({ innerWidth: entry.innerWidth, scrollWidth: entry.scrollWidth, bodyScrollWidth: entry.bodyScrollWidth, rect: entry.rect }));

      const rawBefore = await rawRecord();
      const stepBefore = stepOf(rawBefore, track.id, wid).step;
      // 手机端用真实鼠标点击入口中心（390px 视口下 Chrome 移动仿真）。
      const cx = entry.rect.x + entry.rect.w / 2, cy = entry.rect.y + entry.rect.h / 2;
      await mouseClick(cx, cy);
      await b.sleep(80);
      const opened = JSON.parse(await b.evaluate(OPEN_PROBE));
      // 展开提示以检查真实内容高度；顺带作为手机截图（w3 水费）。
      await b.evaluate(`document.querySelector('.vn-today-dialog .vn-today-hint summary').click()`);
      await b.sleep(70);
      if (track.id === 'uni' && wid === 'w3') {
        await b.sleep(330);
        await b.screenshot(mobileShot);
      }
      const openedHint = JSON.parse(await b.evaluate(OPEN_PROBE));
      const rectOk = openedHint.rect.x >= -0.5 && openedHint.rect.right <= openedHint.innerWidth + 0.5 && openedHint.rect.w <= openedHint.innerWidth;
      const innerOk = openedHint.scrollW <= openedHint.clientW + 1 && openedHint.docScrollW <= openedHint.docClientW;
      const touchOk = openedHint.xSize && openedHint.xSize.w >= 44 && openedHint.xSize.h >= 44
        && openedHint.backSize && openedHint.backSize.w >= 44 && openedHint.backSize.h >= 44
        && openedHint.sumHeight >= 44;
      const textOk = opened.open === true && opened.modal === true && opened.title === item.title && opened.hintText === item.hint && openedHint.hintOpen === true && openedHint.hintVisible === true && openedHint.hintHeight > 0;
      check(`[390px ${track.id}] ${wid} 弹层文字与提示完整、视口内无横向溢出、关闭与提示触控区 ≥44px`, rectOk && innerOk && touchOk && textOk, JSON.stringify({ rect: openedHint.rect, innerWidth: openedHint.innerWidth, scrollW: openedHint.scrollW, clientW: openedHint.clientW, docScrollW: openedHint.docScrollW, docClientW: openedHint.docClientW, x: openedHint.xSize, back: openedHint.backSize, sum: openedHint.sumHeight, textOk }));
      const rawOpened = await rawRecord();
      await pressEscape();
      const closed = JSON.parse(await b.evaluate(CLOSED_PROBE));
      const rawClosed = await rawRecord();
      const closeOk = closed.open === false && closed.expanded === 'false' && closed.activeIsOpener === true && closed.openDialogs === 0
        && closed.scrollWidth <= closed.innerWidth && rawClosed === rawBefore && stepOf(rawClosed, track.id, wid).step === stepBefore;
      check(`[390px ${track.id}] ${wid} Esc 关闭后焦点归位、记录与当前拍不变、无残留溢出`, closeOk && rawOpened === rawBefore, JSON.stringify({ closed, stepBefore }));
    }
  }

  // ---------- 3. 减少动态效果 ----------
  await b.viewport(1440, 1000);
  await b.sleep(180);
  await b.evaluate(`location.hash='#/window/w1'`);
  await b.sleep(320);
  await b.cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await b.evaluate(`document.querySelector('[data-today-open]').click()`);
  await b.sleep(80);
  const rmMedia = JSON.parse(await b.evaluate(`JSON.stringify((()=>{const d=document.querySelector('.vn-today-dialog');const btn=document.querySelector('[data-today-open]');const card=document.querySelector('.vn-today-card');return {open:!!d?.open,anim:getComputedStyle(d).animationName,backdropAnim:getComputedStyle(d,'::backdrop').animationName,cardAnim:getComputedStyle(card).animationName,transition:getComputedStyle(btn).transitionDuration};})())`));
  await pressEscape();
  await b.cdp.send('Emulation.setEmulatedMedia', { features: [] });
  const nearZero = value => String(value).split(',').every(part => parseFloat(part) <= 0.001);
  check('prefers-reduced-motion：弹层与遮罩无入场动画，入口无过渡', rmMedia.open === true && rmMedia.anim === 'none' && rmMedia.backdropAnim === 'none' && rmMedia.cardAnim === 'none' && nearZero(rmMedia.transition), JSON.stringify(rmMedia));
  await b.evaluate(`document.body.classList.add('reduce-motion'); document.querySelector('[data-today-open]').click()`);
  await b.sleep(80);
  const rmBody = JSON.parse(await b.evaluate(`JSON.stringify((()=>{const d=document.querySelector('.vn-today-dialog');const btn=document.querySelector('[data-today-open]');return {open:!!d?.open,anim:getComputedStyle(d).animationName,backdropAnim:getComputedStyle(d,'::backdrop').animationName,transition:getComputedStyle(btn).transitionDuration};})())`));
  await pressEscape();
  await b.evaluate(`document.body.classList.remove('reduce-motion')`);
  check('body.reduce-motion：弹层与遮罩无入场动画，入口无过渡', rmBody.open === true && rmBody.anim === 'none' && rmBody.backdropAnim === 'none' && nearZero(rmBody.transition), JSON.stringify(rmBody));

  // ---------- 4. 截图落盘与零错误 ----------
  const desktopStat = fs.existsSync(desktopShot) ? fs.statSync(desktopShot).size : 0;
  const mobileStat = fs.existsSync(mobileShot) ? fs.statSync(mobileShot).size : 0;
  check('桌面截图与 390px 手机截图已保存为 PNG', desktopStat > 15000 && mobileStat > 15000, JSON.stringify({ desktopShot, desktopStat, mobileShot, mobileStat }));
  check('全程没有控制台/运行时/资源加载错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 5)));
} catch (e) {
  fail++;
  failures.push('未捕获异常');
  console.log('FAIL  未捕获异常 — ' + (e.stack || e));
} finally {
  await b.close();
  server.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('失败项：' + failures.join(' | ')); process.exitCode = 1; }
