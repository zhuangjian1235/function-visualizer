// 第三版·motion-showreel 改造后的随讲动画验收：
// 1) 同一 draw(v) 时间线可在任意毫秒确定性取帧（审片与回归用）；
// 2) 9 个动画分别在真实对白中自动起步，可暂停、继续、拖动重看，并保存 story.demos；
// 3) 系统开启“减少动态效果”时直接落到终点，不把动画当门槛。
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';
import path from 'node:path';

const { server, url } = await startStaticServer();
const b = await launchBrowser();
let pass = 0, fail = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; failures.push(name); console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
const val = async () => Number(await b.evaluate(`document.querySelector('[data-story-slider]')?.value`));
// Headless Chromium can idle its compositor when no CDP call awaits a frame.
// Pump real animation frames so this suite measures the page's RAF timeline rather than timer throttling.
const pump = async (n = 2) => b.evaluate(`new Promise(resolve=>{let n=${n};const step=()=>{if(--n<=0)resolve(true);else requestAnimationFrame(step);};requestAnimationFrame(step);})`);
const waitForValueChange = async (start, ms = 1800) => b.evaluate(`new Promise(resolve=>{const s=document.querySelector('[data-story-slider]');const start=${JSON.stringify(start)};const limit=performance.now()+${ms};const tick=()=>{const cur=Number(s.value);if(cur!==start||performance.now()>limit)resolve(cur);else requestAnimationFrame(tick);};requestAnimationFrame(tick);})`);
const state = id => b.evaluate(`(()=>{const r=JSON.parse(localStorage.getItem('fm:record:v1'));return JSON.stringify(r.story[r.trackId+':w7']?.demos?.[${JSON.stringify(id)}]||null);})()`);

try {
  await b.viewport(1440, 1000);
  await b.goto(url); await b.evaluate('localStorage.clear()'); await b.goto(url); await b.sleep(220);

  // —— 一、确定性时间线：直接验证 9 个动画的真实运动，而不是只看“有 SVG”。 ——
  const keys = ['w1-square', 'w2-shift', 'w3-secant', 'w4-string', 'w5-square', 'w6-hole', 'w7-garden', 'w7-tea', 'w7-drug'];
  const runtimeKeys = JSON.parse(await b.evaluate('JSON.stringify(FMStoryDemos.keys().sort())'));
  check('随讲动画注册表包含 9 个键（七幕 + 生活/医药两条路径变体）', JSON.stringify(runtimeKeys) === JSON.stringify(keys.slice().sort()), JSON.stringify(runtimeKeys));
  for (const key of keys) {
    const r = JSON.parse(await b.evaluate(`(()=>{const key=${JSON.stringify(key)};const dur=FMStoryDemos.duration(key);const a=FMStoryDemos.frame(key,0);const b=FMStoryDemos.frame(key,dur*0.42);const c=FMStoryDemos.frame(key,dur*0.78);const d=FMStoryDemos.frame(key,dur);const seq=[0,.12,.25,.38,.5,.63,.76,.9,1].map(k=>FMStoryDemos.frame(key,dur*k));const values=new Set(seq.map(x=>x.value.toFixed(4)));const reads=new Set(seq.map(x=>x.readout));return JSON.stringify({dur,valid:a&&a.svg.includes('<svg')&&b.readout.length>5&&c.live.length>8,changed:values.size>=3&&a.svg!==b.svg,distinct:values.size,readouts:reads.size,mono:a.value<=b.value||key==='w7-tea'||key==='w7-garden'||key==='w7-drug',readoutChanged:a.readout!==d.readout,long:dur>=6500});})()`));
    check(`${key} 的 6.5 秒以上时间线可确定取帧、画面与读数随帧变化`, r.valid && r.changed && r.readoutChanged && r.long, JSON.stringify(r));
  }
  const gate = JSON.parse(await b.evaluate(`(()=>{const a=FMStoryDemos.frame('w3-secant',0).svg;const b=FMStoryDemos.frame('w3-secant',0).svg;return JSON.stringify({same:a===b,ghost:a.includes('sv-ghost-curve'),triangle:a.includes('m3-tri')||a.includes('polygon')||a.includes('三角')});})()`));
  check('同一毫秒取帧严格确定（固定种子代替 Math.random）', gate.same);
  const ghost = JSON.parse(await b.evaluate(`JSON.stringify({w2:FMStoryDemos.frame('w2-shift',7200).svg.includes('sv-ghost-curve'),w3:FMStoryDemos.frame('w3-secant',7600).svg.includes('opacity="0.')})`));
  check('保留运动轨迹（平移基准 / 割线扇面）作为可读残影', ghost.w2 && ghost.w3, JSON.stringify(ghost));

  // —— 二、真实对白内集成：逐幕操作 + review/uni 的 W7 变体。 ——
  await b.evaluate(`document.querySelector('[data-select-track="h1"]')?.click()`); await b.sleep(250);
  const targets = [
    { track: 'h1', wid: 'w1', key: 'w1-square', a: '25', max: 5 },
    { track: 'h1', wid: 'w2', key: 'w2-shift', a: '1.50', max: 1.5 },
    { track: 'h1', wid: 'w3', key: 'w3-secant', a: '3.20', max: 1.2 },
    { track: 'h1', wid: 'w4', key: 'w4-string', a: '0.10', max: 0.95 },
    { track: 'h1', wid: 'w5', key: 'w5-square', a: '= 4', max: 2 },
    { track: 'h1', wid: 'w6', key: 'w6-hole', a: '0.10', max: 1.1 },
    { track: 'h1', wid: 'w7', key: 'w7-garden', a: '5.50', max: 5.5 },
    { track: 'review', wid: 'w7', key: 'w7-tea', a: '30.0', max: 30 },
    { track: 'uni', wid: 'w7', key: 'w7-drug', a: '12.00', max: 12 }
  ];
  for (const t of targets) {
    const prep = await b.evaluate(`(()=>{const track=${JSON.stringify(t.track)},wid=${JSON.stringify(t.wid)},key=${JSON.stringify(t.key)};const E=FMStory.EPISODES[wid],beats=FMStoryApp.beatsOf(E,track);const i=beats.findIndex(x=>{const d=FMStoryApp.demoFor(E,x,track);return d&&d.demo===key;});if(i<0)return 'no-demo';FMStoryApp;const r=window.FMStore.get();if(!r)return 'no-record';r.trackId=track;r.story= r.story||{};r.story[track+':'+wid]={flowVersion:4,step:i,done:false,choices:{},demos:{},completedAt:null};r.currentWindowId=wid;window.FMStore.update(()=>{});return 'ok:'+i;})()`);
    if (!prep.startsWith('ok:')) { check(`${t.key} 找到真实对白中的演示位置`, false, prep); continue; }
    await b.evaluate(`location.hash='#/window/${t.wid}'`);
    const loaded = b.cdp.once('Page.loadEventFired');
    await b.cdp.send('Page.reload'); await loaded; await b.sleep(300);
    const predictGate = await b.evaluate(`(()=>{const s=document.querySelector('[data-predict-skip]');if(!s)return false;s.click();return true;})()`);
    if (predictGate) { await pump(2); await b.sleep(30); await pump(2); }
    check(`${t.key} 动画前出现可跳过的先猜再看，跳过后直接播放`, predictGate);
    const mounted = JSON.parse(await b.evaluate(`JSON.stringify({key:document.querySelector('[data-story-demo]')?.getAttribute('data-story-demo'),inBoard:!!document.querySelector('.vn-board.is-demo [data-story-slider]'),text:document.querySelector('[data-story-demo-play]')?.textContent||''})`));
    check(`${t.key} 在第 7 幕式的真实对白中替换了静态旁注`, mounted.key === t.key && mounted.inBoard && mounted.text.includes('停一停'), JSON.stringify(mounted));
    if (mounted.key !== t.key) continue;
    const v0 = await val(); const v1 = await waitForValueChange(v0);
    check(`${t.key} 入拍即自动播放：滑块值 ${v0} → ${v1}`, Number.isFinite(v0) && Number.isFinite(v1) && v1 !== v0, `${v0} → ${v1}`);
    await b.evaluate(`document.querySelector('[data-story-demo-play]').click()`); await b.sleep(80); await pump(2);
    const paused = await b.evaluate(`document.querySelector('[data-story-demo-play]').textContent.includes('接着演')`);
    const v2 = await val(); await b.sleep(220); await pump(2); const v3 = await val();
    check(`${t.key} 暂停后时间线停住、按钮改为“接着演”`, paused && v2 === v3, `${v2} → ${v3}`);
    await b.evaluate(`document.querySelector('[data-story-demo-play]').click()`);
    const v4 = await waitForValueChange(v3);
    check(`${t.key} 再点“接着演”从暂停处继续而非从头`, v4 !== v3 && v4 !== v0, `${v3} → ${v4}`);
    // 拖到终点：应立刻停播、渲染末帧并写入记录完成标记。
    await b.evaluate(`(()=>{const s=document.querySelector('[data-story-slider]');s.value=s.max;s.dispatchEvent(new Event('input',{bubbles:true}));})()`); await b.sleep(70);
    const after = JSON.parse(await b.evaluate(`JSON.stringify({v:Number(document.querySelector('[data-story-slider]').value),text:document.querySelector('[data-demo-readout]').innerText,play:document.querySelector('[data-story-demo-play]').textContent,bar:document.querySelector('[data-demo-progress]').style.transform,stored:JSON.parse(localStorage.getItem('fm:record:v1')).story[${JSON.stringify(t.track+':'+t.wid)}]?.demos?.[${JSON.stringify(t.key.replace('w7-garden','w7-demo-h1').replace('w7-tea','w7-demo-review').replace('w7-drug','w7-demo-uni').replace('w1-square','w1-demo').replace('w2-shift','w2-demo').replace('w3-secant','w3-demo').replace('w4-string','w4-demo').replace('w5-square','w5-demo').replace('w6-hole','w6-demo'))}]||null})`));
    const done = after.stored && after.stored.done === true && Math.abs(after.stored.v - t.max) < 1e-6;
    check(`${t.key} 拖到终点即停播并写入 story.demos（${t.a}）`, Math.abs(after.v - t.max) < 1e-6 && after.text.includes(t.a) && after.play.includes('重播') && /^scaleX\(1(?:\.0+)?\)$/.test(after.bar || '') && done, JSON.stringify({ v: after.v, text: after.text.slice(0, 100), play: after.play, bar: after.bar, stored: after.stored }));
    const ov = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`);
    check(`${t.key} 控制台零异常且无横向溢出`, b.errors.length === 0 && ov <= 1, JSON.stringify({ errors: b.errors.slice(0, 2), ov }));
  }

  // —— 三、Emil Kowalski 动效审查回归：进度走合成层、常驻呼吸停止、位移只在指针设备悬停。 ——
  const polish = JSON.parse(await b.evaluate(`(()=>{const css=e=>getComputedStyle(document.querySelector(e));const inf=document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getTiming().iterations===Infinity).length;const bar=css('.vn-progress span'),dot=css('.vn-dot'),next=css('.vn-next');return JSON.stringify({inf,barProp:bar.transitionProperty,barDur:bar.transitionDuration,dotProp:dot.transitionProperty,nextProp:next.transitionProperty,nextDur:next.transitionDuration});})()`));
  check('进度条不再对 width 做过渡，进度与圆点改用合成/瞬时反馈', polish.barDur.split(',')[0] === '0s' && !polish.dotProp.includes('width') && polish.nextProp.includes('transform') && polish.inf === 0, JSON.stringify(polish));

  // —— 三、减少动态效果偏好：自动挂载直接落到完整末帧，不进行长时间运动。 ——
  const rm = JSON.parse(await b.evaluate(`(()=>{const host=document.createElement('div');host.id='fm-motion-test';document.body.appendChild(host);document.body.classList.add('reduce-motion');let saved=null;FMStoryDemos.mount(host,'w1-square',{autoplay:true,onState(v,d){saved={v,d};}});return new Promise(res=>setTimeout(()=>{res(JSON.stringify({text:host.querySelector('[data-story-demo-play]').textContent,v:Number(host.querySelector('[data-story-slider]').value),readout:host.querySelector('[data-demo-readout]').innerText,saved}));},180));})()`));
  check('减少动态效果开启时，直接跳到动画末帧（x=5，y=25），不会长时间连续运动', rm.text.includes('重播') && rm.v === 5 && rm.readout.includes('25') && rm.saved && rm.saved.v === 5, JSON.stringify(rm));
  await b.evaluate(`document.getElementById('fm-motion-test')?.remove();document.body.classList.remove('reduce-motion')`);

  check('动画验收全程零控制台 / 运行时错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 4)));
} catch (e) { fail++; failures.push('未捕获异常'); console.log('FAIL  未捕获异常 — ' + (e.stack || e)); }
finally { await b.close(); server.close(); }
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('FAILURES: ' + failures.join(' | ')); process.exitCode = 1; }
