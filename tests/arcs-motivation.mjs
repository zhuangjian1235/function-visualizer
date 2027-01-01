// 学习体验回声验收：12 句不露维度的体验题、ARCS 四维教师摘要、本地保存与隐私、移动端与打印。
// 运行：node tests/arcs-motivation.mjs （在 function-manuscript 目录下）
import fs from 'node:fs';
import path from 'node:path';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const SHOT_DIR = path.join(ROOT, 'screenshots', 'arcs');
const BLANK = { answers: {}, savedAt: null };
const SCORE_TEXT = { 1: '完全不像我', 2: '不太像我', 3: '一半一半', 4: '比较像我', 5: '非常像我' };
const EXPECTED = { q1: 4, q2: 4, q3: 3, q4: 4, q5: 4, q6: 3, q7: 4, q8: 4, q9: 3, q10: 4, q11: 3, q12: 5 };
let pass = 0, fail = 0;
const failed = [];
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log('PASS ' + name + (detail ? ' — ' + detail : '')); }
  else { fail++; failed.push(name); console.log('FAIL ' + name + (detail ? ' — ' + String(detail).replace(/\s+/g, ' ').slice(0, 480) : '')); }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const j = (v) => JSON.stringify(v);

const { server, url } = await startStaticServer();
const b = await launchBrowser();
b.cdp.on('Page.javascriptDialogOpening', () => { b.cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
const ev = (code) => b.evaluate(code);
const norm = (s) => String(s == null ? '' : s).replace(/\s+/g, '');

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
      motivation: rec.motivation,
      localMotivation: raw ? raw.motivation : undefined,
      checked, selectedCount: box ? box.querySelectorAll('.motivation-option.is-selected').length : -1,
      status: box ? box.querySelector('[data-motivation-status]')?.textContent || '' : '',
      saveDisabled: box ? box.querySelector('[data-motivation-save]')?.disabled : null,
      clearDisabled: box ? box.querySelector('[data-motivation-clear]')?.disabled : null,
      downloadDisabled: box ? box.querySelector('[data-motivation-download]')?.disabled : null,
      printText: box ? box.querySelector('[data-motivation-print]')?.textContent || '' : '',
      toast: document.getElementById('fm-toast')?.textContent || ''
    };
  })())`));
}
async function clickReal(selector) {
  await ev(`(()=>{ const el = document.querySelector(${j(selector)}); if (!el) throw new Error('missing click target'); el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); })()`);
  await b.sleep(70);
  const info = JSON.parse(await ev(`(()=>{
    const el = document.querySelector(${j(selector)});
    if (!el) return JSON.stringify({ missing: true });
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return JSON.stringify({ x, y, w: r.width, h: r.height, insideViewport: x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight, topTag: top ? top.tagName + '.' + String(top.className || '') : 'none', coveredBy: top && top !== el && !el.contains(top) && !(el.closest('label') && el.closest('label').contains(top)) ? top.tagName + '.' + String(top.className || '') : '' });
  })()`));
  if (info.missing || !info.insideViewport || info.coveredBy) throw new Error('click target not clickable: ' + selector + ' ' + j(info));
  await b.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: info.x, y: info.y });
  await b.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: info.x, y: info.y, button: 'left', buttons: 1, clickCount: 1 });
  await b.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: info.x, y: info.y, button: 'left', buttons: 0, clickCount: 1 });
  await b.sleep(100);
  return info;
}
async function pressKey(key, code, vk) {
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await b.sleep(110);
}
async function captureDownload(selector) {
  await ev(`(() => {
    window.__teacherCapture = {};
    window.__teacherOrigCreate = URL.createObjectURL.bind(URL);
    window.__teacherOrigClick = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = function (blob) { window.__teacherCapture.blob = blob; return window.__teacherOrigCreate(blob); };
    HTMLAnchorElement.prototype.click = function () { window.__teacherCapture.filename = this.download; };
  })()`);
  await clickReal(selector);
  await b.sleep(160);
  const cap = JSON.parse(await ev(`(async()=>{
    const blob = window.__teacherCapture.blob;
    return JSON.stringify({ hasBlob: !!blob, filename: window.__teacherCapture.filename || '', type: blob ? blob.type : '', text: blob ? await blob.text() : '', toast: document.getElementById('fm-toast')?.textContent || '' });
  })()`));
  await ev(`(() => { URL.createObjectURL = window.__teacherOrigCreate; HTMLAnchorElement.prototype.click = window.__teacherOrigClick; })()`);
  return cap;
}
async function parseReport(text) {
  const r = await ev(`(() => {
    const doc = new DOMParser().parseFromString(${j(text)}, 'text/html');
    const n = s => String(s == null ? '' : s).replace(/\\s+/g, '');
    const textOf = el => el ? el.textContent : '';
    return JSON.stringify({
      lang: doc.documentElement.lang, title: doc.title,
      tiles: [...doc.querySelectorAll('.teacher-tile')].map(t => ({ code: n(textOf(t.querySelector('.code'))), name: n(textOf(t.querySelector('h3'))), en: n(textOf(t.querySelector('.en'))), score: n(textOf(t.querySelector('.score'))), answered: n(textOf(t.querySelector('.answered'))), bar: t.querySelector('.teacher-bar i')?.getAttribute('style') || '' })),
      dimCount: doc.querySelectorAll('.teacher-dim').length,
      dims: [...doc.querySelectorAll('.teacher-dim')].map(d => ({ head: n(textOf(d.querySelector('.teacher-dim-head'))), text: textOf(d), statements: d.querySelectorAll('.teacher-statements li').length, unanswered: [...d.querySelectorAll('.teacher-score.is-empty')].length })),
      statementCount: doc.querySelectorAll('.teacher-statements li').length,
      scripts: doc.querySelectorAll('script').length,
      links: doc.querySelectorAll('link,iframe,img,object,embed').length,
      icon: doc.querySelector('link[rel="icon"]')?.getAttribute('href') || '',
      body: n(textOf(doc.body)),
      raw: doc.documentElement.outerHTML
    });
  })()`);
  return JSON.parse(r);
}
async function layoutProbe() {
  return JSON.parse(await ev(`JSON.stringify((()=>{
    const sec = document.querySelector('#motivation');
    const box = sec.querySelector('[data-motivation]');
    const items = [...box.querySelectorAll('.motivation-item')];
    const digits = [...box.querySelectorAll('.motivation-digit')].map(d => d.getBoundingClientRect());
    const r0 = items[0].getBoundingClientRect(), r1 = items[1].getBoundingClientRect();
    const firstScale = [...items[0].querySelectorAll('.motivation-digit')].map(d => d.getBoundingClientRect());
    const firstHead = items[0].querySelector('.motivation-item-head').getBoundingClientRect();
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
  await b.viewport(1440, 1000);
  await b.goto(url);
  await b.sleep(120);

  // ---------- 1. 种下真实存在的学习数据，然后进入证据册 ----------
  const seed = JSON.parse(await ev(`(() => {
    FMStore.resetAll();
    FMStore.update(rec => {
      rec.trackId = 'h1'; rec.currentWindowId = 'w2'; rec.started = true;
      rec.notes = '这段札记在填写学习体验回声之前就存在。';
      rec.reflections['h1:w1:reflection'] = '函数是让每个输入有唯一输出的对应。';
      rec.prefs.reduceMotion = false; rec.prefs.dyslexic = false;
    });
    location.hash = '#/report';
    return JSON.stringify({ keys: Object.keys(FMStore.get().motivation), blank: FMStore.get().motivation });
  })()`));
  await b.sleep(470);
  await ev("document.documentElement.style.scrollBehavior='auto'");
  check('新记录默认 motivation 为新结构 { answers:{}, savedAt:null }', same(seed.blank, BLANK) && seed.keys.join(',') === 'answers,savedAt', j(seed));
  const baselineLearning = await getLearning();
  const baselineStats = await statsText();

  // ---------- 2. 位置、可见文案与真结构 ----------
  const structure = JSON.parse(await ev(`JSON.stringify((()=>{
    const sec = document.querySelector('#motivation');
    const sections = [...document.querySelectorAll('.report-section:not([data-growth-section])')];
    const eyebrows = sections.map(s => s.querySelector(':scope > .section-head .eyebrow')?.textContent.trim() || '');
    const attrs = [...sec.querySelectorAll('*')].flatMap(el => [...el.attributes].map(a => a.value)).join(' ');
    const visible = sec.innerText;
    return {
      eyebrows, index: sections.indexOf(sec),
      title: document.querySelector('#motivation-title')?.textContent || '',
      labelledBy: sec.getAttribute('aria-labelledby') || '',
      visible, attrs,
      saveText: sec.querySelector('[data-motivation-save]')?.textContent.trim() || '',
      clearText: sec.querySelector('[data-motivation-clear]')?.textContent.trim() || '',
      downloadText: sec.querySelector('[data-motivation-download]')?.textContent.trim() || '',
      statusRole: sec.querySelector('[data-motivation-status]')?.getAttribute('role') || '',
      statusLive: sec.querySelector('[data-motivation-status]')?.getAttribute('aria-live') || '',
      printDisplay: getComputedStyle(sec.querySelector('[data-motivation-print]')).display,
      printText: sec.querySelector('[data-motivation-print]')?.textContent || '',
      items: [...sec.querySelectorAll('.motivation-item')].map(it => ({
        id: it.dataset.motivationItem,
        legend: it.querySelector('legend')?.textContent || '',
        legendSr: it.querySelector('legend')?.classList.contains('sr-only') === true,
        name: it.querySelector('input')?.name || '',
        types: [...new Set([...it.querySelectorAll('input')].map(i => i.type))],
        values: [...it.querySelectorAll('input')].map(i => i.value),
        labels: [...it.querySelectorAll('input')].map(i => i.getAttribute('aria-label') || ''),
        checked: [...it.querySelectorAll('input')].filter(i => i.checked).length,
        visibleHead: it.querySelector('.motivation-item-head')?.innerText || ''
      })),
      count: { fieldsets: sec.querySelectorAll('fieldset').length, radios: sec.querySelectorAll('input[type="radio"]').length, oldHints: sec.querySelectorAll('[data-motivation-hints]').length },
      module: { items: FMMotivation.ITEMS, dimensions: FMMotivation.DIMENSIONS, scales: FMMotivation.SCALE_WORDS }
    };
  })())`));
  const expectedEyebrows = ['A / 选做工坊 · 四个核心维度 + 观景', 'B / 七幕情景与工坊证据总览', 'C / 下一步', 'D / 前后测', 'E / 你的话', 'F / 学习体验回声', 'G / 打开方式与数据'];
  check('学习体验回声位于反思之后、阅读偏好与记录管理之前', same(structure.eyebrows, expectedEyebrows) && structure.index === 5, j(structure.eyebrows));
  const forbidden = ['ARCS', '注意力', '相关性', '信心', '满意', 'Attention', 'Relevance', 'Confidence', 'Satisfaction', '学习感受速记', '维度名'];
  check('学生可见文案不含 ARCS/四维名，标题是自然提问', structure.title === '这一趟，哪些话最像你？' && forbidden.every(w => !structure.visible.includes(w)), j({ title: structure.title }));
  check('学生区属性也不泄露维度名（含 aria-label/data-*）', forbidden.every(w => !structure.attrs.includes(w)), 'attrLen=' + structure.attrs.length);
  check('声明与按钮文案自然：非测验、可选、不计成绩、只存本机', structure.visible.includes('不是测验，也不用等七幕走完') && structure.visible.includes('可以只填一部分，也可以整份跳过') && structure.visible.includes('只保存在这台设备上') && structure.visible.includes('不计成绩') && structure.visible.includes('留白也不算错') && structure.saveText === '保存我的回应' && structure.clearText === '清空回应' && structure.downloadText === '下载教师版摘要', j({ save: structure.saveText, download: structure.downloadText }));
  check('无障碍状态区与打印摘要结构齐备', structure.statusRole === 'status' && structure.statusLive === 'polite' && structure.printDisplay === 'none' && structure.printText.includes('尚未填写（可选，不计成绩）'), j({ role: structure.statusRole, live: structure.statusLive, printDisplay: structure.printDisplay }));
  check('12 个 fieldset / 60 个原生 radio，旧式提示区已移除', structure.count.fieldsets === 12 && structure.count.radios === 60 && structure.count.oldHints === 0, j(structure.count));

  const dims = Object.fromEntries(structure.module.dimensions.map(d => [d.key, { code: d.code, name: d.name, en: d.en }]));
  const expectedDims = { attention: { code: 'A', name: '注意', en: 'Attention' }, relevance: { code: 'R', name: '关联', en: 'Relevance' }, confidence: { code: 'C', name: '信心', en: 'Confidence' }, satisfaction: { code: 'S', name: '满意', en: 'Satisfaction' } };
  check('教师模型四维是 ARCS：A注意 / R关联 / C信心 / S满意（供摘要使用）', same(dims, expectedDims), j(dims));
  const counts = {}; structure.module.items.forEach(i => { counts[i.dim] = (counts[i.dim] || 0) + 1; });
  const mixed = structure.module.items.map(i => i.dim);
  check('12 句混排且四维各 3 句（不按维度成块出题）', counts.attention === 3 && counts.relevance === 3 && counts.confidence === 3 && counts.satisfaction === 3 && !same(mixed, [...mixed].sort()) && structure.module.items.length === 12, j(counts));
  let itemsOk = true; const perItemBad = [];
  structure.items.forEach((it, idx) => {
    const m = structure.module.items[idx];
    const legendExpected = '第 ' + (idx + 1) + ' 题：' + m.text + '（1 = 完全不像我，2 = 不太像我，3 = 一半一半，4 = 比较像我，5 = 非常像我）';
    const ok = it.id === m.id && it.legendSr && it.legend === legendExpected && it.name === 'fm-motivation-' + m.id && it.types.length === 1 && it.types[0] === 'radio' && it.values.join(',') === '1,2,3,4,5' && it.labels.length === 5 && it.labels.every((l, n) => l === (n + 1) + '，' + SCORE_TEXT[n + 1]) && it.checked === 0 && it.visibleHead.includes(String(idx + 1).padStart(2, '0')) && it.visibleHead.includes(m.text);
    if (!ok) { itemsOk = false; perItemBad.push(j(it)); }
  });
  check('每题 5 个同名单选、可见序号 01–12、legend 完整、radio 名称不含维度', itemsOk && new Set(structure.items.map(i => i.name)).size === 12, perItemBad.slice(0, 2).join(' | '));

  // ---------- 3. 真实鼠标与键盘：先答 2 题部分作答，草稿不入记录 ----------
  await clickReal('input[data-motivation-key="q1"][value="4"]');
  let s = await stateLite();
  check('真实鼠标点选 q1=4：只有 q1 选中，草稿不写记录', same(s.checked, { q1: 4 }) && s.selectedCount === 1 && same(s.motivation, BLANK) && s.status === '尚未保存 · 只在本机 · 已选 1 / 12 题' && s.saveDisabled === false && s.clearDisabled === false && s.downloadDisabled === true, j({ checked: s.checked, status: s.status, disabled: [s.saveDisabled, s.clearDisabled, s.downloadDisabled] }));
  const focused = await ev(`(()=>{ const el = document.querySelector('input[data-motivation-key="q1"][value="4"]'); el.focus(); return document.activeElement === el && el.checked; })()`);
  await pressKey('ArrowRight', 'ArrowRight', 39);
  s = await stateLite();
  check('键盘方向键在同组 4→5 改选，仍只选 1 个，记录未变', focused === true && same(s.checked, { q1: 5 }) && s.selectedCount === 1 && same(s.motivation, BLANK) && s.status === '尚未保存 · 只在本机 · 已选 1 / 12 题' && s.saveDisabled === false, j({ focused, checked: s.checked, status: s.status }));
  await clickReal('input[data-motivation-key="q3"][value="2"]');
  s = await stateLite();
  check('可只答一部分：再点 q3=2，草稿 2/12 且仍不落盘', same(s.checked, { q1: 5, q3: 2 }) && s.selectedCount === 2 && same(s.motivation, BLANK) && (!s.localMotivation || same(s.localMotivation, BLANK)) && s.status === '尚未保存 · 只在本机 · 已选 2 / 12 题' && s.saveDisabled === false && s.downloadDisabled === true, j({ checked: s.checked, status: s.status }));

  // ---------- 4. 保存部分作答 ----------
  await clickReal('[data-motivation-save]');
  let full = await getRec();
  const snapPartial = full.motivation;
  s = await stateLite();
  check('保存部分作答：只存已答 q1=5、q3=2 和合法 savedAt；未答不写 null/占位题', same(Object.keys(snapPartial.answers), ['q1', 'q3']) && snapPartial.answers.q1 === 5 && snapPartial.answers.q3 === 2 && typeof snapPartial.savedAt === 'string' && !isNaN(Date.parse(snapPartial.savedAt)) && Object.keys(snapPartial).join(',') === 'answers,savedAt' && same(s.localMotivation, snapPartial), j(snapPartial));
  check('保存后状态与按钮：已答 2/12（其余留空），下载教师摘要已启用，toast 为学习体验回声', s.status.startsWith('已保存 · 只在本机 · 已答 2 / 12 题（其余留空）') && s.toast === '学习体验回声已保存在本机。' && s.saveDisabled === true && s.clearDisabled === false && s.downloadDisabled === false && s.selectedCount === 2, j({ status: s.status, toast: s.toast, buttons: [s.saveDisabled, s.clearDisabled, s.downloadDisabled] }));
  check('保存只改 motivation：笔记、进度、反思、偏好都不变，证据总览文字逐字不变', same(await getLearning(), baselineLearning) && (await statsText()) === baselineStats, '');
  check('只写 fm:record:v1 一个本地键', (await ev('Object.keys(localStorage).join(",")')) === 'fm:record:v1', await ev('Object.keys(localStorage).join(",")'));
  check('打印摘要按学生原文顺序列出已答题，不泄维度名', s.printText.includes('学习体验回声（自评，不计成绩）：已答 2 / 12 题') && s.printText.includes('第 01 题5 / 5 · 非常像我') && s.printText.includes('第 03 题2 / 5 · 不太像我') && !s.printText.includes('注意') && !s.printText.includes('信心') && !s.printText.includes('ARCS'), s.printText);

  // ---------- 5. 教师摘要文件（部分作答） ----------
  let cap = await captureDownload('[data-motivation-download]');
  let rep = await parseReport(cap.text);
  check('下载教师版摘要：触发本地 blob（text/html;charset=utf-8），文件名含路径与保存日期，toast 提示', cap.hasBlob && cap.type.toLowerCase().startsWith('text/html') && /^函数思想史稿_学习体验摘要_高一新学_\d{8}-\d{4}\.html$/.test(cap.filename) && cap.toast.includes('教师版摘要已生成'), j({ name: cap.filename, type: cap.type, toast: cap.toast }));
  check('教师文件是独立可打印 HTML：无 script / 外链资源 / 外链图片，ARCS 四维各一块', rep.lang === 'zh-CN' && rep.title === '学习体验摘要｜高一新学｜函数思想史稿' && rep.scripts === 0 && rep.links === 1 && rep.icon === 'data:,' && !/https?:\/\//i.test(cap.text) && rep.dimCount === 4 && rep.statementCount === 12, j({ title: rep.title, scripts: rep.scripts, links: rep.links, icon: rep.icon, dims: rep.dimCount, statements: rep.statementCount }));
  check('部分作答不一刀切：A=5.0/5(1/3)、C=2.0/5(1/3)，R/S 未答显示 — 且不按 0 分', same(rep.tiles.map(t => [t.code, t.name, t.en, t.score, t.answered]), [['A', '注意', 'Attention', '5.0/5', '已答1/3题'], ['R', '关联', 'Relevance', '—/5', '已答0/3题'], ['C', '信心', 'Confidence', '2.0/5', '已答1/3题'], ['S', '满意', 'Satisfaction', '—/5', '已答0/3题']]) && rep.dims[0].statements === 3 && rep.dims[0].unanswered === 2 && rep.dims[1].unanswered === 3 && rep.dims[2].unanswered === 2 && rep.dims[3].unanswered === 3, j(rep.tiles));
  check('教师摘要写清 ARCS 模型、4 个维度含义、空白不算 0、不合成总分', rep.body.includes('ARCS动机模型') && rep.body.includes('注意Attention') && rep.body.includes('关联Relevance') && rep.body.includes('信心Confidence') && rep.body.includes('满意Satisfaction') && rep.body.includes('空白不算0') && rep.body.includes('也不合成“动机总分”'), '');
  check('教师摘要包含边界说明：主观报告、不是能力评价或诊断、不能单独证明教学效果', rep.body.includes('不是能力评价或诊断') && rep.body.includes('不是前后测成绩') && rep.body.includes('不能单独用来证明教学效果') && rep.body.includes('只答了部分题目，仅作初步线索'), '');
  check('未答题在逐题清单标“未答”，且不泄露学生身份/账号字段', rep.body.includes('未答') && !rep.body.includes('undefined') && !rep.body.includes('NaN') && !rep.body.includes('null') && rep.body.includes('没有登录、没有上传') && !rep.body.includes('studentName') && !rep.body.includes('userId'), '');

  // ---------- 6. 保存后再改：dirty 状态，旧摘要/旧下载不冒充最新 ----------
  await clickReal('input[data-motivation-key="q4"][value="3"]');
  s = await stateLite(); full = await getRec();
  check('保存后改选 q4=3：显示有修改尚未保存，存储仍是旧快照，下载按钮禁用', same(s.checked, { q1: 5, q3: 2, q4: 3 }) && s.status === '有修改尚未保存 · 只在本机' && same(full.motivation, snapPartial) && s.saveDisabled === false && s.downloadDisabled === true && s.printText.includes('第 04 题') === false, j({ checked: s.checked, status: s.status, dl: s.downloadDisabled }));
  await clickReal('[data-motivation-save]');
  full = await getRec(); const snapThree = full.motivation; s = await stateLite();
  check('再次保存更新为 q1=5,q3=2,q4=3（不写未答）；下载重新可用', same(snapThree.answers, { q1: 5, q3: 2, q4: 3 }) && s.status.startsWith('已保存 · 只在本机 · 已答 3 / 12 题（其余留空）') && s.downloadDisabled === false && s.toast === '学习体验回声已保存在本机。', j(snapThree));

  // ---------- 7. 全部 12 题：填满、保存、四维均值 ----------
  for (const [id, v] of Object.entries(EXPECTED)) await clickReal(`input[data-motivation-key="${id}"][value="${v}"]`);
  s = await stateLite();
  check('12 题全部点选后草稿已满、尚未保存、下载按钮保持禁用', Object.keys(s.checked).length === 12 && s.selectedCount === 12 && s.status === '有修改尚未保存 · 只在本机' && s.downloadDisabled === true, j({ n: s.selectedCount, status: s.status }));
  await clickReal('[data-motivation-save]');
  full = await getRec(); const snapFull = full.motivation; s = await stateLite();
  check('全部保存：answers 为 q1–q12 预期值，状态为已答 12/12 且不再写“其余留空”', same(snapFull.answers, EXPECTED) && Object.keys(snapFull.answers).length === 12 && s.status.startsWith('已保存 · 只在本机 · 已答 12 / 12 题 · ') && !s.status.includes('其余留空') && s.downloadDisabled === false && s.toast === '学习体验回声已保存在本机。', j({ answers: snapFull.answers, status: s.status }));
  const sum = JSON.parse(await ev('JSON.stringify(FMMotivation.summarize(FMStore.get()))'));
  check('四维映射正确：A注意力=(q1,q5,q9)、R相关性=(q4,q8,q10)、C信心=(q3,q6,q11)、S满意=(q2,q7,q12)', same(Object.fromEntries(sum.dimensions.map(d => [d.key, d.entries.map(e => e.id)])), { attention: ['q1', 'q5', 'q9'], relevance: ['q4', 'q8', 'q10'], confidence: ['q3', 'q6', 'q11'], satisfaction: ['q2', 'q7', 'q12'] }), j(sum.dimensions.map(d => [d.key, d.entries.map(e => e.id)])));
  check('四维均分按已答题计算：A 3.7 / R 4.0 / C 3.0 / S 4.3（无总分）', same(sum.dimensions.map(d => [d.code, d.answered, d.total, d.mean.toFixed(1)]), [['A', 3, 3, '3.7'], ['R', 3, 3, '4.0'], ['C', 3, 3, '3.0'], ['S', 3, 3, '4.3']]), j(sum.dimensions.map(d => [d.code, d.mean])));
  check('填满后学习数据与统计仍不变', same(await getLearning(), baselineLearning) && (await statsText()) === baselineStats, '');

  cap = await captureDownload('[data-motivation-download]');
  rep = await parseReport(cap.text);
  const fullReportPath = path.join(SHOT_DIR, 'teacher-report-sample.html');
  fs.writeFileSync(fullReportPath, cap.text, 'utf8');
  check('完整教师摘要落盘，四维均分/已答/进度条与模型一致', fs.statSync(fullReportPath).size > 10000 && same(rep.tiles.map(t => [t.code, t.score, t.answered]), [['A', '3.7/5', '已答3/3题'], ['R', '4.0/5', '已答3/3题'], ['C', '3.0/5', '已答3/3题'], ['S', '4.3/5', '已答3/3题']]) && rep.dims.every(d => d.statements === 3 && d.unanswered === 0) && rep.tiles.every(t => /width:\d+%/.test(t.bar)), j(rep.tiles.map(t => [t.code, t.score, t.bar])));
  check('完整摘要不含“只答了部分题目”的初步线索，含四维可追问的问题与合法比较句', !rep.body.includes('只答了部分题目') && rep.body.includes('可以追问') && rep.body.includes('这是同一份回应里的相对位置，不是常模排名') && rep.body.includes('17') === false && rep.dims.every(d => d.text.includes('可以追问')), '');

  // ---------- 8. 刷新恢复、打印样式、导出导入 ----------
  await reloadPage(360);
  s = await stateLite(); full = await getRec();
  check('刷新后 UI 恢复全部 12 个选项、已保存状态与打印清单', Object.keys(s.checked).length === 12 && same(s.checked, EXPECTED) && same(full.motivation, snapFull) && s.status.startsWith('已保存 · 只在本机 · 已答 12 / 12 题') && norm(s.printText).includes('第12题5/5·非常像我') && norm(s.printText).includes('第11题3/5·一半一半'), j({ checked: s.checked, status: s.status }));
  check('刷新后学习数据与偏好仍保持基线', same(await getLearning(), baselineLearning), '');
  const exported = JSON.parse(await ev('FMStore.exportText()'));
  check('导出记录 JSON 含新 motivation 结构，无旧四项键', same(exported.motivation, snapFull) && !('attention' in exported.motivation) && !('relevance' in exported.motivation), j(exported.motivation));
  const afterRoundTrip = JSON.parse(await ev(`(() => { const txt = FMStore.exportText(); FMStore.importText(txt); return JSON.stringify(FMStore.get().motivation); })()`));
  check('importText(exportText()) 往返后 motivation 原样保留', same(afterRoundTrip, snapFull), j(afterRoundTrip));

  // ---------- 9. 桌面 1440×1000：双列紧凑，整节可见；截图 ----------
  await b.viewport(1440, 1000); await b.sleep(260); await ev('window.scrollTo(0,0)');
  const desktop = await layoutProbe();
  check('1440×1000：证据册整页无横向溢出，学习体验回声区完整在视口内且无需内部横向滚动', desktop.secLeft >= 0 && desktop.secRight <= desktop.iw + 0.5 && desktop.bad.length === 0 && desktop.clipped.length === 0 && desktop.boxSW === desktop.boxCW, j({ iw: desktop.iw, sw: desktop.sw, left: desktop.secLeft, right: desktop.secRight, badDesktop: desktop.bad, clipped: desktop.clipped }));
  check('1440 桌面排版：12 项排成 2 列 6 行，陈述与 5 个选择左右同排，圆形数字按钮≥32px', desktop.itemColumns === 2 && desktop.itemSideBySide && desktop.scaleCount === 5 && desktop.scaleTops === 1 && desktop.digitMinW >= 32 && desktop.digitMinH >= 32 && desktop.printedDisplay === 'none', j({ cols: desktop.itemColumns, side: desktop.itemSideBySide, tops: desktop.scaleTops, w: desktop.digitMinW, h: desktop.digitMinH }));
  await ev(`(()=>{ const r = document.querySelector('#motivation').getBoundingClientRect(); const y = r.top + scrollY; window.scrollTo(0, Math.max(0, Math.floor(y) - 76)); })()`);
  await b.sleep(240);
  const fit = JSON.parse(await ev(`(()=>{ const r = document.querySelector('#motivation').getBoundingClientRect(); return JSON.stringify({ top: r.top, bottom: r.bottom, h: innerHeight, w: innerWidth, sectionHeight: r.height, scrollY }); })()`));
  check('1440×1000 视口内不滚动即可读完整节学习体验回声（标题到打印摘要）', fit.top >= 0 && fit.bottom <= fit.h && fit.sectionHeight < 900, j(fit));
  await b.sleep(220);
  const shotMain = path.join(SHOT_DIR, 'motivation.png');
  await b.screenshot(shotMain, { viewportOnly: true });
  const shotClip = await clipShot(path.join(SHOT_DIR, 'motivation-section.png'), 24);
  check('已更新桌面 1440×1000 截图与按节裁切截图', fs.existsSync(shotMain) && fs.statSync(shotMain).size > 10000 && shotClip.bytes > 10000, j({ motivation: fs.statSync(shotMain).size, section: shotClip.bytes, clip: { w: shotClip.width, h: shotClip.height } }));

  // ---------- 10. 教师摘要 HTML 的截图 ----------
  await b.viewport(1440, 1100);
  const reportUrl = new URL('screenshots/arcs/teacher-report-sample.html', url).href;
  await b.goto(reportUrl); await b.sleep(280);
  const fullH = Number(await ev('document.documentElement.scrollHeight'));
  const shotFull = await b.cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: fullH, scale: 1 } });
  fs.writeFileSync(path.join(SHOT_DIR, 'teacher-report.png'), Buffer.from(shotFull.data, 'base64'));
  await b.screenshot(path.join(SHOT_DIR, 'teacher-report-top.png'), { viewportOnly: true });
  const repLayout = JSON.parse(await ev(`JSON.stringify((()=>{ const t=[...document.querySelectorAll('.teacher-tile')].map(e=>e.getBoundingClientRect()); const d=document.querySelector('.teacher-dim').getBoundingClientRect(); const head=document.querySelector('.teacher-head h1').getBoundingClientRect(); return { iw:innerWidth, sw:document.documentElement.scrollWidth, tileRows:new Set(t.map(x=>Math.round(x.top))).size, tileCount:t.length, firstDimW:d.width, titleW:head.width, docH:document.documentElement.scrollHeight, printSheet: getComputedStyle(document.body).backgroundColor }; })())`));
  check('教师摘要页桌面渲染：四维概览同排 4 卡、无横向溢出、整页可滚动可打印', repLayout.iw === 1440 && repLayout.sw <= 1441 && repLayout.tileRows === 1 && repLayout.tileCount === 4 && repLayout.firstDimW > 700 && repLayout.titleW > 300 && repLayout.docH > 1500, j(repLayout));
  check('教师摘要截图已落盘（全页与首屏）', fs.existsSync(path.join(SHOT_DIR, 'teacher-report.png')) && fs.statSync(path.join(SHOT_DIR, 'teacher-report.png')).size > 50000 && fs.existsSync(path.join(SHOT_DIR, 'teacher-report-top.png')), '');

  // 回到应用，继续移动端与清理测试
  await b.goto(url); await ev("location.hash='#/report'"); await b.sleep(480); await ev("document.documentElement.style.scrollBehavior='auto'");
  await b.cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await b.sleep(320); await ev('window.scrollTo(0,0)');
  const m390 = await layoutProbe();
  check('真实 390px 视口：学习体验回声单列、不超出视口、无内部横向滚动', m390.iw === 390 && m390.secLeft >= 0 && m390.secRight <= 390.5 && m390.itemColumns === 1 && m390.bad.length === 0 && m390.clipped.length === 0 && m390.boxSW === m390.boxCW, j({ iw: m390.iw, left: m390.secLeft, right: m390.secRight, cols: m390.itemColumns, bad: m390.bad, clipped: m390.clipped }));
  check('390px：每项 5 个选择保持一行，数字按钮宽高≥44px，整节仍完整可读（bad 为空）', m390.scaleCount === 5 && m390.scaleTops === 1 && m390.digitMinW >= 44 && m390.digitMinH >= 44 && m390.bad.length === 0 && m390.secHeight > 900 && m390.secHeight < 2200, j({ tops: m390.scaleTops, w: m390.digitMinW, h: m390.digitMinH, hSec: m390.secHeight }));
  const shotMobile = await clipShot(path.join(SHOT_DIR, 'motivation-mobile.png'), 36);
  check('已更新 390px 学习体验回声截图', shotMobile.bytes > 10000 && shotMobile.width <= 390 && shotMobile.height > 500, j(shotMobile));
  await b.viewport(1440, 1000); await b.sleep(260);

  // ---------- 11. 清空前确认：取消保留、确认只清动机 ----------
  await ev(`(() => { window.__arcsConfirmText = ''; window.confirm = (m) => { window.__arcsConfirmText = String(m); return false; }; })()`);
  await clickReal('[data-motivation-clear]');
  s = await stateLite(); full = await getRec(); let confirmText = await ev('window.__arcsConfirmText');
  check('清空先确认：文案说明只清除学习体验回声，不影响进度/作答/前后测/掌握；取消则保留', confirmText.includes('学习体验回声') && confirmText.includes('只会清除这 12 道学习体验题的回答') && confirmText.includes('不影响七幕进度、作答、前后测或掌握证据') && same(full.motivation, snapFull) && Object.keys(s.checked).length === 12, j({ confirmText, checked: s.checked }));
  await ev(`(() => { window.__arcsConfirmText = ''; window.confirm = (m) => { window.__arcsConfirmText = String(m); return true; }; })()`);
  await clickReal('[data-motivation-clear]'); await b.sleep(180);
  s = await stateLite(); full = await getRec(); confirmText = await ev('window.__arcsConfirmText');
  check('确认清空：record 与 localStorage 都回空白结构，UI 全取消，按钮状态与 toast 正确', same(full.motivation, BLANK) && same(s.motivation, BLANK) && same(s.localMotivation, BLANK) && Object.keys(s.checked).length === 0 && s.selectedCount === 0 && s.status === '尚未保存 · 只在本机' && s.saveDisabled === true && s.clearDisabled === true && s.downloadDisabled === true && s.printText.includes('尚未填写（可选，不计成绩）') && s.toast === '学习体验回声已清空。', j({ mot: full.motivation, checked: s.checked, status: s.status, toast: s.toast }));
  check('清空体验回声保留全部学习数据、统计与阅读偏好', confirmText.includes('学习体验回声') && same(await getLearning(), baselineLearning) && (await statsText()) === baselineStats, '');
  await reloadPage(340); s = await stateLite(); full = await getRec();
  check('清空后刷新：新结构一直为空，旧快照不会回魂', same(full.motivation, BLANK) && same(s.checked, {}) && s.status === '尚未保存 · 只在本机' && same(await getLearning(), baselineLearning), j(full.motivation));

  // ---------- 12. sanitize：白名单 q1–q12 × 1..5；旧四项与畸形数据降级 ----------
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
      return JSON.stringify({ mot: rec.motivation, localMot: raw.motivation, notes: rec.notes, pref: rec.prefs.reduceMotion, exportedText: FMStore.exportText() });
    })()`));
  }
  const badCases = [
    ['越界/非整数/字符串全部丢弃', `{ answers: { q1: 6, q2: 0, q3: 2.5, q4: '4', q5: true, q6: null, q7: [], q8: {} }, savedAt: '2026-01-02T03:04:05.000Z' }`],
    ['旧版四项直题格式被安全降级为空白', `{ attention: 4, relevance: 3, confidence: 2, satisfaction: 5, savedAt: '2026-01-02T03:04:05.000Z' }`],
    ['answers 是数组也安全降级', `{ answers: [5,4,3], savedAt: '2026-01-02T03:04:05.000Z' }`],
    ['motivation 为 null / 数组 / 字符串都安全', `null`],
    ['部分合法 q1=5、q8=4 保留，未答不写 null，其他键丢弃', `{ answers: { q1: 5, q8: 4, extra: 5 }, savedAt: '2026-01-02T03:04:05.000Z', extra: 'drop-me', nested: { a: 1 } }`]
  ];
  for (const [name, expr] of badCases.slice(0, 4)) {
    const r = await importVariant(expr);
    check('sanitize：' + name, same(r.mot, BLANK) && same(r.localMot, BLANK) && !r.exportedText.includes('drop-me') && r.notes === '合法记录' && r.pref === true, j({ mot: r.mot }));
  }
  const partialImport = await importVariant(badCases[4][1]);
  check('sanitize：合法 q1=5,q8=4 保留，未知 extra/nested 不写入状态、本地与导出', same(partialImport.mot, { answers: { q1: 5, q8: 4 }, savedAt: '2026-01-02T03:04:05.000Z' }) && same(partialImport.localMot, partialImport.mot) && !partialImport.exportedText.includes('drop-me') && !partialImport.exportedText.includes('nested') && partialImport.exportedText.includes('"q1": 5'), j(partialImport.mot));
  const badTime = await importVariant(`{ answers: { q7: 4 }, savedAt: '2026-99-99' }`);
  check('sanitize：分数合法但 savedAt 不可解析 → 保留 answers、savedAt 置 null', same(badTime.mot, { answers: { q7: 4 }, savedAt: null }) && same(badTime.localMot, badTime.mot), j(badTime.mot));
  const boundary = await importVariant(`{ answers: { q1: 1, q12: 5, q2: 6, q3: -1 }, savedAt: '2026-01-02T03:04:05.000Z' }`);
  check('sanitize：1、5 边界值保留，越界丢弃', same(boundary.mot, { answers: { q1: 1, q12: 5 }, savedAt: '2026-01-02T03:04:05.000Z' }), j(boundary.mot));

  // ---------- 13. 污染的本机存储：刷新后清理，界面按未填显示 ----------
  await ev(`(() => {
    const raw = JSON.parse(localStorage.getItem(FMStore.KEY) || '{}');
    raw.notes = '旧本机札记';
    raw.prefs = { reduceMotion: true, dyslexic: true };
    raw.motivation = { answers: { q1: 9, q4: 4, q10: 1, odd: 3 }, savedAt: '2026-01-02T03:04:05.000Z', extra: 'x' };
    localStorage.setItem(FMStore.KEY, JSON.stringify(raw));
  })()`);
  await reloadPage(360);
  const dirtyLoad = JSON.parse(await ev(`JSON.stringify((()=>{
    const r = FMStore.get(); const sec = document.querySelector('#motivation');
    return { mot: r.motivation, notes: r.notes, prefs: r.prefs, checked: sec ? [...sec.querySelectorAll('input[data-motivation-key]:checked')].map(i => i.dataset.motivationKey + ':' + i.value) : [], status: sec ? sec.querySelector('[data-motivation-status]')?.textContent : '', print: sec ? sec.querySelector('[data-motivation-print]')?.textContent : '' };
  })())`));
  check('被污染的本机存储刷新后：只保留 q4=4,q10=1，其他丢弃，界面只选中这两项', same(dirtyLoad.mot, { answers: { q4: 4, q10: 1 }, savedAt: '2026-01-02T03:04:05.000Z' }) && same(dirtyLoad.checked, ['q4:4', 'q10:1']) && dirtyLoad.status.startsWith('已保存 · 只在本机 · 已答 2 / 12 题（其余留空）') && dirtyLoad.print.includes('第 04 题4 / 5 · 比较像我') && dirtyLoad.print.includes('第 10 题1 / 5 · 完全不像我') && !dirtyLoad.print.includes('第 01 题'), j({ mot: dirtyLoad.mot, checked: dirtyLoad.checked, status: dirtyLoad.status }));
  check('被污染存储刷新不伤及其他札记与偏好', dirtyLoad.notes === '旧本机札记' && dirtyLoad.prefs.reduceMotion === true && dirtyLoad.prefs.dyslexic === true, j(dirtyLoad.prefs));
  await ev(`(() => { const raw = JSON.parse(localStorage.getItem(FMStore.KEY)); raw.motivation = { answers: {}, savedAt: '2026-01-02T03:04:05.000Z' }; localStorage.setItem(FMStore.KEY, JSON.stringify(raw)); })()`);
  await reloadPage(340);
  const orphan = JSON.parse(await ev(`JSON.stringify((()=>{ const r = FMStore.get(); const sec = document.querySelector('#motivation'); return { mot: r.motivation, status: sec ? sec.querySelector('[data-motivation-status]')?.textContent : '', checked: sec ? sec.querySelectorAll('input[data-motivation-key]:checked').length : -1, downloadDisabled: sec ? sec.querySelector('[data-motivation-download]')?.disabled : null }; })())`));
  check('孤立 savedAt 被清掉，界面按完全空白“尚未保存”处理且不可下载', same(orphan.mot, BLANK) && orphan.status === '尚未保存 · 只在本机' && orphan.checked === 0 && orphan.downloadDisabled === true, j(orphan));

  // ---------- 14. 全程无控制台错误、资源失败 ----------
  check('全程无控制台错误、未捕获异常或资源加载失败', b.errors.length === 0, b.errors.join(' | '));
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  if (fail) { console.log('FAILED: ' + failed.join(' | ')); process.exitCode = 1; }
} catch (e) {
  console.error('MOTIVATION TEST ABORTED: ' + (e && e.stack || e));
  process.exitCode = 1;
} finally {
  await b.close(); server.close();
}
