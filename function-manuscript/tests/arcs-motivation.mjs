// ARCS 动机评价验收：证据册「学习感受速记」真实点击、键盘、刷新、导出导入、清空重置与 390px 布局。
// 运行：node tests/arcs-motivation.mjs （在 function-manuscript 目录下）
import fs from 'node:fs';
import path from 'node:path';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const BLANK = { attention: null, relevance: null, confidence: null, satisfaction: null, savedAt: null };
const META = [
  { key: 'attention', letter: 'A', name: '注意力', statement: '这七幕里，我有几次真的想知道“接下来呢？”' },
  { key: 'relevance', letter: 'R', name: '相关性', statement: '我能把这套内容和我自己的生活或兴趣联系起来。' },
  { key: 'confidence', letter: 'C', name: '信心', statement: '遇到看不懂或答错的地方，我知道可以从哪一步再试。' },
  { key: 'satisfaction', letter: 'S', name: '满意', statement: '走完或走过这一幕幕，我能说出一点自己真实的收获。' }
];
const SHOT_DIR = path.join(ROOT, 'screenshots', 'arcs');
let pass = 0, fail = 0;
const failed = [];
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log('PASS ' + name + (detail ? ' — ' + detail : '')); }
  else { fail++; failed.push(name); console.log('FAIL ' + name + (detail ? ' — ' + String(detail).replace(/\s+/g, ' ').slice(0, 420) : '')); }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const j = (v) => JSON.stringify(v);

const { server, url } = await startStaticServer();
const b = await launchBrowser();
b.cdp.on('Page.javascriptDialogOpening', () => { b.cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });

const ev = (code) => b.evaluate(code);
async function reloadPage(wait = 330) {
  const loaded = b.cdp.once('Page.loadEventFired');
  await b.cdp.send('Page.reload', { ignoreCache: true });
  await loaded;
  await b.sleep(wait);
  await ev("document.documentElement.style.scrollBehavior='auto'");
}
async function getRec() { return JSON.parse(await ev('JSON.stringify(FMStore.get())')); }
function learningOf(rec) { const { updatedAt, motivation, ...rest } = rec; return rest; }
async function getLearning() { return learningOf(await getRec()); }
async function statsText() {
  return ev("(document.querySelector('.report-summary')?.innerText || '') + '||' + (document.querySelector('.report-section')?.innerText || '')");
}
async function stateLite() {
  return JSON.parse(await ev(`JSON.stringify((()=>{
    const rec = FMStore.get();
    const raw = JSON.parse(localStorage.getItem(FMStore.KEY) || 'null');
    const box = document.querySelector('[data-motivation]');
    const checked = {};
    if (box) box.querySelectorAll('input[data-motivation-key]:checked').forEach(i => { checked[i.dataset.motivationKey] = Number(i.value); });
    return {
      hash: location.hash,
      motivation: rec.motivation,
      localMotivation: raw ? raw.motivation : undefined,
      checked, selectedCount: box ? box.querySelectorAll('.motivation-option.is-selected').length : -1,
      status: box ? box.querySelector('[data-motivation-status]')?.textContent || '' : '',
      saveDisabled: box ? box.querySelector('[data-motivation-save]')?.disabled : null,
      clearDisabled: box ? box.querySelector('[data-motivation-clear]')?.disabled : null,
      hintsHidden: box ? box.querySelector('[data-motivation-hints]')?.hidden : null,
      hintsText: box ? box.querySelector('[data-motivation-hints]')?.innerText || '' : '',
      printText: box ? box.querySelector('[data-motivation-print]')?.textContent || '' : '',
      toast: document.getElementById('fm-toast')?.textContent || ''
    };
  })())`));
}
async function clickReal(selector) {
  await ev(`(()=>{ const el = document.querySelector(${j(selector)}); if (!el) throw new Error('missing click target'); el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); })()`);
  await b.sleep(90);
  const info = JSON.parse(await ev(`(()=>{
    const el = document.querySelector(${j(selector)});
    if (!el) return JSON.stringify({ missing: true });
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return JSON.stringify({ x, y, w: r.width, h: r.height, insideViewport: x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight, topTag: top ? top.tagName + '.' + String(top.className || '') : 'none', coveredBy: top && top !== el && !el.contains(top) && !(el.closest('label') && el.closest('label').contains(top)) ? top.tagName + '.' + String(top.className || '') : '' });
  })()`));
  if (info.missing || !info.insideViewport) throw new Error('click target not clickable: ' + selector + ' ' + j(info));
  await b.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: info.x, y: info.y });
  await b.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: info.x, y: info.y, button: 'left', buttons: 1, clickCount: 1 });
  await b.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: info.x, y: info.y, button: 'left', buttons: 0, clickCount: 1 });
  await b.sleep(130);
  return info;
}
async function pressKey(key, code, vk) {
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await b.sleep(130);
}
async function layoutProbe() {
  return JSON.parse(await ev(`JSON.stringify((()=>{
    const sec = document.querySelector('#motivation');
    const box = sec.querySelector('[data-motivation]');
    const items = [...box.querySelectorAll('.motivation-item')];
    const digits = [...box.querySelectorAll('.motivation-digit')].map(d => d.getBoundingClientRect());
    const r0 = items[0].getBoundingClientRect(), r1 = items[1].getBoundingClientRect();
    const firstScale = [...items[0].querySelectorAll('.motivation-digit')].map(d => d.getBoundingClientRect());
    const firstHead = items[0].querySelector('.motivation-head').getBoundingClientRect();
    const firstScaleBox = items[0].querySelector('.motivation-scale').getBoundingClientRect();
    const bad = [...box.querySelectorAll('*')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -0.5 || r.right > innerWidth + 0.5); }).map(el => el.tagName + '.' + String(el.className || ''));
    const clipped = [box, ...items].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => String(el.className || el.tagName));
    const sr = sec.getBoundingClientRect();
    return {
      iw: innerWidth, cw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth,
      secLeft: sr.left, secRight: sr.right, secWidth: sr.width, secHeight: sr.height, secTopPage: sr.top + scrollY,
      boxSW: box.scrollWidth, boxCW: box.clientWidth,
      itemColumns: Math.abs(r0.top - r1.top) < 1 ? 2 : 1,
      itemSideBySide: firstHead.right <= firstScaleBox.left + 1 && firstHead.top < firstScaleBox.bottom && firstHead.bottom > firstScaleBox.top,
      scaleTops: new Set(firstScale.map(r => Math.round(r.top))).size,
      scaleCount: firstScale.length,
      digitMinW: Math.min(...digits.map(r => r.width)), digitMinH: Math.min(...digits.map(r => r.height)),
      bad, clipped,
      printedDisplay: getComputedStyle(box.querySelector('[data-motivation-print]')).display
    };
  })())`));
}
async function clipShot(file, padTopBottom = 24) {
  const m = JSON.parse(await ev(`(()=>{ window.scrollTo(0, 0); const r = document.querySelector('#motivation').getBoundingClientRect(); return JSON.stringify({ top: r.top + scrollY, height: r.height, width: document.documentElement.clientWidth, docH: document.documentElement.scrollHeight }); })()`));
  const y = Math.max(0, Math.floor(m.top - padTopBottom));
  const height = Math.min(Math.ceil(m.height + padTopBottom * 2), Math.ceil(m.docH - y));
  const r = await b.cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: 0, y, width: m.width, height, scale: 1 } });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  return { bytes: fs.statSync(file).size, width: m.width, height, y };
}

try {
  await b.goto(url);
  await b.sleep(120);

  // ---------- 1. 旧记录兼容：种入真实学习数据与偏好，再删掉 motivation 字段 ----------
  const seedInfo = JSON.parse(await ev(`(() => {
    FMStore.resetAll();
    const iso = new Date(Date.now() - 3600 * 1000).toISOString();
    FMStore.update(rec => {
      rec.trackId = 'h1';
      rec.currentWindowId = 'w2';
      rec.started = true;
      rec.notes = '这段札记在填写速记之前就存在。';
      rec.prefs.reduceMotion = true;
      rec.prefs.dyslexic = true;
      rec.responses['w1-h1-1'] = { attempts: [{ answer: 0, correct: true, hintsUsed: 0, at: iso }], hintsRevealed: 0, mastery: 'independent', firstCorrect: true };
      rec.reflections['h1:w1:reflection'] = '函数是让每个输入有唯一输出的对应。';
      rec.assessments.pre.answers['h1-pre-1'] = { answer: 0, correct: true, at: iso };
      rec.assessments.pre.completedAt = iso;
      rec.story['h1:w1'] = { flowVersion: 4, step: 3, done: true, choices: {}, demos: {}, completedAt: iso };
    });
    const raw = JSON.parse(localStorage.getItem('fm:record:v1'));
    delete raw.motivation;
    localStorage.setItem('fm:record:v1', JSON.stringify(raw));
    return JSON.stringify({ hasMotivation: 'motivation' in raw, hasAnswer: !!raw.responses['w1-h1-1'], prefs: raw.prefs });
  })()`));
  check('历史记录没有 motivation 字段仍能构造（旧记录兼容前置）', seedInfo.hasMotivation === false && seedInfo.hasAnswer === true && seedInfo.prefs.reduceMotion === true && seedInfo.prefs.dyslexic === true, j(seedInfo));

  await b.goto(url);
  await b.sleep(220);
  await ev("location.hash='#/report'");
  await b.sleep(480);
  await ev("document.documentElement.style.scrollBehavior='auto'");

  const legacy = JSON.parse(await ev(`JSON.stringify((()=>{
    const rec = FMStore.get();
    const sec = document.querySelector('#motivation');
    const raw = JSON.parse(localStorage.getItem(FMStore.KEY));
    return {
      hash: location.hash, hasSection: !!sec, mot: rec.motivation,
      rawStillOld: !('motivation' in raw),
      checked: sec ? sec.querySelectorAll('input[data-motivation-key]:checked').length : -1,
      radios: sec ? sec.querySelectorAll('input[type="radio"]').length : -1,
      fieldsets: sec ? sec.querySelectorAll('fieldset').length : -1,
      status: sec ? sec.querySelector('[data-motivation-status]')?.textContent : '',
      saveDisabled: sec ? sec.querySelector('[data-motivation-save]')?.disabled : null,
      clearDisabled: sec ? sec.querySelector('[data-motivation-clear]')?.disabled : null,
      hintsHidden: sec ? sec.querySelector('[data-motivation-hints]')?.hidden : null,
      fixtureAccepted: !!(rec.responses['w1-h1-1'] && rec.responses['w1-h1-1'].mastery === 'independent' && rec.story['h1:w1'] && rec.story['h1:w1'].done && rec.assessments.pre.completedAt && rec.assessments.pre.answers['h1-pre-1'] && rec.reflections['h1:w1:reflection'] && rec.notes === '这段札记在填写速记之前就存在。' && rec.currentWindowId === 'w2'),
      prefs: rec.prefs
    };
  })())`));
  check('旧记录打开证据册：动机自动补为空白快照，不误报已保存', legacy.hasSection === true && same(legacy.mot, BLANK) && legacy.rawStillOld === true && legacy.radios === 20 && legacy.fieldsets === 4 && legacy.checked === 0 && legacy.status === '尚未保存 · 只在本机' && legacy.saveDisabled === true && legacy.clearDisabled === true && legacy.hintsHidden === true, j(legacy));
  check('种入的作答、掌握、前后测、反思、故事进度与札记真实保留（夹具有效）', legacy.fixtureAccepted === true && legacy.prefs.reduceMotion === true && legacy.prefs.dyslexic === true, j({ fixtureAccepted: legacy.fixtureAccepted, prefs: legacy.prefs }));

  const baselineLearning = await getLearning();
  const baselineStats = await statsText();

  // ---------- 2. 位置、提示语与 ARIA 结构 ----------
  const structure = JSON.parse(await ev(`JSON.stringify((()=>{
    const sec = document.querySelector('#motivation');
    const sections = [...document.querySelectorAll('.report-section')];
    const eyebrows = sections.map(s => s.querySelector(':scope > .section-head .eyebrow')?.textContent.trim() || '');
    return {
      eyebrows, index: sections.indexOf(sec),
      title: document.querySelector('#motivation-title')?.textContent || '',
      labelledBy: sec.getAttribute('aria-labelledby') || '',
      sectionText: sec.innerText,
      saveText: sec.querySelector('[data-motivation-save]')?.textContent.trim() || '',
      statusRole: sec.querySelector('[data-motivation-status]')?.getAttribute('role') || '',
      statusLive: sec.querySelector('[data-motivation-status]')?.getAttribute('aria-live') || '',
      printDisplay: getComputedStyle(sec.querySelector('[data-motivation-print]')).display,
      printText: sec.querySelector('[data-motivation-print]')?.textContent || '',
      items: [...sec.querySelectorAll('.motivation-item')].map(it => ({
        key: it.dataset.motivationItem,
        legend: it.querySelector('legend')?.textContent || '',
        legendSr: it.querySelector('legend')?.classList.contains('sr-only') === true,
        name: it.querySelector('input')?.name || '',
        types: [...new Set([...it.querySelectorAll('input')].map(i => i.type))],
        values: [...it.querySelectorAll('input')].map(i => i.value),
        labels: [...it.querySelectorAll('input')].map(i => i.getAttribute('aria-label') || ''),
        checked: [...it.querySelectorAll('input')].filter(i => i.checked).length,
        visibleHead: it.querySelector('.motivation-head')?.innerText || ''
      }))
    };
  })())`));
  const expectedEyebrows = ['A / 选做工坊 · 四个核心维度 + 观景', 'B / 七幕情景与工坊证据总览', 'C / 下一步', 'D / 前后测', 'E / 你的话', 'F / 学习感受速记 · ARCS', 'G / 打开方式与数据'];
  check('速记位于反思（E）之后、阅读偏好与记录管理（G）之前', same(structure.eyebrows, expectedEyebrows) && structure.index === 5, j(structure.eyebrows));
  check('标题、区块名与不装懂的自评声明清晰可见', structure.title === '这一趟，我觉得……' && structure.labelledBy === 'motivation-title' && structure.sectionText.includes('这是学习感受自评，不是成绩，也不作为掌握证据/排名；可以跳过。') && structure.sectionText.includes('结果只保存在本机') && structure.sectionText.includes('不会写入前后测、工坊掌握或七幕进度') && structure.sectionText.includes('不是测验，也不用等七幕走完') && structure.sectionText.includes('1 = 完全不像我') && structure.sectionText.includes('5 = 非常像我') && structure.saveText === '保存这条速记', j({ title: structure.title, labelledBy: structure.labelledBy }));
  check('保存状态是 aria-live 的 status，屏幕打印摘要默认 display:none', structure.statusRole === 'status' && structure.statusLive === 'polite' && structure.printDisplay === 'none' && structure.printText.includes('尚未填写（可选，不计成绩）'), j({ role: structure.statusRole, live: structure.statusLive, printDisplay: structure.printDisplay }));
  let itemsOk = structure.items.length === 4;
  const perItem = [];
  structure.items.forEach((it, idx) => {
    const m = META[idx];
    const ok = it.key === m.key && it.legendSr && it.legend.includes(m.letter + ' · ' + m.name) && it.legend.includes(m.statement) && it.legend.includes('1 = 完全不像我') && it.legend.includes('5 = 非常像我') && it.types.length === 1 && it.types[0] === 'radio' && it.values.join(',') === '1,2,3,4,5' && it.name === 'fm-motivation-' + m.key && it.labels.length === 5 && it.labels[0] === m.name + '：1，完全不像我' && it.labels[4] === m.name + '：5，非常像我' && it.labels.every((l, n) => l.includes(m.name + '：' + (n + 1)) && !l.includes('分')) && it.checked === 0 && it.visibleHead.includes(m.letter) && it.visibleHead.includes(m.name) && it.visibleHead.includes(m.statement);
    if (!ok) itemsOk = false;
    perItem.push(ok ? 'ok' : j(it));
  });
  check('四个陈述分别对应 A/R/C/S，各有 5 个原生 radio（同名一组、ARIA 名称完整、互不共享 name）', itemsOk && new Set(structure.items.map(i => i.name)).size === 4, perItem.join(' | '));

  // ---------- 3. 真实鼠标点击：选 A=4 ----------
  const clickA4 = await clickReal('input[data-motivation-key="attention"][value="4"]');
  let s = await stateLite();
  check('真实鼠标点选 A 注意力=4：仅该组选中，草稿不自动写入记录', same(s.checked, { attention: 4 }) && s.selectedCount === 1 && same(s.motivation, BLANK) && (!s.localMotivation || same(s.localMotivation, BLANK)) && s.status === '尚未保存 · 只在本机 · 已选 1 / 4 项' && s.saveDisabled === false && s.clearDisabled === false, j({ info: clickA4, checked: s.checked, status: s.status, saveDisabled: s.saveDisabled }));

  // ---------- 4. 键盘方向键：同一组 A 4→5，仍为单选 ----------
  const focused = await ev(`(()=>{ const el = document.querySelector('input[data-motivation-key="attention"][value="4"]'); el.focus(); return document.activeElement === el && el.checked; })()`);
  await pressKey('ArrowRight', 'ArrowRight', 39);
  s = await stateLite();
  check('键盘方向键可在 A 组内改选 4→5，仍只有 1 个选中，未保存前记录保持空白', focused === true && same(s.checked, { attention: 5 }) && s.selectedCount === 1 && s.status === '尚未保存 · 只在本机 · 已选 1 / 4 项' && same(s.motivation, BLANK) && s.saveDisabled === false, j({ focused, checked: s.checked, status: s.status }));

  // ---------- 5. 真实鼠标点击 C=2：允许部分作答 ----------
  await clickReal('input[data-motivation-key="confidence"][value="2"]');
  s = await stateLite();
  check('可只填部分项：真实点击 C 信心=2 后已选 2/4，可保存但尚未写入存储', same(s.checked, { attention: 5, confidence: 2 }) && s.selectedCount === 2 && s.status === '尚未保存 · 只在本机 · 已选 2 / 4 项' && s.saveDisabled === false && same(s.motivation, BLANK) && (!s.localMotivation || same(s.localMotivation, BLANK)), j({ checked: s.checked, status: s.status }));

  // ---------- 6. 保存（部分作答），仅动机字段变化 ----------
  await clickReal('[data-motivation-save]');
  let full = await getRec();
  const snap1 = full.motivation;
  s = await stateLite();
  const savedAt1 = typeof snap1.savedAt === 'string' && snap1.savedAt.length <= 40 && !isNaN(Date.parse(snap1.savedAt));
  check('保存部分作答：record 与 localStorage 同步为 A5/C2，未答项为 null，savedAt 为合法 ISO 时间', snap1.attention === 5 && snap1.confidence === 2 && snap1.relevance === null && snap1.satisfaction === null && savedAt1 && same(s.localMotivation, snap1) && Object.keys(snap1).join(',') === 'attention,relevance,confidence,satisfaction,savedAt', j(snap1));
  check('保存后反馈：已保存 · 只在本机 · 已填 2/4 项（其余留空），非动画 toast', s.status.startsWith('已保存 · 只在本机 · 已填 2 / 4 项（其余留空）') && s.hintsHidden === false && s.toast === '学习感受速记已保存在本机。' && s.selectedCount === 2, j({ status: s.status, toast: s.toast, hintsHidden: s.hintsHidden }));
  check('只给出低分项的下一步提示（C 信心），并明确不是心理测评或诊断', s.hintsText.includes('下一步的小提示（可选）') && s.hintsText.includes('如果信心还不稳') && !s.hintsText.includes('如果注意力还不太集中') && s.hintsText.includes('不是心理测评或诊断') && s.hintsText.includes('不会改变成绩、掌握证据或排名'), s.hintsText);
  check('打印摘要按 1–5 快照输出，未填项明确写“未填”', s.printText.includes('学习感受速记（自评，不计成绩）') && s.printText.includes('注意力 5 / 5') && s.printText.includes('相关性 未填') && s.printText.includes('信心 2 / 5') && s.printText.includes('满意 未填'), s.printText);
  let currentLearning = await getLearning();
  check('保存动机不改变任何学习数据（进度/作答/掌握/前后测/反思/故事/札记/偏好）', same(currentLearning, baselineLearning), 'diff=' + j(Object.keys(currentLearning).filter(k => !same(currentLearning[k], baselineLearning[k]))));
  check('证据册可见总览/工坊统计与保存前逐字一致', (await statsText()) === baselineStats, '');
  check('保存仅写 fm:record:v1 一个键', (await ev('Object.keys(localStorage).join(",")')) === 'fm:record:v1', await ev('Object.keys(localStorage).join(",")'));

  // ---------- 7. 刷新后仍保留 ----------
  await reloadPage(350);
  s = await stateLite();
  full = await getRec();
  const afterReload = JSON.parse(await ev(`JSON.stringify({ reduce: document.body.classList.contains('reduce-motion'), dys: document.body.classList.contains('dyslexic'), sections: [...document.querySelectorAll('.report-section')].map(x => x.id || 'x').join(',') })`));
  check('刷新后 UI 恢复 A5/C2、状态为已保存、提示与打印摘要仍在', same(s.checked, { attention: 5, confidence: 2 }) && s.selectedCount === 2 && s.status.startsWith('已保存 · 只在本机 · 已填 2 / 4 项（其余留空）') && s.hintsHidden === false && s.hintsText.includes('如果信心还不稳') && s.printText.includes('信心 2 / 5') && same(full.motivation, snap1), j({ checked: s.checked, status: s.status }));
  check('刷新后动机记录不丢失，学习数据仍与基线一致，阅读偏好类仍生效', same(full.motivation, snap1) && same(learningOf(full), baselineLearning) && afterReload.reduce === true && afterReload.dys === true, j({ reduce: afterReload.reduce, dys: afterReload.dys }));

  // ---------- 8. 修改草稿尚未保存 → 保存 ----------
  await clickReal('input[data-motivation-key="relevance"][value="3"]');
  s = await stateLite();
  full = await getRec();
  check('已保存后再改 R=3：状态变为“有修改尚未保存”，存储仍是旧快照，提示不提前变化', same(s.checked, { attention: 5, relevance: 3, confidence: 2 }) && s.status === '有修改尚未保存 · 只在本机' && same(full.motivation, snap1) && same(s.localMotivation, snap1) && s.hintsHidden === false && !s.hintsText.includes('如果暂时没连上自己的生活') && s.printText.includes('相关性 未填'), j({ status: s.status, saved: full.motivation }));
  await clickReal('[data-motivation-save]');
  full = await getRec();
  const snap2 = full.motivation;
  s = await stateLite();
  check('第二次保存写入 A5/R3/C2，S 仍为空，状态显示已填 3/4 项（其余留空）', same(snap2, { attention: 5, relevance: 3, confidence: 2, satisfaction: null, savedAt: snap2.savedAt }) && typeof snap2.savedAt === 'string' && !isNaN(Date.parse(snap2.savedAt)) && same(s.localMotivation, snap2) && s.status.startsWith('已保存 · 只在本机 · 已填 3 / 4 项（其余留空）') && s.printText.includes('相关性 3 / 5') && s.toast === '学习感受速记已保存在本机。', j({ mot: snap2, status: s.status }));
  currentLearning = await getLearning();
  check('第二次保存与刷新前学习数据仍一致', same(currentLearning, baselineLearning) && (await statsText()) === baselineStats, '');

  // ---------- 9. 桌面 1440×1000：位置、可读与截图 ----------
  await reloadPage(350);
  await b.viewport(1440, 1000);
  await b.sleep(340);
  await ev("window.scrollTo(0,0)");
  const desktop = await layoutProbe();
  check('1440×1000 桌面：证据册整页无横向溢出，速记区完整在视口内', desktop.sw - desktop.iw <= 1 && desktop.secLeft >= 0 && desktop.secRight <= desktop.iw + 0.5 && desktop.bad.length === 0 && desktop.clipped.length === 0 && desktop.boxSW === desktop.boxCW, j({ iw: desktop.iw, cw: desktop.cw, sw: desktop.sw, left: desktop.secLeft, right: desktop.secRight, bad: desktop.bad, clipped: desktop.clipped }));
  check('1440 桌面排版：四项纵向排列、每项陈述与 5 个选择左右分栏、圆形数字按钮≥38px', desktop.itemColumns === 1 && desktop.itemSideBySide && desktop.scaleCount === 5 && desktop.scaleTops === 1 && desktop.digitMinW >= 38 && desktop.digitMinH >= 38 && desktop.printedDisplay === 'none', j({ itemColumns: desktop.itemColumns, itemSideBySide: desktop.itemSideBySide, scaleTops: desktop.scaleTops, digitMinW: desktop.digitMinW, digitMinH: desktop.digitMinH, print: desktop.printedDisplay }));
  const scrollInfo = JSON.parse(await ev(`(()=>{ const r = document.querySelector('#motivation').getBoundingClientRect(); const y = r.top + scrollY; window.scrollTo(0, Math.max(0, Math.floor(y) - 76)); return JSON.stringify({ pageY: y, height: r.height }); })()`));
  await b.sleep(220);
  const viewportFit = JSON.parse(await ev(`(()=>{ const r = document.querySelector('#motivation').getBoundingClientRect(); return JSON.stringify({ top: r.top, bottom: r.bottom, h: innerHeight, w: innerWidth }); })()`));
  check('1440×1000 视口内不滚动即可读完整节速记（顶部标题到提示/打印区）', viewportFit.top >= 0 && viewportFit.bottom <= viewportFit.h && viewportFit.w >= 1425, j({ fit: viewportFit, sectionH: scrollInfo.height }));
  const shotMain = path.join(SHOT_DIR, 'motivation.png');
  await b.screenshot(shotMain, { viewportOnly: true });
  const shotMainSize = fs.statSync(shotMain).size;
  const shotClip = await clipShot(path.join(SHOT_DIR, 'motivation-section.png'), 24);
  check('已生成桌面 1440×1000 截图和按节裁切的桌面截图', shotMainSize > 10000 && shotClip.bytes > 10000, j({ motivation: shotMainSize, section: shotClip.bytes, clip: { w: shotClip.width, h: shotClip.height } }));

  // ---------- 10. 390px：真实 390 CSS 视口下速记区无溢出，并按节截图 ----------
  await b.cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await b.sleep(300);
  await ev("window.scrollTo(0,0)");
  const m390 = await layoutProbe();
  check('真实 390px 视口：速记区单列、不超出视口、内部无横向滚动、无子元素越界', m390.iw === 390 && m390.secLeft >= 0 && m390.secRight <= 390.5 && m390.itemColumns === 1 && m390.bad.length === 0 && m390.clipped.length === 0 && m390.boxSW === m390.boxCW && (await ev('document.querySelectorAll("#motivation *").length')) > 40, j({ iw: m390.iw, cw: m390.cw, left: m390.secLeft, right: m390.secRight, itemColumns: m390.itemColumns, bad: m390.bad, clipped: m390.clipped, boxSW: m390.boxSW, boxCW: m390.boxCW }));
  check('390px 速记区：每项 5 个选择保持同一行，数字按钮触控高度 44px、宽度≥44px', m390.scaleCount === 5 && m390.scaleTops === 1 && m390.digitMinW >= 44 && m390.digitMinH >= 44, j({ scaleTops: m390.scaleTops, digitMinW: m390.digitMinW, digitMinH: m390.digitMinH, sectionH: m390.secHeight }));
  check('390px 速记区：选项、保存/清空按钮、状态与说明都在 390 内（bad 为空）', m390.bad.length === 0 && m390.secWidth <= 390 && m390.secHeight > 500, j({ width: m390.secWidth, height: m390.secHeight, bad: m390.bad }));
  const shotMobile = await clipShot(path.join(SHOT_DIR, 'motivation-mobile.png'), 16);
  check('已生成 390px 速记区截图', shotMobile.bytes > 10000 && shotMobile.width <= 390 && shotMobile.height > 500, j(shotMobile));

  // 项目既有手机验收口径（browser-harness.viewport，mobile:true）的整页横向溢出也跑一遍。
  await b.viewport(390, 844);
  await b.sleep(340);
  const mobileEmu = JSON.parse(await ev(`(()=>{ const sec = document.querySelector('#motivation'); const box = sec.querySelector('[data-motivation]'); const items = [...box.querySelectorAll('.motivation-item')]; const r0 = items[0].getBoundingClientRect(), r1 = items[1].getBoundingClientRect(); const s = sec.getBoundingClientRect(); return JSON.stringify({ iw: innerWidth, cw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, itemColumns: Math.abs(r0.top - r1.top) < 1 ? 2 : 1, secLeft: s.left, secRight: s.right, secRightOfVisual: s.right <= 390.5 }); })()`));
  check('项目手机模拟（b.viewport 390×844，mobile:true）：整页 scrollWidth−innerWidth≤1，速记为单列', mobileEmu.sw - mobileEmu.iw <= 1 && mobileEmu.itemColumns === 1, j(mobileEmu));
  // 说明：真实 390 CSS 像素时整页的既有证据表仍为 720px 最小宽度（本任务未改该表）；上面的 390 检查证明新增速记区自身单列且无任何越界。
  await b.viewport(1440, 1000);
  await b.sleep(340);
  await ev("window.scrollTo(0,0)");

  // ---------- 11. 导出：界面按钮生成 JSON，包含 motivation ----------
  await ev(`(() => {
    window.__arcsExport = {};
    window.__arcsOrigCreate = URL.createObjectURL.bind(URL);
    window.__arcsOrigAnchorClick = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = function (blob) { window.__arcsExport.blob = blob; return window.__arcsOrigCreate(blob); };
    HTMLAnchorElement.prototype.click = function () { window.__arcsExport.name = this.download; };
  })()`);
  await clickReal('.report-actions [data-export]');
  const exported = JSON.parse(await ev(`(async () => {
    const blob = window.__arcsExport.blob;
    const text = blob ? await blob.text() : '';
    return JSON.stringify({ hasBlob: !!blob, name: window.__arcsExport.name || '', text, toast: document.getElementById('fm-toast')?.textContent || '' });
  })()`));
  await ev(`(() => { URL.createObjectURL = window.__arcsOrigCreate; HTMLAnchorElement.prototype.click = window.__arcsOrigAnchorClick; })()`);
  const exportedObj = JSON.parse(exported.text || '{}');
  check('界面“导出记录 JSON”生成含 motivation 的完整记录文件（文件名、toast 与字段）', exported.hasBlob === true && /^函数思想史稿-学习记录-.*\.json$/.test(exported.name) && exported.toast.includes('已生成学习记录 JSON 文件') && same(exportedObj.motivation, snap2) && same(learningOf(exportedObj), baselineLearning) && Object.keys(exportedObj.motivation).join(',') === 'attention,relevance,confidence,satisfaction,savedAt', j({ name: exported.name, toast: exported.toast, mot: exportedObj.motivation }));
  check('导出本身不改变当前记录与学习数据', same((await getRec()).motivation, snap2) && same(await getLearning(), baselineLearning), '');

  // ---------- 12. 四项都可填：补 S=4 保存（全填满） ----------
  await clickReal('input[data-motivation-key="satisfaction"][value="4"]');
  s = await stateLite();
  check('真实点击第四项 S 满意=4：四项齐备、出现未保存修改状态', same(s.checked, { attention: 5, relevance: 3, confidence: 2, satisfaction: 4 }) && s.status === '有修改尚未保存 · 只在本机' && s.selectedCount === 4, j({ checked: s.checked, status: s.status }));
  await clickReal('[data-motivation-save]');
  full = await getRec();
  const snapFull = full.motivation;
  s = await stateLite();
  check('四项全部填写并保存：快照含 5/3/2/4，状态显示已填 4/4 项，仅保留信心 2 的低分提示', same(snapFull, { attention: 5, relevance: 3, confidence: 2, satisfaction: 4, savedAt: snapFull.savedAt }) && s.status.startsWith('已保存 · 只在本机 · 已填 4 / 4 项 · ') && !s.status.includes('其余留空') && s.hintsHidden === false && s.hintsText.includes('如果信心还不稳') && s.hintsText.includes('不是心理测评或诊断') && s.printText.includes('满意 4 / 5') && s.toast === '学习感受速记已保存在本机。', j({ mot: snapFull, status: s.status, hints: s.hintsText }));
  check('全填保存后学习数据与统计仍不变', same(await getLearning(), baselineLearning) && (await statsText()) === baselineStats, '');

  // ---------- 13. 界面导入：以第 11 步导出的 3 项快照覆盖当前 4 项 ----------
  await ev(`(() => {
    const input = document.querySelector('[data-import-file]');
    const dt = new DataTransfer();
    dt.items.add(new File([${j(exported.text)}], 'arcs-motivation-export.json', { type: 'application/json' }));
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  let imported = false;
  for (let i = 0; i < 24; i++) {
    await b.sleep(100);
    const r = await getRec();
    if (same(r.motivation, snap2)) { imported = true; break; }
  }
  s = await stateLite();
  full = await getRec();
  const importCheck = JSON.parse(await ev(`JSON.stringify({ reduce: document.body.classList.contains('reduce-motion'), dys: document.body.classList.contains('dyslexic'), toast: document.getElementById('fm-toast')?.textContent || '' })`));
  check('界面导入刚才导出的 JSON：动机恢复为 A5/R3/C2/S 未填，保存时间原样保留', imported === true && same(full.motivation, snap2) && full.motivation.satisfaction === null && same(s.checked, { attention: 5, relevance: 3, confidence: 2 }) && s.selectedCount === 3 && s.status.startsWith('已保存 · 只在本机 · 已填 3 / 4 项（其余留空）') && s.printText.includes('满意 未填') && s.toast === '学习记录已导入。', j({ imported, mot: full.motivation, checked: s.checked, status: s.status, toast: s.toast }));
  check('导入后学习数据仍与基线一致，阅读偏好 class 保留', same(learningOf(full), baselineLearning) && importCheck.reduce === true && importCheck.dys === true, j(importCheck));

  // ---------- 14. 清空速记：取消保留，确认仅清动机 ----------
  await ev(`(() => { window.__arcsConfirmText = ''; window.confirm = (m) => { window.__arcsConfirmText = String(m); return false; }; })()`);
  await clickReal('[data-motivation-clear]');
  s = await stateLite();
  let confirmText = await ev('window.__arcsConfirmText');
  full = await getRec();
  check('清空速记先确认：文案说明只清除学习感受、不影响进度/作答/前后测/掌握；取消则完整保留', confirmText.includes('学习感受速记') && confirmText.includes('只会清除四项学习感受') && confirmText.includes('不影响七幕进度、作答、前后测或掌握证据') && same(full.motivation, snap2) && same(s.motivation, snap2) && same(s.checked, { attention: 5, relevance: 3, confidence: 2 }), j({ confirmText, mot: full.motivation, checked: s.checked }));
  await ev(`(() => { window.__arcsConfirmText = ''; window.confirm = (m) => { window.__arcsConfirmText = String(m); return true; }; })()`);
  await clickReal('[data-motivation-clear]');
  await b.sleep(180);
  s = await stateLite();
  full = await getRec();
  confirmText = await ev('window.__arcsConfirmText');
  check('确认清空：record 与 localStorage 的动机归零、UI 全部取消选中、状态回到尚未保存', same(full.motivation, BLANK) && same(s.motivation, BLANK) && same(s.localMotivation, BLANK) && Object.keys(s.checked).length === 0 && s.selectedCount === 0 && s.status === '尚未保存 · 只在本机' && s.saveDisabled === true && s.clearDisabled === true && s.hintsHidden === true && s.printText.includes('尚未填写（可选，不计成绩）') && s.toast === '学习感受速记已清空。', j({ mot: full.motivation, local: s.localMotivation, checked: s.checked, status: s.status, clearDisabled: s.clearDisabled, hintsHidden: s.hintsHidden }));
  check('清空速记保留全部学习数据、学习统计和阅读偏好', same(learningOf(full), baselineLearning) && (await statsText()) === baselineStats && full.prefs.reduceMotion === true && full.prefs.dyslexic === true, j({ prefs: full.prefs }));
  await reloadPage(350);
  s = await stateLite();
  full = await getRec();
  check('清空后刷新：动机仍为空、学习数据与偏好仍在、旧快照不会回魂', same(full.motivation, BLANK) && same(s.checked, {}) && s.status === '尚未保存 · 只在本机' && same(learningOf(full), baselineLearning) && full.prefs.reduceMotion === true && full.prefs.dyslexic === true, j({ mot: full.motivation, status: s.status }));

  // ---------- 15. 重置学习进度：清空动机与学习数据，保留阅读偏好 ----------
  await clickReal('input[data-motivation-key="attention"][value="4"]');
  await clickReal('[data-motivation-save]');
  s = await stateLite();
  check('重置前重新保存一条动机（A=4）作为待清数据', same(s.motivation, { attention: 4, relevance: null, confidence: null, satisfaction: null, savedAt: s.motivation.savedAt }) && s.saveDisabled === false && s.clearDisabled === false, j(s.motivation));
  await ev(`(() => { window.__arcsResetText = ''; window.confirm = (m) => { window.__arcsResetText = String(m); return false; }; })()`);
  await clickReal('.manage-section [data-reset]');
  let resetText = await ev('window.__arcsResetText');
  full = await getRec();
  check('重置先确认：文案明确学习感受速记也会清空且阅读偏好保留；取消则不清', resetText.includes('学习感受速记') && resetText.includes('阅读偏好会保留') && resetText.includes('七幕进度') && same(full.motivation.attention, 4) && full.started === true && full.notes === '这段札记在填写速记之前就存在。' && s.hash === '#/report', j({ resetText, mot: full.motivation }));
  await ev(`(() => { window.__arcsResetText = ''; window.confirm = (m) => { window.__arcsResetText = String(m); return true; }; })()`);
  await clickReal('.manage-section [data-reset]');
  await b.sleep(420);
  const reset = JSON.parse(await ev(`(()=>{
    const r = FMStore.get();
    const raw = JSON.parse(localStorage.getItem(FMStore.KEY) || 'null');
    return JSON.stringify({
      hash: location.hash, home: document.body.classList.contains('route-home'),
      started: r.started, track: r.trackId, currentWindowId: r.currentWindowId, notes: r.notes,
      counts: { responses: Object.keys(r.responses).length, reflections: Object.keys(r.reflections).length, story: Object.keys(r.story).length, labs: Object.keys(r.labs).length, predictions: Object.keys(r.predictions).length, preAnswers: Object.keys(r.assessments.pre.answers).length, postAnswers: Object.keys(r.assessments.post.answers).length },
      preDone: !!r.assessments.pre.completedAt, postDone: !!r.assessments.post.completedAt,
      motivation: r.motivation, rawMotivation: raw && raw.motivation, rawNotes: raw && raw.notes,
      prefs: r.prefs, rawPrefs: raw && raw.prefs,
      reduce: document.body.classList.contains('reduce-motion'), dys: document.body.classList.contains('dyslexic'),
      keys: Object.keys(localStorage), toast: document.getElementById('fm-toast')?.textContent || ''
    });
  })()`));
  resetText = await ev('window.__arcsResetText');
  const resetCountsZero = reset.counts && Object.values(reset.counts).every(v => v === 0);
  check('报告页重置：清空学习记录与动机（A=4 也清掉），从封面重新开始，阅读偏好保留', resetText.includes('学习感受速记') && reset.hash === '#/' && reset.home === true && reset.started === false && reset.currentWindowId === 'w1' && reset.notes === '' && resetCountsZero && reset.preDone === false && reset.postDone === false && same(reset.motivation, BLANK) && same(reset.rawMotivation, BLANK) && reset.rawNotes === '' && reset.prefs.reduceMotion === true && reset.prefs.dyslexic === true && reset.rawPrefs.reduceMotion === true && reset.rawPrefs.dyslexic === true && reset.reduce === true && reset.dys === true && same(reset.keys, ['fm:record:v1']), j(reset));
  await ev("location.hash='#/report'");
  await b.sleep(420);
  const resetReport = JSON.parse(await ev(`JSON.stringify((()=>{
    const sec = document.querySelector('#motivation');
    return { hasSection: !!sec, checked: sec ? sec.querySelectorAll('input[data-motivation-key]:checked').length : -1, status: sec ? sec.querySelector('[data-motivation-status]')?.textContent : '', print: sec ? sec.querySelector('[data-motivation-print]')?.textContent : '', prefReduce: document.querySelector('[data-pref="reduceMotion"]')?.getAttribute('aria-checked'), prefDys: document.querySelector('[data-pref="dyslexic"]')?.getAttribute('aria-checked'), bodyReduce: document.body.classList.contains('reduce-motion'), bodyDys: document.body.classList.contains('dyslexic'), mot: FMStore.get().motivation, notes: FMStore.get().notes };
  })())`));
  check('重置后回证据册：速记空白、提示消失，阅读偏好开关仍为开', resetReport.hasSection === true && resetReport.checked === 0 && resetReport.status === '尚未保存 · 只在本机' && resetReport.print.includes('尚未填写（可选，不计成绩）') && resetReport.prefReduce === 'true' && resetReport.prefDys === 'true' && resetReport.bodyReduce === true && resetReport.bodyDys === true && same(resetReport.mot, BLANK) && resetReport.notes === '', j(resetReport));

  // ---------- 16. Store sanitize：仅 1–5 整数白名单，越界/非法/未知字段丢弃 ----------
  async function importVariant(motExpr) {
    return JSON.parse(await ev(`(() => {
      const base = FMStore.defaultRecord();
      base.notes = '合法记录';
      base.prefs.reduceMotion = true;
      base.motivation = ${motExpr};
      FMStore.importText(JSON.stringify(base));
      const rec = FMStore.get();
      const raw = JSON.parse(localStorage.getItem(FMStore.KEY));
      const exp = JSON.parse(FMStore.exportText());
      return JSON.stringify({ mot: rec.motivation, localMot: raw.motivation, notes: rec.notes, localNotes: raw.notes, pref: rec.prefs.reduceMotion, exportedMot: exp.motivation, exportedNotes: exp.notes, keys: Object.keys(rec.motivation), exportedText: FMStore.exportText() });
    })()`));
  }
  const badCases = [
    ['越界/非整数/字符串与非法时间全部丢弃', `{ attention: 6, relevance: 0, confidence: 2.5, satisfaction: '3', savedAt: 'not-a-date' }`],
    ['布尔、负数、超大数、数组、对象时间全部丢弃', `{ attention: true, relevance: -2, confidence: 1000000000, satisfaction: [], savedAt: {} }`],
    ['motivation 为 null 也安全降级', `null`],
    ['motivation 为数组也安全降级', `[1, 2, 3]`],
    ['motivation 为字符串也安全降级', `'5'`],
    ['motivation 为数字也安全降级', `42`],
    ['全部非法但 savedAt 合法：不保留孤立 savedAt', `{ attention: 6, relevance: 0, confidence: 2.5, satisfaction: '3', savedAt: '2026-01-02T03:04:05.000Z' }`]
  ];
  for (const [name, expr] of badCases) {
    const r = await importVariant(expr);
    check('sanitize：' + name, same(r.mot, BLANK) && same(r.localMot, BLANK) && same(r.exportedMot, BLANK) && r.keys.join(',') === 'attention,relevance,confidence,satisfaction,savedAt' && r.notes === '合法记录' && r.localNotes === '合法记录' && r.exportedNotes === '合法记录' && r.pref === true, j({ mot: r.mot, local: r.localMot, keys: r.keys }));
  }
  const partial = await importVariant(`{ attention: 3, relevance: 0, confidence: 2.5, satisfaction: '4', savedAt: '2026-01-02T03:04:05.000Z' }`);
  check('sanitize：合法的 attention=3 保留，其余越界为 null；合法 savedAt 保留并参与导出', same(partial.mot, { attention: 3, relevance: null, confidence: null, satisfaction: null, savedAt: '2026-01-02T03:04:05.000Z' }) && same(partial.localMot, partial.mot) && same(partial.exportedMot, partial.mot) && partial.pref === true, j(partial.mot));
  const boundary = await importVariant(`{ attention: 1, relevance: 5, confidence: 1, satisfaction: 5, savedAt: '2026-01-02T03:04:05.000Z', extra: 'drop-me', nested: { a: 1 } }`);
  check('sanitize：1 和 5 边界值保留，未知字段不写入状态/localStorage/导出', same(boundary.mot, { attention: 1, relevance: 5, confidence: 1, satisfaction: 5, savedAt: '2026-01-02T03:04:05.000Z' }) && same(boundary.localMot, boundary.mot) && same(boundary.exportedMot, boundary.mot) && boundary.keys.join(',') === 'attention,relevance,confidence,satisfaction,savedAt' && !boundary.exportedText.includes('extra') && !boundary.exportedText.includes('drop-me') && !boundary.exportedText.includes('nested'), j(boundary.mot));
  const badTime = await importVariant(`{ satisfaction: 4, savedAt: '2026-99-99' }`);
  check('sanitize：分数合法但 savedAt 不可解析时只丢弃时间，保留满意=4', same(badTime.mot, { attention: null, relevance: null, confidence: null, satisfaction: 4, savedAt: null }) && same(badTime.localMot, badTime.mot) && same(badTime.exportedMot, badTime.mot), j(badTime.mot));
  const longTime = await importVariant(`{ attention: 2, savedAt: '2026-01-02T03:04:05.000Z' + ' '.repeat(30) }`);
  check('sanitize：保存时间超过 40 字符时丢弃时间但保留 attention=2', same(longTime.mot, { attention: 2, relevance: null, confidence: null, satisfaction: null, savedAt: null }) && same(longTime.localMot, longTime.mot) && same(longTime.exportedMot, longTime.mot), j(longTime.mot));

  // ---------- 17. 被污染的本机存储：刷新时清理，界面按“未填”读取，孤立 savedAt 不显示 ----------
  await ev(`(() => {
    const raw = JSON.parse(localStorage.getItem(FMStore.KEY) || '{}');
    raw.notes = '旧本机札记';
    raw.prefs = { reduceMotion: true, dyslexic: true };
    raw.motivation = { attention: 6, relevance: 5, confidence: 0, satisfaction: 2.5, savedAt: '2026-01-02T03:04:05.000Z', extra: 'x' };
    localStorage.setItem(FMStore.KEY, JSON.stringify(raw));
  })()`);
  await reloadPage(380);
  const dirtyLoad = JSON.parse(await ev(`JSON.stringify((()=>{
    const r = FMStore.get(); const sec = document.querySelector('#motivation');
    return {
      mot: r.motivation, notes: r.notes, prefs: r.prefs,
      checked: sec ? [...sec.querySelectorAll('input[data-motivation-key]:checked')].map(i => i.dataset.motivationKey + ':' + i.value) : [],
      status: sec ? sec.querySelector('[data-motivation-status]')?.textContent : '',
      hintsHidden: sec ? sec.querySelector('[data-motivation-hints]')?.hidden : null,
      print: sec ? sec.querySelector('[data-motivation-print]')?.textContent : '',
      rawMot: JSON.parse(localStorage.getItem(FMStore.KEY)).motivation
    };
  })())`));
  check('被污染的本机存储刷新后：仅保留 relevance=5，其余非法/越界为 null，savedAt 保留，界面只选中 R5', same(dirtyLoad.mot, { attention: null, relevance: 5, confidence: null, satisfaction: null, savedAt: '2026-01-02T03:04:05.000Z' }) && same(dirtyLoad.checked, ['relevance:5']) && dirtyLoad.status.startsWith('已保存 · 只在本机 · 已填 1 / 4 项（其余留空）') && dirtyLoad.hintsHidden === false && dirtyLoad.print.includes('相关性 5 / 5') && dirtyLoad.print.includes('注意力 未填') && dirtyLoad.notes === '旧本机札记' && dirtyLoad.prefs.reduceMotion === true && dirtyLoad.prefs.dyslexic === true, j({ mot: dirtyLoad.mot, checked: dirtyLoad.checked, status: dirtyLoad.status }));
  // 孤立 savedAt 的本机数据单独确认一次（sanitize + 界面不误报已保存）。
  await ev(`(() => {
    const raw = JSON.parse(localStorage.getItem(FMStore.KEY));
    raw.motivation = { savedAt: '2026-01-02T03:04:05.000Z' };
    localStorage.setItem(FMStore.KEY, JSON.stringify(raw));
  })()`);
  await reloadPage(360);
  const orphan = JSON.parse(await ev(`JSON.stringify((()=>{ const r = FMStore.get(); const sec = document.querySelector('#motivation'); return { mot: r.motivation, status: sec ? sec.querySelector('[data-motivation-status]')?.textContent : '', checked: sec ? sec.querySelectorAll('input[data-motivation-key]:checked').length : -1, print: sec ? sec.querySelector('[data-motivation-print]')?.textContent : '' }; })())`));
  check('孤立 savedAt 被 sanitize 清掉，界面按完全空白“尚未保存”处理', same(orphan.mot, BLANK) && orphan.status === '尚未保存 · 只在本机' && orphan.checked === 0 && orphan.print.includes('尚未填写（可选，不计成绩）'), j(orphan));

  // ---------- 18. 全程无控制台/运行时/网络错误 ----------
  check('全程无控制台错误、未捕获异常或资源加载失败', b.errors.length === 0, b.errors.join(' | '));
  check('测试结果文件存在且非空（截图已落盘）', fs.existsSync(shotMain) && fs.existsSync(path.join(SHOT_DIR, 'motivation-mobile.png')) && fs.statSync(shotMain).size > 10000, j({ main: fs.statSync(shotMain).size, mobile: fs.statSync(path.join(SHOT_DIR, 'motivation-mobile.png')).size }));

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  if (fail) console.log('FAILED: ' + failed.join(' | '));
  if (fail) process.exitCode = 1;
} catch (e) {
  console.error('ARCS MOTIVATION TEST ABORTED: ' + (e && e.stack || e));
  process.exitCode = 1;
} finally {
  await b.close();
  server.close();
}
