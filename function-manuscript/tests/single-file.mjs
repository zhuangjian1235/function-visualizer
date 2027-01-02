// 单文件版验收：只把一个 HTML 放进空目录，断网、file:// 双击，从首页走到主要功能与内嵌文档。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, ROOT } from './browser-harness.mjs';

const built = path.resolve(ROOT, '..', '函数思想史稿_单文件版_v3.6.0.html');
const isolated = fs.mkdtempSync(path.join(os.tmpdir(), 'fm-single-only-'));
const oneFile = path.join(isolated, '函数思想史稿.html');
fs.copyFileSync(built, oneFile);
let pass = 0, fail = 0;
function check(name, ok, detail = '') { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); }
const b = await launchBrowser();
const httpRequests = [];
b.cdp.on('Network.requestWillBeSent', ev => { if (/^https?:/i.test(ev.request.url)) httpRequests.push(ev.request.url); });

try {
  const html = fs.readFileSync(built, 'utf8');
  check('单文件存在且是有效 HTML，体积合理（未压缩媒体 base64 内嵌）', html.startsWith('<!doctype html>') && html.includes('函数思想史稿 v3.6.0 · 单文件版') && Buffer.byteLength(html) > 6_000_000 && Buffer.byteLength(html) < 16_000_000, `${Buffer.byteLength(html)} bytes`);
  check('样式与脚本均已内联，没有外链样式或脚本', !/<link[^>]+rel=["']stylesheet["']/i.test(html) && !/<script[^>]+\bsrc=["'][^"']+/i.test(html) && (html.match(/<script\b[^>]*data-source=/g) || []).length === 18);
  check('七张底图、角色立绘、工具栏和 docs 三个目录的原料变成内嵌资源', ['w1.svg','w2.svg','w3.svg','w4.svg','w5.svg','w6.svg','w7.svg'].every(w => html.includes(`art/backgrounds/${w}`)) === false && html.includes('window.FMInlineAssets') && html.includes('window.FMInlineFiles') && html.includes('"toolbox.html"') && html.includes('function-learning-guide-v3.6.0.pdf') && html.includes('function-learning-guide-v3.6.0.html'));
  check('隔离目录里只有这一份 HTML', fs.readdirSync(isolated).length === 1 && fs.readdirSync(isolated)[0] === '函数思想史稿.html');

  // 断网：后面的数据图、脚本和 PDF/导读文档只能来自本文件。
  await b.cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0, connectionType: 'none' });
  await b.viewport(1440, 1000);
  await b.goto(pathToFileURL(oneFile).href + '?single=' + Date.now());
  await b.sleep(900);

  const boot = JSON.parse(await b.evaluate(`JSON.stringify({
    title: document.title, version: window.FMContent.VERSION,
    h1: document.querySelector('.ot-hero h1')?.innerText || '',
    paths: document.querySelectorAll('[data-select-track]').length,
    links: document.querySelectorAll('link[rel="stylesheet"]').length,
    extScripts: [...document.scripts].filter(s => s.src).length,
    inlineScripts: [...document.scripts].filter(s => s.dataset.source).length,
    docStyles: document.querySelectorAll('style').length,
    toolboxHref: document.querySelector('.ot-toolbox-link')?.getAttribute('href') || '',
    bg: getComputedStyle(document.querySelector('.ot-scene')).backgroundImage.slice(0, 40),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    overflow: document.documentElement.scrollWidth - window.innerWidth
  })`));
  check('单独双击 file:// 即可进入封面：游戏原貌、三条路线、故事入口都在', boot.title.includes('变化与对应') && boot.version === '3.6.0' && boot.h1.includes('函数') && boot.paths === 3 && boot.overflow <= 1, JSON.stringify({ title: boot.title, version: boot.version, paths: boot.paths, overflow: boot.overflow }));
  check('首页画面来自内嵌 data URI，而不是旁边的任何文件', boot.bg.startsWith('url("data:image/svg+xml;base64,') && boot.links === 0 && boot.extScripts === 0 && boot.inlineScripts === 18 && boot.docStyles === 8, boot.bg);
  check('所有文档级资源只来自本文件；断网后没有发起或依赖 HTTP(S) 请求', httpRequests.length === 0, JSON.stringify(httpRequests.slice(0, 3)));
  await b.screenshot(path.join(ROOT, 'screenshots', 'single-file-home.png'), { viewportOnly: true });

  await b.evaluate(`document.querySelector('[data-select-track="h1"]').click()`);
  await b.sleep(420);
  const w1 = JSON.parse(await b.evaluate(`JSON.stringify({
    hash: location.hash, title: document.querySelector('.vn-scene-head h1')?.innerText || '',
    backdrop: getComputedStyle(document.querySelector('.vn-backdrop')).backgroundImage.slice(0, 42),
    art: !!document.querySelector('.vn-static-art svg'), prose: !!document.querySelector('.vn-prose')
  })`));
  check('从首页选路线后，故事第一幕完整显示（布景/画境/对白）', w1.hash === '#/window/w1' && w1.title.includes('泥板上的第一问') && w1.art && w1.prose && w1.backdrop.startsWith('url("data:image/svg+xml;base64,'), JSON.stringify(w1));
  let portrait = null, demo = false;
  for (let i = 0; i < 30; i++) {
    const s = JSON.parse(await b.evaluate(`JSON.stringify({
      p: (()=>{const im=document.querySelector('.vn-portrait img');return im?{src:im.src.slice(0,42),nw:im.naturalWidth}:null})(),
      demo: !!document.querySelector('.vn-board.is-demo [data-story-slider]'),
      skip: !!document.querySelector('[data-predict-skip]'),
      next: !!document.querySelector('[data-story-next]')
    })`));
    if (s.p && s.p.nw > 0) portrait = s.p;
    demo = s.demo;
    if (portrait && demo) break;
    if (s.skip) await b.evaluate(`document.querySelector('[data-predict-skip]').click()`);
    else if (s.next) await b.evaluate(`document.querySelector('[data-story-next]').click()`);
    else if (await b.evaluate(`!!document.querySelector('[data-story-option]')`)) await b.evaluate(`(()=>{const o=[...document.querySelectorAll('[data-story-option]')];if(o[0])o[0].click()})()`);
    await b.sleep(120);
  }
  check('人物立绘也来自内嵌 SVG，图像真实可用；随讲动画能到达', !!portrait && portrait.src.startsWith('data:image/svg+xml;base64,') && demo, JSON.stringify(portrait));
  await b.screenshot(path.join(ROOT, 'screenshots', 'single-file-w1.png'), { viewportOnly: true });

  // 路线切换：地图、证据册、前测全部用同一份文档正常进入。
  const routes = [];
  for (const [hash, marker] of [['#/map','.map-page'], ['#/report','.report-page'], ['#/assess/pre','.assess-page']]) {
    await b.evaluate(`location.hash=${JSON.stringify(hash)}`); await b.sleep(350);
    routes.push(JSON.parse(await b.evaluate(`JSON.stringify({ok:!!document.querySelector(${JSON.stringify(marker)}),h:document.querySelector('h1')?.innerText||'',over:document.documentElement.scrollWidth-window.innerWidth})`)));
  }
  check('内嵌版的概念图谱、证据册、前测页面都可进入并正常排版', routes.length === 3 && routes.every(r => r.ok && r.over <= 1), JSON.stringify(routes));

  // 回首页，打开学习指南小窗，然后试验内嵌学习资料的三种打开方式。
  await b.evaluate(`location.hash='#/'`); await b.sleep(360);
  await b.evaluate(`window.__openLog=[]; window.__realOpen=window.open.bind(window); window.open=function(...args){ window.__openLog.push(String(args[0])); let w=null; try{w=window.__realOpen(...args)}catch(e){} window.__lastWin=w; return w; }; document.querySelector('.ot-guide-actions [data-guide-open="learn"]').click()`);
  await b.sleep(450);
  const guide = JSON.parse(await b.evaluate(`JSON.stringify({open:!!document.querySelector('.guide-window[open]'),sections:document.querySelectorAll('.guide-window .lg-section').length,pdf:document.querySelector('.guide-window a[href$=".pdf"]')?.getAttribute('href')||'',html:document.querySelector('.guide-window a[href$=".html"]')?.getAttribute('href')||''})`));
  check('学习指南小窗仍可打开：五节目录与完整版入口齐全', guide.open && guide.sections === 5 && guide.pdf.endsWith('.pdf') && guide.html.endsWith('.html'), JSON.stringify(guide));

  await b.evaluate(`document.querySelector('.guide-window a[href$=".pdf"]').click()`);
  await b.sleep(450);
  const pdf = JSON.parse(await b.evaluate(`(async()=>{const u=window.__openLog[window.__openLog.length-1]||'';if(!u.startsWith('blob:'))return JSON.stringify({url:u});const buf=new Uint8Array(await (await fetch(u)).arrayBuffer());return JSON.stringify({url:u.slice(0,5),size:buf.length,magic:String.fromCharCode(...buf.slice(0,5))})})()`));
  const pdfSize = fs.statSync(path.join(ROOT, 'docs/function-learning-guide-v3.6.0.pdf')).size;
  check('从指南小窗点“完整版 PDF”：在新标签打开由内嵌数据生成的 PDF 字节，且与原 PDF 等大', pdf.url === 'blob:' && pdf.magic === '%PDF-' && pdf.size === pdfSize, JSON.stringify({ ...pdf, expected: pdfSize }));
  try { await b.evaluate(`window.__lastWin && window.__lastWin.close()`); } catch (e) { /* 跨进程新标签由浏览器关闭 */ }
  await b.sleep(220);

  await b.evaluate(`document.querySelector('.guide-window a[href$=".html"]').click()`); await b.sleep(900);
  const guidePage = JSON.parse(await b.evaluate(`JSON.stringify((()=>{try{const d=window.__lastWin.document,t=d.body.innerText||'';return {title:d.title,hasPhrase:t.includes('先选一条路'),len:t.length,imgs:[...d.images].every(i=>i.naturalWidth>0)}}catch(e){return {err:e.name+':'+e.message}}})())`));
  check('“打开书页版 HTML”在独立标签打开完整排版版（标题、正文、图片都在）', guidePage.title === '学习指南｜变化与对应 · 函数思想史稿' && guidePage.hasPhrase && guidePage.imgs, JSON.stringify(guidePage));
  await b.evaluate(`window.__lastWin && window.__lastWin.close()`); await b.sleep(200);

  await b.evaluate(`document.querySelector('.guide-window [data-guide-close]').click()`); await b.sleep(180);
  await b.evaluate(`document.querySelector('.ot-toolbox-link').click()`); await b.sleep(850);
  const tool = JSON.parse(await b.evaluate(`JSON.stringify((()=>{try{const w=window.__lastWin,d=w.document,bs=[...d.querySelectorAll('button')].map(b=>b.innerText.trim());return {title:d.title,hasStudy:bs.includes('学习模式'),hasQuad:bs.includes('二次'),has3D:bs.includes('3D'),canvases:d.querySelectorAll('canvas').length}}catch(e){return {err:e.name+':'+e.message}}})())`));
  check('“原函数工具箱”仍在学习指南左边，并且从单文件直接打开原界面', tool.title === '函数可视化网页' && tool.canvases >= 2 && tool.hasStudy && tool.hasQuad && tool.has3D, JSON.stringify(tool));
  const added = await b.evaluate(`(()=>{try{const d=window.__lastWin.document;const btn=[...d.querySelectorAll('button')].find(b=>b.innerText.trim()==='二次');if(!btn)return false;btn.click();return true}catch(e){return false}})()`);
  await b.sleep(600);
  const plotted = JSON.parse(await b.evaluate(`JSON.stringify((()=>{try{const d=window.__lastWin.document;const t=d.body.innerText;return {hasFormula:t.includes('a⋅x')||t.includes('a·x'),hasParam:t.includes('参数'),hasError:!!d.querySelector('.error')}}catch(e){return {err:e.name}}})())`));
  check('工具箱不是静态壳：模板按钮仍能添加函数、显示参数与图象', added && plotted.hasFormula && plotted.hasParam && !plotted.hasError, JSON.stringify(plotted));
  try { await b.evaluate(`window.__lastWin && window.__lastWin.close()`); } catch (e) { /* noop */ }

  check('单文件版完整巡检无控制台错误、异常或失败请求', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 4)));
} catch (e) { fail++; console.log('FAIL  未捕获异常 — ' + (e.stack || e)); }
finally {
  await b.close();
  try { fs.rmSync(isolated, { recursive: true, force: true }); } catch (e) { /* temp cleanup best effort */ }
}
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
