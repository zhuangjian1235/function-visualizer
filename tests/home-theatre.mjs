// v3.4.0「入戏 · 七幕数学史剧场」首页专项验收：真实点击、返回续读、路线切换、移动端与旧页隔离。
import path from 'node:path';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const { server, url } = await startStaticServer();
const b = await launchBrowser();
b.cdp.on('Page.javascriptDialogOpening', () => { b.cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
const state = () => b.evaluate(`JSON.stringify({ hash: location.hash, bodyClass: document.body.className, home: !!document.querySelector('.home-theatre'), oldHome: !!document.querySelector('.home-hero, .hero-plate'), returning: !!document.querySelector('.ot-returning'), now: document.querySelector('.ot-now-label')?.textContent || '', prog: document.querySelector('.ot-now-prog')?.textContent || '', hiddenProg: document.querySelector('.ot-now-prog')?.hidden === true, primary: document.querySelector('.ot-hero .ot-btn-primary')?.textContent.replace(/\\s+/g, ' ').trim() || '', primaryHref: document.querySelector('.ot-hero .ot-btn-primary')?.getAttribute('href') || '' })`).then(JSON.parse);

try {
  await b.viewport(1440, 900);
  await b.goto(url); await b.evaluate('localStorage.clear()'); await b.goto(url); await b.sleep(900);
  await b.screenshot(path.join(ROOT, 'screenshots', 'home-theatre-desktop.png'), { viewportOnly: true });

  const home = JSON.parse(await b.evaluate(`JSON.stringify({
    h1: document.querySelector('h1')?.innerText.replace(/\\s+/g, '') || '',
    text: document.body.innerText,
    tracks: document.querySelectorAll('.ot-track').length,
    episodes: document.querySelectorAll('.ot-episode').length,
    methods: document.querySelectorAll('.ot-method').length,
    programme: document.querySelectorAll('.ot-programme li').length,
    scene: getComputedStyle(document.querySelector('.ot-scene')).backgroundImage,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    css: [...document.styleSheets].some(s => (s.href || '').includes('home-stage.css')),
    hiddenProg: document.querySelector('.ot-now-prog')?.hidden === true
  })`));
  check('清理记录后，首页是未开场的“入戏”剧场', home.h1 === '函数登场。' && home.tracks === 3 && home.episodes === 7 && home.methods === 3 && home.programme === 7);
  check('剧场主视觉使用本地历史情景 w3 场景且背景为墨绿夜色', /art\/backgrounds\/w3\.svg/.test(home.scene) && home.bodyBg === 'rgb(6, 20, 17)' && home.css);
  check('首页新文案：七幕戏单、路线差异与教学法说明均已渲染', ['本季戏单', '三条路线，同一套七幕', '七个历史问题，把函数一步步问清楚', '先入景，再动手，最后自己说一遍', '情境认知', '行为主义与认知主义'].every(t => home.text.includes(t)) && home.text.includes('单幕对白与动画约 6–10 分钟'));
  check('旧版手稿插画、旧封面标题已退场', !home.oldHome && !home.text.includes('函数，不是一天发明的') && !home.text.includes('亲手验证'));
  check('桌面 1440×900 首页无横向溢出', home.overflow <= 1, String(home.overflow));
  let s = await state();
  check('未开始时不显示续读条，进度徽标隐藏', !s.returning && s.now === '七幕待启' && s.hiddenProg && s.primary === '挑一条路线，开始第一幕 →' && s.primaryHref === '#paths');
  check('首页路由标记为 body.route-home', s.bodyClass.includes('route-home') && s.home);

  await b.evaluate(`document.querySelector('.ot-hero .ot-btn-primary').click()`); await b.sleep(950);
  const scrollY = await b.evaluate('Math.round(window.scrollY)');
  check('首屏主按钮会滚到“入场路线”', scrollY > 200, String(scrollY));
  await b.evaluate(`window.scrollTo(0, 0)`); await b.sleep(120);
  await b.evaluate(`document.querySelector('[data-select-track="h1"]').click()`); await b.sleep(380);
  s = await state();
  check('点击高一新学卡片后进入第 1 幕（视觉小说流程不变）', s.hash === '#/window/w1' && await b.evaluate(`document.querySelector('.vn-scene-title h1')?.innerText.includes('泥板上的第一问')`) && await b.evaluate(`JSON.parse(localStorage.getItem('fm:record:v1')).trackId === 'h1'`));

  await b.evaluate(`location.hash='#/'`); await b.sleep(360);
  s = await state();
  const ret = await b.evaluate(`JSON.stringify({ text: document.querySelector('.ot-returning')?.innerText || '', currentCard: document.querySelector('.ot-track.is-current')?.dataset.track || '', currentMark: document.querySelector('.ot-track.is-current .ot-track-current')?.textContent || '', currentAction: document.querySelector('.ot-track.is-current .ot-track-btn')?.textContent.replace(/\\s+/g, ' ').trim() || '' })`).then(JSON.parse);
  check('返回首页出现续读条，继续读按钮指向当前幕', s.returning && ret.text.includes('上次读到') && ret.text.includes('高一新学') && ret.text.includes('第 01 幕') && s.now === '高一新学' && s.prog === '0/7' && s.primary.includes('继续读第 01 幕') && s.primaryHref === '#/window/w1');
  check('当前路线卡片有明确状态与继续入口', ret.currentCard === 'h1' && ret.currentMark === '当前路线' && ret.currentAction.includes('继续这条路线'));

  await b.evaluate(`document.querySelector('[data-track="review"] [data-select-track]').click()`); await b.sleep(380);
  check('新首页可直接切换到高二高三复习路线', (await state()).hash === '#/window/w1' && await b.evaluate(`JSON.parse(localStorage.getItem('fm:record:v1')).trackId === 'review'`));
  await b.evaluate(`location.hash='#/'`); await b.sleep(350);
  s = await state();
  check('换路线后回到首页，续读条和主按钮跟随新路线', s.returning && s.now === '高二高三复习' && s.primary.includes('继续读第 01 幕') && await b.evaluate(`document.querySelector('.ot-track.is-current')?.dataset.track === 'review'`));

  await b.evaluate(`location.hash='#/map'`); await b.sleep(300);
  const map = await b.evaluate(`JSON.stringify({ body: document.body.classList.contains('route-home'), home: !!document.querySelector('.home-theatre'), map: !!document.querySelector('.concept-map, .map-layout, main') })`).then(JSON.parse);
  check('离开首页后 route-home 与深色首页外壳已卸载，不污染图谱等旧页', !map.body && !map.home && map.map);
  await b.evaluate(`location.hash='#/'`); await b.sleep(320);
  s = await state();
  check('再次回到首页时恢复深色剧场外壳', s.bodyClass.includes('route-home') && s.home && s.returning);

  await b.evaluate('localStorage.clear()'); await b.goto(url); await b.sleep(900);
  await b.viewport(390, 844); await b.goto(url); await b.sleep(900);
  await b.screenshot(path.join(ROOT, 'screenshots', 'home-theatre-mobile.png'), { viewportOnly: true });
  await b.screenshot(path.join(ROOT, 'screenshots', 'home-theatre-mobile-full.png'), { fullPage: true });
  const mobile = JSON.parse(await b.evaluate(`JSON.stringify({ overflow: document.documentElement.scrollWidth - window.innerWidth, h1: document.querySelector('h1')?.innerText.replace(/\\s+/g, ''), heroW: Math.round(document.querySelector('.ot-hero').getBoundingClientRect().width), btnW: Math.round(document.querySelector('.ot-hero .ot-btn-primary').getBoundingClientRect().width), cards: document.querySelectorAll('.ot-track').length, tracksCols: getComputedStyle(document.querySelector('.ot-tracks')).gridTemplateColumns.split(' ').length, h1Size: parseFloat(getComputedStyle(document.querySelector('h1')).fontSize) })`));
  check('手机 390×844 无横向溢出，标题与封面按钮完整呈现', mobile.overflow <= 1 && mobile.h1 === '函数登场。' && mobile.heroW <= 390 && mobile.btnW < mobile.heroW && mobile.h1Size >= 72);
  check('手机端路线卡片改为单列', mobile.cards === 3 && mobile.tracksCols === 1, JSON.stringify(mobile));

  await b.evaluate(`document.querySelector('#paths').scrollIntoView({ block: 'start' })`); await b.sleep(250);
  await b.screenshot(path.join(ROOT, 'screenshots', 'home-theatre-mobile-paths.png'), { viewportOnly: true });
  const anchor = await b.evaluate(`JSON.stringify({ section: Math.round(document.querySelector('#paths').getBoundingClientRect().top), header: Math.round(document.querySelector('.ot-head').getBoundingClientRect().bottom), kicker: Math.round(document.querySelector('#paths .ot-kicker').getBoundingClientRect().top) })`).then(JSON.parse);
  check('手机端点击定位后，小节标题不会被吸顶导航遮住', anchor.kicker >= anchor.header && anchor.section >= anchor.header - 1, JSON.stringify(anchor));
  await b.evaluate(`document.querySelector('#windows').scrollIntoView({ block: 'start' })`); await b.sleep(250);
  await b.screenshot(path.join(ROOT, 'screenshots', 'home-theatre-mobile-windows.png'), { viewportOnly: true });
  const overflowMid = await b.evaluate(`document.documentElement.scrollWidth - window.innerWidth`);
  check('手机端滚动到路线与戏单区后仍无横向溢出', overflowMid <= 1, String(overflowMid));
  check('首页剧场专项流程无控制台/运行时/资源加载错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 4)));
} catch (e) {
  fail++; console.log('FAIL  首页剧场专项未捕获异常 — ' + (e.stack || e));
} finally { await b.close(); server.close(); }
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
