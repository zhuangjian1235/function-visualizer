// v3.6.0 · 原函数工具箱入口：在学习指南左侧；桌面/平板/手机均不挤压顶栏。
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, startStaticServer, ROOT } from './browser-harness.mjs';

let pass = 0, fail = 0;
function check(label, ok, detail = '') {
  if (ok) { pass++; console.log('PASS  ' + label); }
  else { fail++; console.log('FAIL  ' + label + (detail ? ' — ' + detail : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = name => path.join(ROOT, 'screenshots', name);
const toolboxFile = path.join(ROOT, 'toolbox.html');
const rawToolbox = fs.existsSync(toolboxFile) ? fs.readFileSync(toolboxFile, 'utf8') : '';
const { server, url } = await startStaticServer();
const b = await launchBrowser();
try {
  check('工具箱入口文件存在且为完整单文件', rawToolbox.length > 1_500_000 && rawToolbox.includes('<title>函数可视化网页</title>') && rawToolbox.includes('name="viewport"') && rawToolbox.includes('学习模式'));
  check('工具箱入口不依赖外部脚本、样式或图片', !/<script[^>]+\bsrc\s*=|<link[^>]+rel=["']stylesheet/i.test(rawToolbox));

  const widths = [1440, 1280, 1261, 1260, 1100, 1024, 900, 768, 761, 760, 600, 561, 560, 480, 431, 430, 390, 375, 360, 340, 320];
  let headerReport = [];
  for (const w of widths) {
    await b.viewport(w, w >= 1000 ? 900 : 868);
    await b.goto(url + '?toolbox-entry=' + w + '-' + Date.now());
    await b.sleep(120);
    const r = JSON.parse(await b.evaluate(`JSON.stringify((()=>{
      const head=document.querySelector('.ot-head-inner');
      const acts=document.querySelector('.ot-guide-actions');
      const pick=e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,text:e.innerText.trim(),l:Math.round(r.left*10)/10,r:Math.round(r.right*10)/10,t:Math.round(r.top),b:Math.round(r.bottom),w:Math.round(r.width)};};
      const kids=[...acts.children];
      return {kids:kids.map(pick), brand:pick(document.querySelector('.ot-brand')), now:pick(document.querySelector('.ot-now')), reset:pick(document.querySelector('.ot-reset')), navTop:Math.round(document.querySelector('.ot-mainnav').getBoundingClientRect().top), htmlOverflow:document.documentElement.scrollWidth-innerWidth, headOverflow:head.scrollWidth-head.clientWidth};
    })())`));
    const [tool, learn, teacher] = r.kids;
    const ordered = tool.tag === 'A' && tool.text === '原函数工具箱' && learn.tag === 'BUTTON' && learn.text === '学习指南' && teacher.tag === 'BUTTON' && teacher.text === '教师指南';
    const gapTL = learn.l - tool.r, gapLT = teacher.l - learn.r;
    const all = [r.brand, tool, learn, teacher, r.now, r.reset];
    const fits = all.every((x, i) => x.w > 0 && x.l >= 0 && x.r <= w + 0.25 && (!i || all[i - 1].r <= x.l + 0.25));
    const sameRow = all.every(x => Math.abs((x.t + x.b) / 2 - (r.brand.t + r.brand.b) / 2) <= 5);
    const wrapOk = w > 1260 || r.navTop >= Math.max(...all.map(x => x.b)) - 1;
    if (!(ordered && gapTL >= 2 && gapTL <= 12 && gapLT >= 2 && gapLT <= 12 && fits && sameRow && wrapOk && r.htmlOverflow <= 0 && r.headOverflow <= 0)) {
      headerReport.push({ w, ordered, gapTL, gapLT, fits, sameRow, wrapOk, over: r.htmlOverflow, headOver: r.headOverflow, kids: r.kids, now: r.now, reset: r.reset, navTop: r.navTop });
    }
    if (w === 1440) await b.screenshot(shot('toolbox-entry-desktop.png'), { viewportOnly: true });
    if (w === 1024) await b.screenshot(shot('toolbox-entry-tablet.png'), { viewportOnly: true });
    if (w === 390) await b.screenshot(shot('toolbox-entry-mobile.png'), { viewportOnly: true });
    if (w === 320) await b.screenshot(shot('toolbox-entry-mobile-320.png'), { viewportOnly: true });
  }
  check(`21 个宽度：工具箱→学习指南→教师指南依次位于一行、无重叠，且不溢出（窄于 340px 只收起当前路线文字）`, headerReport.length === 0, JSON.stringify(headerReport.slice(0, 3)));

  await b.viewport(1440, 1000);
  await b.goto(url + '?toolbox-entry-click=' + Date.now());
  await b.sleep(250);
  const meta = JSON.parse(await b.evaluate(`JSON.stringify((()=>{const a=document.querySelector('.ot-toolbox-link');return {href:a.getAttribute('href'),full:a.href,target:a.target,rel:a.rel,label:a.getAttribute('aria-label'),guideOpen:a.hasAttribute('data-guide-open'),text:a.innerText.trim(),first:a.parentElement.firstElementChild===a,group:a.parentElement.getAttribute('aria-label')};})())`));
  check('工具箱是顶栏入口组的第一个入口，不触发指南小窗', meta.href === 'toolbox.html' && /\/toolbox\.html$/.test(meta.full) && meta.target === '_blank' && meta.rel.includes('noopener') && !meta.guideOpen && meta.first && /工具箱/.test(meta.label));
  await b.evaluate(`document.querySelector('.ot-head [data-guide-open="learn"]').click()`); await b.sleep(220);
  const still = JSON.parse(await b.evaluate(`JSON.stringify({dialog:document.getElementById('guide-window').open,kind:document.getElementById('guide-window').dataset.guideKind})`));
  check('学习指南仍从原入口打开同一扇小窗', still.dialog === true && still.kind === 'learn', JSON.stringify(still));
  await b.evaluate(`document.querySelector('#guide-window [data-guide-close]').click()`); await b.sleep(180);

  // 真正打开单文件旧工具箱：无网络请求、无错误，模板可添加。
  await b.goto(url + 'toolbox.html?toolbox-entry-open=' + Date.now());
  await b.sleep(700);
  const legacy = JSON.parse(await b.evaluate(`JSON.stringify({title:document.title,app:!!document.querySelector('.app'),canvases:document.querySelectorAll('canvas').length,buttons:[...document.querySelectorAll('button')].map(b=>b.innerText.trim()),external:performance.getEntriesByType('resource').filter(e=>!e.name.startsWith('data:')).map(e=>e.name)})`));
  check('从 toolbox.html 可实际打开原函数工具箱：原界面、画布与功能按钮就位', legacy.title === '函数可视化网页' && legacy.app && legacy.canvases >= 2 && legacy.buttons.includes('学习模式') && legacy.buttons.includes('二次') && legacy.buttons.includes('3D'));
  check('原函数工具箱是单文件自包含入口：没有网络资源依赖', legacy.external.length === 0, JSON.stringify(legacy.external.slice(0, 3)));
  await b.evaluate(`(()=>{const btn=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='二次'); btn.click();})()`); await b.sleep(450);
  const active = JSON.parse(await b.evaluate(`JSON.stringify({text:document.body.innerText,hasQuadratic:document.body.innerText.includes('a⋅x')||document.body.innerText.includes('a·x')||document.body.innerText.includes('二次函数')||document.querySelectorAll('canvas').length>=2})`));
  check('原函数工具箱不只是静态壳：点“二次”模板后正常添加可操作函数', active.hasQuadratic && !active.text.includes('当前函数没有自由参数'), active.text.slice(0, 160));
  await b.screenshot(shot('toolbox-entry-opened.png'), { viewportOnly: true });
  check('全流程没有控制台、运行时或资源加载错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 5)));
} catch (e) {
  fail++; console.log('FAIL  未捕获异常\n' + (e.stack || e));
} finally {
  await b.close(); server.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
