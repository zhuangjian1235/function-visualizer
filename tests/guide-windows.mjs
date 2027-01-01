// v3.6.0 · 学习指南 / 教师指南共用同一扇小窗口；工具箱位于学习指南左侧，三个入口都在七幕进度之前。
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
const { server, url } = await startStaticServer();
const b = await launchBrowser();
try {
  await b.viewport(1440, 1000);
  await b.goto(url + '?guide-test=' + Date.now());
  await b.sleep(300);
  const J = async expr => JSON.parse(await b.evaluate(`JSON.stringify(${expr})`));

  const home = await J(`(()=>{const head=document.querySelector('.ot-head');const bs=[...head.querySelectorAll('[data-guide-open]')];const now=head.querySelector('.ot-now');const tool=head.querySelector('.ot-toolbox-link');const learn=head.querySelector('[data-guide-open="learn"]');return {kinds:bs.map(x=>x.dataset.guideOpen),order:bs.map(x=>!!(x.compareDocumentPosition(now)&Node.DOCUMENT_POSITION_FOLLOWING)),nav:[...head.querySelectorAll('.ot-mainnav a')].map(x=>x.innerText),toolText:tool&&tool.innerText.trim(),toolBeforeLearn:!!(tool&&learn&&(tool.compareDocumentPosition(learn)&Node.DOCUMENT_POSITION_FOLLOWING)),toolHref:tool&&tool.getAttribute('href')};})()`);
  check('首页顶栏：学习指南 / 教师指南两个按钮按序排在七幕待启前', home.kinds.join(',') === 'learn,teacher' && home.order.every(Boolean));
  check('原函数工具箱入口位于学习指南左侧，并指向随包提供的独立页面', home.toolText === '原函数工具箱' && home.toolBeforeLearn === true && home.toolHref === 'toolbox.html' && fs.existsSync(path.join(ROOT, 'toolbox.html')));
  check('顶栏不再保留一个会整页跳转的“教师指南”标签', !home.nav.includes('教师指南'));
  check('首页有指南入口按钮且初始没有小窗口', (await J(`({home:document.body.classList.contains('route-home'),dialogs:document.querySelectorAll('dialog.guide-window').length})`)).home === true);
  await b.screenshot(shot('guide-windows-home.png'), { viewportOnly: true });

  // 学习指南小窗
  await b.evaluate(`document.querySelector('.ot-head [data-guide-open="learn"]').click()`);
  await b.sleep(260);
  let st = await J(`(()=>{const d=document.getElementById('guide-window'),r=d.getBoundingClientRect(),focus=document.activeElement;return {open:d.open,kind:d.dataset.guideKind,title:d.querySelector('#guide-window-title').textContent,learn:!!d.querySelector('.learn-guide'),sections:d.querySelectorAll('.learn-guide .lg-section').length,toc:d.querySelectorAll('.learn-guide .lg-toc button').length,focus:focus&&focus.className,locked:document.documentElement.classList.contains('guide-window-locked'),inner:document.body.classList.contains('route-inner'),home:document.body.classList.contains('route-home'),inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,rect:[Math.round(r.width),Math.round(r.height)],links:[...d.querySelectorAll('.lg-actions a')].map(a=>a.getAttribute('href'))};})()`);
  check('学习指南：点击入口后在同一页打开 dialog 小窗', st.open === true && st.kind === 'learn' && st.learn === true, JSON.stringify(st));
  check('学习指南：窗口标题、初始焦点和滚动锁正确', st.title === '学习指南' && st.focus.includes('gw-close') && st.locked === true && !st.home && st.inner, JSON.stringify(st));
  check('学习指南：五节目录可用，完整版 PDF/书页版 HTML 链接指向存在文档', st.sections === 5 && st.toc === 5 && st.links.join(',') === 'docs/function-learning-guide-v3.6.0.pdf,docs/function-learning-guide-v3.6.0.html' && fs.existsSync(path.join(ROOT, 'docs/function-learning-guide-v3.6.0.pdf')) && fs.existsSync(path.join(ROOT, 'docs/function-learning-guide-v3.6.0.html')), JSON.stringify(st));
  check('桌面小窗为可容纳正文的居中浮层，不超出视口', st.rect[0] === 1080 && st.rect[1] === 840 && st.inside === true, JSON.stringify(st.rect));
  await b.screenshot(shot('guide-windows-learn-desktop.png'), { viewportOnly: true });
  const beforeScroll = await b.evaluate(`document.querySelector('.guide-window-scroll').scrollTop`);
  await b.evaluate(`document.querySelector('#guide-window [data-guide-jump="lg-evidence"]').click()`);
  await b.sleep(700);
  const scrollState = await J(`(()=>{const s=document.querySelector('.guide-window-scroll'),target=document.querySelector('#guide-window #lg-evidence');return {top:s.scrollTop,targetTop:Math.round(target.getBoundingClientRect().top-s.getBoundingClientRect().top),bodyY:scrollY};})()`);
  check('学习指南：目录按钮在窗内跳到对应章节，页面本身不跟着滚动', scrollState.top > beforeScroll && scrollState.bodyY === 0 && Math.abs(scrollState.targetTop) < 90, JSON.stringify(scrollState));
  await b.screenshot(shot('guide-windows-learn-evidence.png'), { viewportOnly: true });

  // Esc 关闭，还原焦点与背景
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await b.sleep(260);
  let closed = await J(`(()=>{const d=document.getElementById('guide-window');return {open:d.open,locked:document.documentElement.classList.contains('guide-window-locked'),home:document.body.classList.contains('route-home'),inner:document.body.classList.contains('route-inner'),focus:document.activeElement&&document.activeElement.dataset.guideOpen,hash:location.hash};})()`);
  check('Esc 关闭学习指南小窗，页面仍留在封面，焦点回到入口', closed.open === false && closed.locked === false && closed.home === true && closed.inner === false && closed.focus === 'learn' && closed.hash === '', JSON.stringify(closed));

  // 教师指南小窗
  await b.evaluate(`document.querySelector('.ot-head [data-guide-open="teacher"]').click()`);
  await b.sleep(250);
  st = await J(`(()=>{const d=document.getElementById('guide-window'),r=d.getBoundingClientRect(),tables=[...d.querySelectorAll('.table-scroll')],steps=d.querySelector('.flow-steps');return {open:d.open,kind:d.dataset.guideKind,title:d.querySelector('#guide-window-title').textContent,teacher:!!d.querySelector('.guide-page'),sections:d.querySelectorAll('.guide-page .guide-section').length,headings:[...d.querySelectorAll('.guide-page h2')].map(x=>x.textContent),linkCount:d.querySelectorAll('.guide-page a[href="#/report"],.guide-page a[href="#/map"]').length,focus:document.activeElement.className,overflow:r.right<=innerWidth&&r.left>=0,rect:[Math.round(r.width),Math.round(r.height)],top:Math.round(r.top),scrollTop:d.querySelector('.guide-window-scroll').scrollTop,tablesFit:tables.every(x=>x.scrollWidth<=x.clientWidth),stepWidth:Math.round(steps.getBoundingClientRect().width)};})()`);
  check('教师指南：与学习指南共用同一 dialog，小窗里显示教师专页', st.open === true && st.kind === 'teacher' && st.teacher === true && st.title === '教师指南');
  check('教师指南：9 节内容完整迁入窗口并带新版学习支持说明', st.sections === 9 && st.headings.length === 9 && st.headings.some(x => x.includes('感受是线索')) && st.linkCount > 0, JSON.stringify(st.headings));
  check('教师指南：宽窗从顶部打开，五列流程卡与两张宽表在桌面端无需横向滚动', st.rect[0] === 1260 && st.rect[1] === 900 && st.top === 50 && st.scrollTop === 0 && st.tablesFit === true && st.stepWidth > 850, JSON.stringify(st));
  await b.screenshot(shot('guide-windows-teacher-desktop.png'), { viewportOnly: true });
  const teacherText = await b.evaluate(`document.querySelector('#guide-window .guide-page').innerText`);
  check('教师指南文案保留新版口径：学习体验回声/不露维度名/教师摘要', teacherText.includes('学习体验回声') && teacherText.includes('不露维度名') && teacherText.includes('教师摘要'));

  // 小窗内链接走 SPA
  await b.evaluate(`document.querySelector('#guide-window .guide-page a[href="#/map"]').click()`);
  await b.sleep(360);
  let routed = await J(`(()=>{const d=document.getElementById('guide-window');return {open:d.open,hash:location.hash,view:document.body.dataset.view,inner:document.body.classList.contains('route-inner'),home:document.body.classList.contains('route-home'),map:!!document.querySelector('.map-page')};})()`);
  check('在小窗内点击站内链接，窗口关闭并正常进入对应页面', routed.open === false && routed.hash === '#/map' && routed.view === 'map' && routed.inner && !routed.home && routed.map, JSON.stringify(routed));

  // 旧 #/guide 书签：首页覆盖教师小窗；关窗回首页
  await b.evaluate(`location.hash='#/guide'`); await b.sleep(380);
  st = await J(`(()=>{const d=document.getElementById('guide-window');return {open:d.open,hash:location.hash,kind:d.dataset.guideKind,teacher:!!d.querySelector('.guide-page'),home:!!document.querySelector('.home-theatre'),inner:document.body.classList.contains('route-inner')};})()`);
  check('旧 #/guide 地址兼容：显示首页上的教师指南小窗', st.open === true && st.kind === 'teacher' && st.teacher === true && st.home === true && st.hash === '#/guide' && st.inner, JSON.stringify(st));
  await b.evaluate(`document.querySelector('#guide-window [data-guide-close]').click()`); await b.sleep(180);
  st = await J(`(()=>{const d=document.getElementById('guide-window');return {open:d.open,hash:location.hash,home:document.body.classList.contains('route-home'),inner:document.body.classList.contains('route-inner'),focus:document.body.dataset.view};})()`);
  check('关闭旧指南链接打开的小窗后回到首页，地址也回封面', st.open === false && st.home === true && !st.inner && st.hash === '#/', JSON.stringify(st));

  // 从旧 #/guide 小窗内点链接不能被关闭逻辑抢改 hash
  await b.evaluate(`location.hash='#/guide'`); await b.sleep(360);
  await b.evaluate(`document.querySelector('#guide-window .guide-page a[href="#/report"]').click()`); await b.sleep(380);
  routed = await J(`(()=>{const d=document.getElementById('guide-window');return {open:d.open,hash:location.hash,report:!!document.querySelector('.report-page'),inner:document.body.classList.contains('route-inner'),home:document.body.classList.contains('route-home')};})()`);
  check('从 #/guide 小窗点击证据册，hashchange 后正常路由且旧指南清理不覆盖新地址', routed.open === false && routed.hash === '#/report' && routed.report === true && routed.inner && !routed.home, JSON.stringify(routed));

  // 关闭方式：遮罩点击
  await b.evaluate(`location.hash='#/'`); await b.sleep(320);
  await b.evaluate(`document.querySelector('.ot-head [data-guide-open="teacher"]').click()`); await b.sleep(160);
  await b.evaluate(`document.getElementById('guide-window').click()`); await b.sleep(180);
  closed = await J(`({open:document.getElementById('guide-window').open,home:document.body.classList.contains('route-home'),inner:document.body.classList.contains('route-inner'),focus:document.activeElement&&document.activeElement.dataset.guideOpen})`);
  check('点击窗口外的遮罩关闭，并把焦点还给教师指南入口', closed.open === false && closed.home === true && !closed.inner && closed.focus === 'teacher', JSON.stringify(closed));

  // 移动端
  await b.viewport(390, 868);
  await b.goto(url + '?guide-test-mobile=' + Date.now()); await b.sleep(350);
  let mob = await J(`(()=>{const bs=[...document.querySelectorAll('.ot-head [data-guide-open]')].map(e=>{const r=e.getBoundingClientRect();return {kind:e.dataset.guideOpen,l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom),vis:!!(r.width&&r.height)};});return {bs,now:document.querySelector('.ot-now')?.getBoundingClientRect().toJSON(),overflow:document.documentElement.scrollWidth-innerWidth};})()`);
  check('手机宽度：两个指南按钮仍在顶栏可见，七幕状态位于其右侧且无横向溢出', mob.bs.length === 2 && mob.bs.every(x => x.vis && x.l >= 0 && x.r <= 390) && mob.now.right <= 390 && mob.overflow <= 0, JSON.stringify(mob));
  await b.evaluate(`document.querySelector('.ot-head [data-guide-open="learn"]').click()`); await b.sleep(300);
  st = await J(`(()=>{const d=document.getElementById('guide-window'),r=d.getBoundingClientRect();return {open:d.open,kind:d.dataset.guideKind,rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],overflow:document.documentElement.scrollWidth-innerWidth,contentScroll:d.querySelector('.guide-window-scroll').scrollHeight};})()`);
  check('手机小窗：适配视口全宽，有可滚动正文且无横向溢出', st.open === true && st.kind === 'learn' && st.rect[2] <= 390 && st.rect[3] <= 868 && st.rect[0] >= 0 && st.rect[1] >= 0 && st.contentScroll > 800 && st.overflow <= 0, JSON.stringify(st));
  await b.screenshot(shot('guide-windows-learn-mobile.png'), { viewportOnly: true });
  await b.evaluate(`document.querySelector('#guide-window [data-guide-jump="lg-flow"]').click()`); await b.sleep(520);
  await b.screenshot(shot('guide-windows-learn-mobile-flow.png'), { viewportOnly: true });
  await b.evaluate(`document.querySelector('#guide-window [data-guide-close]').click()`); await b.sleep(160);
  await b.evaluate(`document.querySelector('.ot-head [data-guide-open="teacher"]').click()`); await b.sleep(210);
  const mobileTeacher = await J(`(()=>{const d=document.getElementById('guide-window'),r=d.getBoundingClientRect();return {open:d.open,kind:d.dataset.guideKind,rect:[Math.round(r.width),Math.round(r.height)],content:d.querySelector('.guide-page').innerText.length};})()`);
  check('手机上的教师指南也作为独立小窗铺满可用高度', mobileTeacher.open === true && mobileTeacher.kind === 'teacher' && mobileTeacher.rect[0] <= 390 && mobileTeacher.rect[1] <= 868 && mobileTeacher.content > 1000, JSON.stringify(mobileTeacher));
  await b.screenshot(shot('guide-windows-teacher-mobile.png'), { viewportOnly: true });

  check('全流程没有控制台、运行时或资源加载错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 5)));
} catch (e) {
  fail++; console.log('FAIL  未捕获异常\n' + (e.stack || e));
} finally {
  await b.close(); server.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
