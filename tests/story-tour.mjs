// v3.0.0 视觉小说舞台视觉巡检：真实渲染截图、桌面/手机无横向溢出、随讲动画随对白自动播放。
import fs from 'node:fs';
import path from 'node:path';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const { server, url } = await startStaticServer();
const b = await launchBrowser();
b.cdp.on('Page.javascriptDialogOpening', () => { b.cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
const shots = path.join(ROOT, 'screenshots');
let pass = 0, fail = 0;
function check(name, ok, detail = '') { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`); }
const snap = async file => { await b.sleep(160); await b.screenshot(path.join(shots, file), { viewportOnly: true }); };
const stepInfo = () => b.evaluate(`(()=>{const r=JSON.parse(localStorage.getItem('fm:record:v1')||'null');const t=r?.trackId||'h1';const wid=location.hash.split('/').pop();const s=r?.story?.[t+':'+wid]||{step:0};const beats=FMStoryApp.beatsOf(FMStory.EPISODES[wid],t);const beat=s.step<beats.length?beats[s.step]:null;const d=beat?FMStoryApp.demoFor(FMStory.EPISODES[wid],beat,t):null;return JSON.stringify({type:beat?beat.type:'finale',done:!!s.done,step:s.step||0,demoKey:d?d.demo:null});})()`).then(JSON.parse);
async function next() { await b.evaluate(`document.querySelector('[data-story-next]')?.click()`); await b.sleep(32); }
async function chooseRight() {
  await b.evaluate(`(()=>{const r=JSON.parse(localStorage.getItem('fm:record:v1'));const t=r.trackId;const wid=location.hash.split('/').pop();const beat=FMStoryApp.beatsOf(FMStory.EPISODES[wid],t)[r.story[t+':'+wid].step];if(!beat||beat.type!=='choice')return false;const i=beat.options.findIndex(o=>o.correct);const o=document.querySelector('[data-story-option="'+i+'"]');if(o)o.click();return !!o;})()`);
  await b.sleep(55);
}
async function toBeat(want) {
  for (let i = 0; i < 85; i++) {
    const p = await stepInfo();
    if (want === 'demo' ? !!p.demoKey : p.type === want) return p;
    if (p.type === 'finale') return p;
    if (p.type === 'choice') await chooseRight();
    await next();
  }
  return await stepInfo();
}
// “先猜再看”是可选层：巡检动画前先跳过预测，不改变自动播放的验收。
async function skipPredict() {
  const had = await b.evaluate(`(()=>{const s=document.querySelector('[data-predict-skip]');if(!s)return false;s.click();return true;})()`);
  if (had) await b.sleep(60);
  return had;
}

try {
  await b.viewport(1440, 1000);
  await b.goto(url);
  await b.evaluate('localStorage.clear()');
  await b.goto(url);
  await b.sleep(260);
  await snap('story-home.png');
  const home = JSON.parse(await b.evaluate(`JSON.stringify({h1:document.querySelector('h1')?.innerText,overflow:document.documentElement.scrollWidth-window.innerWidth,txt:document.body.innerText})`));
  check('桌面封面主标题与“入戏”剧场版文案已渲染', home.h1.replace(/\s+/g, '').includes('函数登场') && home.txt.includes('本季戏单') && home.txt.includes('先入景，再动手，最后自己说一遍'));
  check('桌面封面无横向溢出', home.overflow <= 1, String(home.overflow));
  check('封面不再出现旧验证口号', !home.txt.includes('亲手验证') && !home.txt.includes('选路径 · 看实验'));

  await b.evaluate(`document.querySelector('[data-select-track="h1"]').click()`); await b.sleep(360);
  await snap('story-w1.png');
  check('第 1 幕进入即展示原创布景、画境旁注与对白', await b.evaluate(`!!document.querySelector('.vn-backdrop') && !!document.querySelector('.vn-static-art svg') && !!document.querySelector('.vn-prose')`));
  check('第 1 幕标题与随讲进度已渲染', (await b.evaluate(`document.querySelector('.vn-scene-title h1')?.innerText||''`)).includes('泥板上的第一问') && (await stepInfo()).step === 0);
  check('逐拍区域有 aria-live 播报文本', await b.evaluate(`document.querySelector('[data-story-live]')?.getAttribute('aria-live') === 'polite' && document.querySelector('[data-story-live]')?.textContent.length > 8`));

  await next(); await b.sleep(140);
  check('第 2 拍切到人物对白并显示原创立绘', await b.evaluate(`!!document.querySelector('.vn-portrait.is-main img') && document.querySelector('.vn-portrait.is-main img').naturalWidth > 0 && document.querySelector('.vn-speaker-name')?.innerText.includes('尼丁图')`));

  await toBeat('choice'); await snap('story-choice-w1.png');
  check('情境抉择出现于第 1 幕并给出选项按钮', (await stepInfo()).type === 'choice' && await b.evaluate(`document.querySelectorAll('[data-story-option]').length >= 3`));
  await chooseRight(); await snap('story-choice-w1-reply.png');

  await b.evaluate(`document.querySelector('[data-workshop] > summary').click()`); await b.sleep(420);
  await b.evaluate(`window.scrollTo({top:document.querySelector('[data-workshop] .workshop-block').getBoundingClientRect().top+window.scrollY-100,behavior:'instant'})`); await b.sleep(180);
  await b.screenshot(path.join(shots, 'story-workshop.png'), { viewportOnly: true });
  await b.evaluate(`window.scrollTo(0,0)`); await b.sleep(140);
  check('选做工坊展开后原实验台正常呈现', await b.evaluate(`!!document.querySelector('#lab-mount .lab-top') && !document.querySelector('.lab-error')`));
  await b.evaluate(`document.querySelector('[data-workshop] > summary').click()`); await b.sleep(180);

  const pDemo = await toBeat('demo'); const firstPredict = await skipPredict(); await b.sleep(620);
  check('第 1 幕先猜再看可跳过，随讲动画随对白出现并自动播放', !!pDemo.demoKey && firstPredict && await b.evaluate(`!!document.querySelector('.vn-board.is-demo [data-story-slider]') && document.querySelector('[data-story-demo-play]')?.textContent.includes('停一停')`), JSON.stringify(pDemo));
  await snap('story-demo-w1.png');
  check('自动播放已推动滑块并写入 story.demos', await b.evaluate(`(()=>{const r=JSON.parse(localStorage.getItem('fm:record:v1'));const s=r.story['h1:w1'];return Number(document.querySelector('[data-story-slider]').value)>1 && Object.keys(s.demos||{}).some(k=>s.demos[k].done);})()`));
  await toBeat('finale'); await snap('story-finale-w1.png');
  check('第 1 幕落幕动作按钮出现', await b.evaluate(`!!document.querySelector('.vn-finale-actions a.btn-primary')`));
  check('第 1 幕完成进度为 1/7', (await b.evaluate(`document.querySelector('[data-core-progress]')?.textContent`)) === '1/7');

  for (const wid of ['w2', 'w3', 'w4', 'w5', 'w6', 'w7']) {
    await b.evaluate(`location.hash='#/window/${wid}'`); await b.sleep(300);
    const p0 = await stepInfo(); await snap(`story-${wid}.png`);
    check(`${wid.toUpperCase()} 开幕画境与对白正常渲染`, p0.type !== 'finale' && await b.evaluate(`!!document.querySelector('.vn-backdrop') && !!document.querySelector('.vn-static-art svg, .vn-board') && !!document.querySelector('.vn-prose') && !document.querySelector('.story-error')`));
    const overflow = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`);
    if (overflow > 1) check(`${wid.toUpperCase()} 桌面无横向溢出`, false, String(overflow));
    const pd = await toBeat('demo'); const hadPredict = await skipPredict(); await b.sleep(620);
    check(`${wid.toUpperCase()} 先猜再看可跳过后，对白内出现自动播放的随讲动画`, !!pd.demoKey && hadPredict && await b.evaluate(`!!document.querySelector('.vn-board.is-demo [data-story-demo-play]') && !document.querySelector('.lab-error')`), JSON.stringify(pd));
    await snap(`story-demo-${wid}.png`);
    await toBeat('finale'); await snap(`story-finale-${wid}.png`);
  }
  check('七幕全部走到落幕后进度为 7/7', (await b.evaluate(`document.querySelector('[data-core-progress]')?.textContent`)) === '7/7');

  await b.evaluate(`location.hash='#/report'`); await b.sleep(300);
  await snap('story-report.png');
  const rtxt = await b.evaluate(`document.body.innerText`);
  check('证据册可显示七幕进度', /七幕情景进度[\s\S]*7\s*\/\s*7/.test(rtxt));
  await b.evaluate(`location.hash='#/guide'`); await b.sleep(280); await snap('story-guide.png');
  const gtxt = await b.evaluate(`document.body.innerText`);
  check('教师指南已更新为随讲动画、讲解卡与随堂小检学习链', gtxt.includes('随讲动画与讲解卡') && gtxt.includes('随堂小检') && gtxt.includes('选做工坊') && !gtxt.includes('亲手验证'));

  // 手机 390px：封面、第 1 幕、抉择、随讲动画、工坊及主要页面，逐页检查横向溢出。
  await b.viewport(390, 868);
  await b.evaluate('localStorage.clear()'); await b.goto(url); await b.sleep(520); await snap('story-mobile-home.png');
  let mo = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`);
  check('手机封面无横向溢出', mo <= 1, String(mo));
  await b.evaluate(`document.querySelector('[data-select-track="review"]').click()`); await b.sleep(360);
  await next(); await b.sleep(220); await snap('story-mobile-w1.png');
  mo = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`); check('手机第 1 幕人物对白无横向溢出', mo <= 1, String(mo));
  for (const wid of ['w1','w2','w3','w4','w5','w6','w7']) {
    if (wid !== 'w1') { await b.evaluate(`location.hash='#/window/${wid}'`); await b.sleep(250); }
    mo = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`);
    check(`手机 ${wid.toUpperCase()} 开幕无横向溢出`, mo <= 1, String(mo));
  }
  await b.evaluate(`location.hash='#/window/w1'`); await b.sleep(250);
  const mw = await b.evaluate(`JSON.parse(localStorage.getItem('fm:record:v1')).trackId`);
  await toBeat('choice'); await snap('story-mobile-choice.png');
  mo = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`); check('手机抉择拍无横向溢出', mo <= 1 && mw === 'review', String(mo));
  await chooseRight(); await toBeat('demo');
  mo = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`); check('手机先猜再看卡无横向溢出', mo <= 1, String(mo));
  await skipPredict(); await b.sleep(500); await snap('story-mobile-demo.png');
  mo = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`); check('手机随讲动画无横向溢出', mo <= 1, String(mo));
  for (const h of ['#/report', '#/guide', '#/map', '#/assess/pre']) {
    await b.evaluate(`location.hash='${h}'`); await b.sleep(260);
    mo = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`);
    check(`手机 ${h} 无横向溢出`, mo <= 1, String(mo));
  }
  check('视觉巡检全程无控制台/运行时/资源加载错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 4)));
} catch (e) { fail++; console.log('FAIL  巡检未捕获异常 — ' + (e.stack || e)); }
finally { await b.close(); server.close(); }
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
