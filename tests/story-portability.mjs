// v3.5.1 便携性：本地资源、入戏首页场景、真实 Tab 跳转、file:// 双击直开（无需服务器）。
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const { server, url } = await startStaticServer();
const b = await launchBrowser();
let pass = 0, fail = 0;
function check(name, ok, detail = '') { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); }

try {
  await b.viewport(1440, 1000);
  await b.goto(url); await b.sleep(260);
  const resources = JSON.parse(await b.evaluate(`JSON.stringify(performance.getEntriesByType('resource').map(e=>e.name))`));
  check('页面资源全部来自本地站点', resources.length >= 15 && resources.every(u => u.startsWith(url)), resources.length + ' 个资源');
  check('封面没有外部超链接', await b.evaluate(`[...document.querySelectorAll('a[href]')].every(a=>{try{return new URL(a.href).origin===location.origin}catch(e){return true}})`));
  check('核心图片由本地 SVG 场景绘制', await b.evaluate(`!!document.querySelector('.ot-scene') && getComputedStyle(document.querySelector('.ot-scene')).backgroundImage.includes('art/backgrounds/w3.svg') && ![...document.images].some(i=>i.src.startsWith('http'))`));

  // 真实 Tab 键进入唯一跳转链接，焦点环可见；Enter 后跳到主内容。
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
  await b.sleep(300);
  const skip = JSON.parse(await b.evaluate(`JSON.stringify((()=>{const e=document.querySelector('.skip-link');const r=e.getBoundingClientRect();const s=getComputedStyle(e);return {count:document.querySelectorAll('.skip-link').length,top:Math.round(r.top),active:document.activeElement===e,outline:s.outlineStyle}})())`));
  check('跳转链接唯一、可真实 Tab 聚焦并显示焦点', skip.count === 1 && skip.active && skip.top >= 0 && skip.outline !== 'none', JSON.stringify(skip));

  // file:// 直开：不经过静态服务器。
  const fileUrl = pathToFileURL(path.join(ROOT, 'index.html')).href;
  await b.goto(fileUrl); await b.sleep(450);
  const direct = JSON.parse(await b.evaluate(`JSON.stringify({title:document.title,paths:document.querySelectorAll('[data-select-track]').length,hasStory:!!window.FMStoryApp&&!!window.FMStory,h1:document.querySelector('h1')?.innerText||'',storage:window.FMStore.isMemoryOnly()})`));
  check('file:// 双击即可渲染封面与三条路径', direct.title.includes('变化与对应') && direct.paths === 3 && direct.hasStory && direct.h1.includes('函数'), JSON.stringify({ title: direct.title, paths: direct.paths, storage: direct.storage }));
  await b.evaluate(`document.querySelector('[data-select-track="h1"]').click()`); await b.sleep(400);
  const win = JSON.parse(await b.evaluate(`JSON.stringify({hash:location.hash,art:!!document.querySelector('.vn-static-art svg'),prose:!!document.querySelector('.vn-prose'),title:document.querySelector('.vn-scene-title h1')?.innerText||'',backdrop:getComputedStyle(document.querySelector('.vn-backdrop')).backgroundImage})`));
  check('file:// 下选择路径能进入第 1 幕并显示原创布景、画境和对白', win.hash === '#/window/w1' && win.art && win.prose && win.title.includes('泥板上的第一问') && win.backdrop.includes('art/backgrounds/w1.svg'), JSON.stringify(win));
  // 走到第 1 幕的随讲动画，记录真正的流内演示（不再滚动到工坊）。
  for (let i = 0; i < 50; i++) {
    const hasDemo = await b.evaluate(`!!document.querySelector('.vn-board.is-demo [data-story-slider]')`);
    if (hasDemo) break;
    const hasPredict = await b.evaluate(`(()=>{const s=document.querySelector('[data-predict-skip]');if(!s)return false;s.click();return true;})()`);
    if (hasPredict) { await b.sleep(100); continue; }
    const isChoice = await b.evaluate(`!!document.querySelector('[data-story-option]')`);
    if (isChoice) {
      await b.evaluate(`(()=>{const r=JSON.parse(localStorage.getItem('fm:record:v1'));const wid=location.hash.split('/').pop();const t=r.trackId;const beat=FMStoryApp.beatsOf(FMStory.EPISODES[wid],t)[r.story[t+':'+wid].step];document.querySelector('[data-story-option="'+beat.options.findIndex(o=>o.correct)+'"]').click();})()`);
      await b.sleep(70);
    }
    await b.evaluate(`document.querySelector('[data-story-next]')?.click()`); await b.sleep(45);
  }
  await b.sleep(450);
  const demo = JSON.parse(await b.evaluate(`JSON.stringify({slider:!!document.querySelector('[data-story-slider]'),playing:document.querySelector('[data-story-demo-play]')?.textContent.includes('停一停'),imgs:[...document.querySelectorAll('.vn-portrait img')].map(i=>i.naturalWidth)})`));
  check('file:// 下对白内随讲动画自动播放且立绘可加载', demo.slider && demo.playing && demo.imgs.length > 0 && demo.imgs.every(n => n > 0), JSON.stringify(demo));
  await b.screenshot(path.join(ROOT, 'screenshots', 'story-file-direct.png'), { viewportOnly: true });
  await b.evaluate(`document.querySelector('[data-workshop] > summary').click()`); await b.sleep(450);
  const lab = JSON.parse(await b.evaluate(`JSON.stringify({mounted:!!document.querySelector('#lab-mount .lab-top'),err:document.querySelector('.lab-error')?.innerText||'',memory:window.FMStore.isMemoryOnly()})`));
  check('file:// 下展开选做工坊仍可运行原实验台', lab.mounted && !lab.err, JSON.stringify({ mounted: lab.mounted, err: lab.err, storageFallback: lab.memory }));
  check('file:// 直开全程无控制台/运行时/资源错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 4)));
} catch (e) { fail++; console.log('FAIL  未捕获异常 — ' + (e.stack || e)); }
finally { await b.close(); server.close(); }
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
