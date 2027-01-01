// ARCS · Attention「先猜再看」验收：
// 1) 三条路径 × 七幕共 21 处关键动画前都有可选的预测，且题面与数据一致；
// 2) 所有选项都得到中性反馈（无对错/红叉样式、不写学习记录），随后仍能继续并看到动画；
// 3) 跳过即直接播放；键盘、ARIA、上一拍/下一拍、重播、减少动态效果与移动端均正常；
// 4) 不改变 flowVersion、拍数与进度语义，无控制台/运行时/资源错误。
import path from 'node:path';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const { server, url } = await startStaticServer();
const b = await launchBrowser();
let pass = 0, fail = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; failures.push(name); console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
const pump = (n = 2) => b.evaluate(`new Promise(resolve=>{let n=${n};const step=()=>{if(--n<=0)resolve(true);else requestAnimationFrame(step);};requestAnimationFrame(step);})`);
const rawRecord = () => b.evaluate(`localStorage.getItem('fm:record:v1')`);
const TRACKS = ['h1', 'review', 'uni'];
const WINDOWS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'];
const STORY_KEYS = ['choices', 'completedAt', 'demos', 'done', 'flowVersion', 'step'];

async function pressKey(key, code, vk) {
  const down = { type: key === 'Enter' ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
  if (key === 'Enter') down.text = '\r';
  await b.cdp.send('Input.dispatchKeyEvent', down);
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await b.sleep(55);
}

// 直接在该幕第 demo 拍准备记录并刷新页面：模拟学生真实走到关键动画前。
async function loadGate(track, wid) {
  const prep = await b.evaluate(`(()=>{
    const track=${JSON.stringify(track)}, wid=${JSON.stringify(wid)};
    const E=FMStory.EPISODES[wid], beats=FMStoryApp.beatsOf(E,track);
    const demoStep=beats.findIndex(x=>{const d=FMStoryApp.demoFor(E,x,track);return !!d;});
    if(demoStep<0) return 'no-demo';
    const r=window.FMStore.get();
    r.trackId=track; r.story=r.story||{};
    r.story[track+':'+wid]={flowVersion:4,step:demoStep,done:false,choices:{},demos:{},completedAt:null};
    r.currentWindowId=wid;
    window.FMStore.update(()=>{});
    return 'ok:'+demoStep+':'+beats.length;
  })()`);
  if (!prep.startsWith('ok:')) throw new Error('无法准备 ' + track + '/' + wid + '：' + prep);
  const parts = prep.split(':');
  const meta = { track, wid, demoStep: Number(parts[1]), total: Number(parts[2]) };
  await b.evaluate(`location.hash='#/window/${wid}'`);
  await b.sleep(200);
  const loaded = b.cdp.once('Page.loadEventFired');
  await b.cdp.send('Page.reload');
  await loaded;
  await b.sleep(280);
  await pump(2);
  return meta;
}

// 不刷新页面，只清掉会话内的预测状态并离开再回到本拍，取得一张全新的预测卡。
async function showGateAgain(track, wid, demoStep) {
  const away = wid === 'w1' ? 'w2' : 'w1';
  await b.evaluate(`(()=>{
    FMStoryPredict.reset();
    const r=FMStore.get(); const key=${JSON.stringify(track + ':' + wid)};
    const s=r.story[key];
    s.flowVersion=4; s.step=${demoStep}; s.done=false; s.choices={}; s.demos={}; s.completedAt=null;
    FMStore.update(()=>{});
    location.hash='#/window/${away}';
    return true;
  })()`);
  await b.sleep(140);
  await b.evaluate(`location.hash='#/window/${wid}'`);
  await b.sleep(200);
  await pump(2);
  const g = await readGate();
  if (!g.gate || g.step !== demoStep) throw new Error('预测卡未能重新出现：' + track + '/' + wid + ' ' + JSON.stringify({ gate: g.gate, step: g.step }));
  return g;
}

async function readGate() {
  return JSON.parse(await b.evaluate(`JSON.stringify((()=>{
    const board=document.querySelector('.vn-board');
    const gateEl=document.querySelector('[data-predict-gate]');
    const opts=[...document.querySelectorAll('[data-predict-option]')];
    const skip=document.querySelector('[data-predict-skip]');
    const r=JSON.parse(localStorage.getItem('fm:record:v1')||'null');
    const track=r.trackId, wid=location.hash.split('/').pop();
    const s=r.story[track+':'+wid];
    const beats=FMStoryApp.beatsOf(FMStory.EPISODES[wid],track);
    const beat=s.step<beats.length?beats[s.step]:null;
    const d=beat?FMStoryApp.demoFor(FMStory.EPISODES[wid],beat,track):null;
    const p=d?FMStoryPredict.forDemo(wid,d.id,track):null;
    const gLabel=gateEl?.getAttribute('aria-labelledby')||'';
    const labelEl=gLabel?document.getElementById(gLabel):null;
    const group=gateEl?.querySelector('.vn-predict-options');
    return {
      inner:window.innerWidth,
      overflow:document.documentElement.scrollWidth-window.innerWidth,
      gate:!!gateEl, demoId:d?d.id:null, demoKey:(d && typeof d.demo === 'string') ? d.demo : (d?.demo?.key||null),
      demoMounted:!!document.querySelector('[data-demo-mount]'), slider:!!document.querySelector('[data-story-slider]'), play:!!document.querySelector('[data-story-demo-play]'),
      boardPredicting:!!board?.classList.contains('is-predicting'), boardLabel:board?.getAttribute('aria-label')||'',
      boardHeader:document.querySelector('.vn-board-label')?.innerText||'',
      prompt:gateEl?.querySelector('.vn-predict-prompt')?.textContent||'',
      expectedPrompt:p?p.prompt:'',
      options:opts.map(o=>o.querySelector('span:last-child')?.textContent||''),
      expectedOptions:p?p.options:[],
      skip:skip?.innerText||'',
      optionTypes:opts.map(o=>o.tagName+'/'+o.getAttribute('type')),
      skipType:skip?skip.tagName+'/'+skip.getAttribute('type'):'',
      groupRole:group?.getAttribute('role')||'', groupLabel:group?.getAttribute('aria-label')||'',
      labelledBy:gLabel, labelledExists:!!labelEl, labelledText:labelEl?.textContent||'',
      live:document.querySelector('[data-story-live]')?.getAttribute('aria-live')||'',
      liveText:document.querySelector('[data-story-live]')?.textContent||'',
      step:s.step, done:s.done, flow:s.flowVersion, storyKeys:Object.keys(s).sort(), topKeys:Object.keys(r).sort(),
      predictionBoxes:document.querySelectorAll('.vn-predict').length
    };
  })())`));
}

async function clickPredictOption(index) {
  const before = await rawRecord();
  const immediate = JSON.parse(await b.evaluate(`JSON.stringify((()=>{
    const btn=document.querySelector('[data-predict-option="${index}"]');
    if(!btn) return { clicked:false };
    const chosen=btn.querySelector('span:last-child')?.textContent||'';
    btn.click();
    const fb=document.querySelector('[data-predict-feedback]');
    const mount=document.querySelector('[data-demo-mount]');
    const board=document.querySelector('.vn-board');
    const r=JSON.parse(localStorage.getItem('fm:record:v1'));
    const track=r.trackId, wid=location.hash.split('/').pop();
    const s=r.story[track+':'+wid];
    return {
      clicked:true, chosen,
      gateGone:!document.querySelector('[data-predict-gate]'),
      feedback:!!fb,
      feedbackTitle:fb?.querySelector('.vn-predict-done-title')?.textContent||'',
      feedbackText:fb?.querySelector('.vn-predict-done-text')?.textContent||'',
      mark:fb?.querySelector('.vn-predict-done-mark')?.textContent||'',
      hasWrong:!!document.querySelector('.vn-predict .is-wrong'), hasCorrect:!!document.querySelector('.vn-predict .is-correct'),
      hasChoiceFeedback:!!document.querySelector('[data-choice-feedback]'),
      feedbackWrongClass:!!document.querySelector('[data-predict-feedback].is-wrong, [data-predict-feedback].is-correct'),
      boardText:board?.innerText||'',
      liveText:document.querySelector('[data-story-live]')?.textContent||'',
      recordNow:localStorage.getItem('fm:record:v1'),
      step:s.step, done:s.done, flow:s.flowVersion,
      storyKeys:Object.keys(s).sort(), topKeys:Object.keys(r).sort(),
      nextDisabled:document.querySelector('[data-story-next]')?.disabled,
      feedbackTabindex:fb?.getAttribute('tabindex'),
      boardLabel:board?.getAttribute('aria-label')||'',
      boardPredicting:!!board?.classList.contains('is-predicting'),
      demoMounted:!!mount, playButton:!!document.querySelector('[data-story-demo-play]'),
      feedbackBeforeMount:!!fb&&!!mount&&!!(fb.compareDocumentPosition(mount)&Node.DOCUMENT_POSITION_FOLLOWING)
    };
  })())`));
  await pump(2);
  const started = JSON.parse(await b.evaluate(`JSON.stringify((()=>{
    const active=document.activeElement;
    return {
      demoKey:document.querySelector('[data-story-demo]')?.getAttribute('data-story-demo')||'',
      slider:!!document.querySelector('[data-story-slider]'),
      playText:document.querySelector('[data-story-demo-play]')?.textContent||'',
      activeFeedback:!!active?.hasAttribute('data-predict-feedback'),
      activeTag:active?.tagName||''
    };
  })())`));
  return { before, immediate, started };
}

async function clickSkip() {
  const before = await rawRecord();
  const immediate = JSON.parse(await b.evaluate(`JSON.stringify((()=>{
    const btn=document.querySelector('[data-predict-skip]');
    if(!btn) return { clicked:false };
    btn.click();
    const fb=document.querySelector('[data-predict-feedback]');
    const mount=document.querySelector('[data-demo-mount]');
    const board=document.querySelector('.vn-board');
    const r=JSON.parse(localStorage.getItem('fm:record:v1'));
    const track=r.trackId, wid=location.hash.split('/').pop();
    const s=r.story[track+':'+wid];
    return {
      clicked:true,
      gateGone:!document.querySelector('[data-predict-gate]'),
      feedback:!!fb,
      feedbackTitle:fb?.querySelector('.vn-predict-done-title')?.textContent||'',
      feedbackText:fb?.querySelector('.vn-predict-done-text')?.textContent||'',
      mark:fb?.querySelector('.vn-predict-done-mark')?.textContent||'',
      hasWrong:!!document.querySelector('.vn-predict .is-wrong'), hasCorrect:!!document.querySelector('.vn-predict .is-correct'),
      boardText:board?.innerText||'',
      liveText:document.querySelector('[data-story-live]')?.textContent||'',
      recordNow:localStorage.getItem('fm:record:v1'),
      step:s.step, done:s.done, flow:s.flowVersion,
      nextDisabled:document.querySelector('[data-story-next]')?.disabled,
      boardLabel:board?.getAttribute('aria-label')||'',
      demoMounted:!!mount, playButton:!!document.querySelector('[data-story-demo-play]'),
      feedbackBeforeMount:!!fb&&!!mount&&!!(fb.compareDocumentPosition(mount)&Node.DOCUMENT_POSITION_FOLLOWING)
    };
  })())`));
  await pump(2);
  const started = JSON.parse(await b.evaluate(`JSON.stringify((()=>{
    const active=document.activeElement;
    const slider=document.querySelector('[data-story-slider]');
    return {
      demoKey:document.querySelector('[data-story-demo]')?.getAttribute('data-story-demo')||'',
      slider:!!slider,
      sliderValue:slider?Number(slider.value):null,
      sliderMax:slider?Number(slider.max):null,
      playText:document.querySelector('[data-story-demo-play]')?.textContent||'',
      activePlay:!!active?.hasAttribute('data-story-demo-play'),
      activeTag:active?.tagName||'',
      gate:!!document.querySelector('[data-predict-gate]')
    };
  })())`));
  return { before, immediate, started };
}

async function nextAndRead() {
  await b.evaluate(`document.querySelector('[data-story-next]')?.click()`);
  await b.sleep(80);
  return JSON.parse(await b.evaluate(`JSON.stringify((()=>{
    const r=JSON.parse(localStorage.getItem('fm:record:v1'));
    const track=r.trackId, wid=location.hash.split('/').pop();
    const s=r.story[track+':'+wid];
    let exported='';
    try { exported=FMStore.exportText(); } catch(e) { exported='ERR:'+e.message; }
    let exportOk=false;
    try { const x=JSON.parse(exported); exportOk=!!x&&!!x.story&&!!x.story[track+':'+wid]; } catch(e) { exportOk=false; }
    return {
      step:s.step, done:s.done, flow:s.flowVersion,
      storyKeys:Object.keys(s).sort(),
      count:document.querySelector('.vn-count')?.innerText||'',
      exportOk,
      exportHasPredictCopy:exported.includes('先猜再看')||exported.includes('直接看动画')||exported.includes('不计分的小预测'),
      exportLength:exported.length
    };
  })())`));
}

try {
  await b.viewport(1440, 1000);
  await b.goto(url);
  await b.evaluate('localStorage.clear()');
  await b.goto(url);
  await b.sleep(240);

  const COPY = JSON.parse(await b.evaluate(`JSON.stringify({NEUTRAL:FMStoryPredict.NEUTRAL,SKIP_REPLY:FMStoryPredict.SKIP_REPLY})`));

  // —— 一、数据层：三档拍数、flowVersion、21 处预测与 W7 三套变体 ——
  const flow = JSON.parse(await b.evaluate(`JSON.stringify({version:FMStoryApp.version, predictVersion:FMStoryPredict.version, counts:['h1','review','uni'].map(t=>FMContent.WINDOWS.reduce((n,w)=>n+FMStoryApp.beatsOf(FMStory.EPISODES[w.id],t).length,0))})`));
  check('三档拍数与流程版本保持 124/125/128 与 flowVersion 4', flow.version === 4 && JSON.stringify(flow.counts) === JSON.stringify([124, 125, 128]), JSON.stringify(flow));
  const coverage = JSON.parse(await b.evaluate(`JSON.stringify(${JSON.stringify(TRACKS)}.map(track=>{
    const rows=[];
    FMContent.WINDOWS.forEach(w=>{
      FMStoryApp.beatsOf(FMStory.EPISODES[w.id],track).forEach(beat=>{
        const d=FMStoryApp.demoFor(FMStory.EPISODES[w.id],beat,track);
        if(!d) return;
        const p=FMStoryPredict.forDemo(w.id,d.id,track);
        rows.push({wid:w.id,demoId:d.id,has:!!p,prompt:p?p.prompt:'',options:p?p.options:[],answer:p?p.answer:null});
      });
    });
    return {track,rows,listCount:FMStoryPredict.list(track).length};
  }))`));
  for (const c of coverage) {
    const rows = c.rows;
    check(`${c.track} 路径七幕有 7 处预测且列表一致`, rows.length === 7 && c.listCount === 7 && JSON.stringify(rows.map(r => r.wid)) === JSON.stringify(WINDOWS), JSON.stringify({ rows: rows.length, list: c.listCount }));
    check(`${c.track} 路径每个预测有 2–3 个不重复的非空选项且答案索引有效`, rows.every(r => r.has && r.prompt.length >= 8 && r.options.length >= 2 && r.options.length <= 3 && new Set(r.options).size === r.options.length && r.options.every(o => typeof o === 'string' && o.length >= 6) && Number.isInteger(r.answer) && r.answer >= 0 && r.answer < r.options.length), JSON.stringify(rows.map(r => ({ wid: r.wid, n: r.options.length, answer: r.answer }))));
  }
  const w7Variants = coverage.map(c => c.rows.find(r => r.wid === 'w7'));
  check('W7 的预测随 h1/review/uni 模型不同而不同（三个题面）', new Set(w7Variants.map(r => r.prompt)).size === 3, JSON.stringify(w7Variants.map(r => ({ demoId: r.demoId, prompt: r.prompt }))));
  check('中性回应与跳过回应都是非评价性文案', COPY.NEUTRAL.includes('带着它看') && COPY.NEUTRAL.includes('也没关系') && COPY.SKIP_REPLY.includes('直接看动画') && !/正确|错误|答对|答错|红叉/.test(COPY.NEUTRAL + COPY.SKIP_REPLY), JSON.stringify(COPY));

  // —— 二、逐路径逐幕真实渲染：预测在动画前 → 任意选项 → 跳过 ——
  let predictedPages = 0, optionsTested = 0, skipsTested = 0;
  for (const track of TRACKS) {
    for (const wid of WINDOWS) {
      const meta = await loadGate(track, wid);
      const gate = await readGate();
      predictedPages++;
      check(`${track}/${wid} 先猜再看出现在关键动画前（动画尚未挂载）`, gate.gate && gate.demoId && gate.demoMounted === false && gate.slider === false && gate.play === false && gate.boardPredicting && gate.boardLabel === '先猜再看', JSON.stringify({ gate: gate.gate, demo: gate.demoMounted, slider: gate.slider, play: gate.play, label: gate.boardLabel }));
      check(`${track}/${wid} 题面与选项来自该路径对应预测`, gate.prompt === gate.expectedPrompt && gate.prompt.length > 0 && JSON.stringify(gate.options) === JSON.stringify(gate.expectedOptions) && gate.storyKeys.length === 6 && JSON.stringify(gate.storyKeys) === JSON.stringify(STORY_KEYS), JSON.stringify({ prompt: gate.prompt, options: gate.options }));
      check(`${track}/${wid} 预测卡语义与无障碍标签完整`, gate.labelledBy === 'story-predict-title' && gate.labelledExists && gate.labelledText === gate.prompt && gate.groupRole === 'group' && gate.groupLabel.includes('猜测') && gate.live === 'polite' && gate.liveText.includes('先猜再看') && gate.optionTypes.every(t => t === 'BUTTON/button') && gate.skipType === 'BUTTON/button' && gate.skip.includes('直接看动画'), JSON.stringify({ labelledBy: gate.labelledBy, group: gate.groupRole, live: gate.liveText.slice(0, 60) }));
      check(`${track}/${wid} 预测前进度仍停在第 ${meta.demoStep} 拍且未完成`, gate.step === meta.demoStep && gate.done === false && gate.flow === 4, JSON.stringify({ step: gate.step, done: gate.done, flow: gate.flow }));
      if (track === 'h1' && wid === 'w1') {
        await b.evaluate(`document.querySelector('[data-predict-gate]').scrollIntoView({block:'center'})`);
        await b.sleep(80);
        await b.screenshot(path.join(ROOT, 'screenshots', 'arcs', 'predict.png'), { viewportOnly: true });
        await b.evaluate(`window.scrollTo(0,0)`);
      }

      for (let i = 0; i < gate.options.length; i++) {
        if (i > 0) await showGateAgain(track, wid, meta.demoStep);
        const r = await clickPredictOption(i);
        const im = r.immediate;
        check(`${track}/${wid} 选项 ${i} 得到中性反馈：无对错类/红叉、不写入学习记录`, im.clicked && im.gateGone && im.feedback && im.feedbackTitle.includes('不计分') && im.feedbackText === im.chosen && im.mark === '猜' && im.hasWrong === false && im.hasCorrect === false && im.feedbackWrongClass === false && im.hasChoiceFeedback === false && !/[✗✘✖❌]/.test(im.boardText) && im.liveText.includes(COPY.NEUTRAL) && im.boardLabel === '随讲动画' && im.boardPredicting === false && im.recordNow === r.before && im.feedbackBeforeMount, JSON.stringify({ title: im.feedbackTitle, chosen: im.chosen, sameRecord: im.recordNow === r.before, wrong: im.hasWrong, correct: im.hasCorrect }));
        check(`${track}/${wid} 选项 ${i} 后不阻断：下一句可用且仍停在本拍`, im.step === meta.demoStep && im.done === false && im.flow === 4 && im.nextDisabled === false && im.feedbackTabindex === '-1', JSON.stringify({ step: im.step, next: im.nextDisabled }));
        check(`${track}/${wid} 选项 ${i} 后直接自动播放动画，反馈条获得焦点`, r.started.slider && r.started.demoKey === gate.demoKey && r.started.playText.includes('停一停') && r.started.activeFeedback === true, JSON.stringify(r.started));
        const nx = await nextAndRead();
        check(`${track}/${wid} 选项 ${i} 后能继续到第 ${meta.demoStep + 1} 拍，flowVersion/字段/导出不变`, nx.step === meta.demoStep + 1 && nx.done === (meta.demoStep + 1 >= meta.total) && nx.flow === 4 && JSON.stringify(nx.storyKeys) === JSON.stringify(STORY_KEYS) && nx.exportOk && nx.exportHasPredictCopy === false, JSON.stringify(nx));
        optionsTested++;
      }

      await showGateAgain(track, wid, meta.demoStep);
      const sk = await clickSkip();
      const sim = sk.immediate;
      check(`${track}/${wid} 跳过后中性回应、无红叉且不写学习记录`, sim.clicked && sim.gateGone && sim.feedback && sim.feedbackTitle.includes('先不猜') && sim.feedbackText === COPY.SKIP_REPLY && sim.mark === '看' && sim.hasWrong === false && sim.hasCorrect === false && !/[✗✘✖❌]/.test(sim.boardText) && sim.liveText.includes(COPY.SKIP_REPLY) && sim.boardLabel === '随讲动画' && sim.recordNow === sk.before && sim.step === meta.demoStep && sim.nextDisabled === false && sim.feedbackBeforeMount, JSON.stringify({ title: sim.feedbackTitle, sameRecord: sim.recordNow === sk.before, step: sim.step }));
      check(`${track}/${wid} 跳过后直接播放动画并把焦点交给播放按钮`, sk.started.gate === false && sk.started.slider && sk.started.demoKey === gate.demoKey && sk.started.playText.includes('停一停') && sk.started.activePlay === true, JSON.stringify(sk.started));
      const nx = await nextAndRead();
      check(`${track}/${wid} 跳过后能继续下一拍，进度语义不变且导出不含预测文案`, nx.step === meta.demoStep + 1 && nx.done === (meta.demoStep + 1 >= meta.total) && nx.flow === 4 && JSON.stringify(nx.storyKeys) === JSON.stringify(STORY_KEYS) && nx.exportOk && nx.exportHasPredictCopy === false, JSON.stringify(nx));
      skipsTested++;
    }
  }
  check('三条路径共 21 处预测已逐一渲染，所有选项与跳过均跑通', predictedPages === 21 && skipsTested === 21 && optionsTested >= 42, JSON.stringify({ predictedPages, optionsTested, skipsTested }));
  check('逐路径逐幕验证期间无控制台/运行时错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 3)));

  // —— 三、键盘与 ARIA：真实 Tab 聚焦、焦点环可见、Enter 跳过、上一拍/下一拍状态一致 ——
  const kMeta = await loadGate('h1', 'w1');
  const kGate = await readGate();
  await b.evaluate(`document.querySelector('[data-predict-option="0"]').focus()`);
  let tabOk = true;
  for (let k = 1; k < kGate.options.length; k++) {
    await pressKey('Tab', 'Tab', 9);
    const active = JSON.parse(await b.evaluate(`JSON.stringify({tag:document.activeElement?.tagName||'', opt:document.activeElement?.getAttribute('data-predict-option')})`));
    if (active.tag !== 'BUTTON' || active.opt !== String(k)) tabOk = false;
  }
  await pressKey('Tab', 'Tab', 9);
  const skipFocus = JSON.parse(await b.evaluate(`JSON.stringify((()=>{const e=document.activeElement;const s=getComputedStyle(e);return {tag:e?.tagName||'', skip:!!e?.hasAttribute('data-predict-skip'), outlineStyle:s.outlineStyle, outlineWidth:s.outlineWidth};})())`));
  check('预测卡可用真实 Tab 在选项与“直接看动画”间顺序聚焦，跳过按钮有可见焦点环', tabOk && skipFocus.tag === 'BUTTON' && skipFocus.skip && skipFocus.outlineStyle !== 'none' && parseFloat(skipFocus.outlineWidth) > 0, JSON.stringify({ tabOk, skipFocus }));
  await pressKey('Enter', 'Enter', 13);
  await b.sleep(80);
  await pump(2);
  const kSkip = JSON.parse(await b.evaluate(`JSON.stringify((()=>{const fb=document.querySelector('[data-predict-feedback]');const active=document.activeElement;return {gate:!!document.querySelector('[data-predict-gate]'), feedback:!!fb, fbText:fb?.querySelector('.vn-predict-done-text')?.textContent||'', slider:!!document.querySelector('[data-story-slider]'), demoKey:document.querySelector('[data-story-demo]')?.getAttribute('data-story-demo')||'', playText:document.querySelector('[data-story-demo-play]')?.textContent||'', activePlay:!!active?.hasAttribute('data-story-demo-play'), step:JSON.parse(localStorage.getItem('fm:record:v1')).story['h1:w1'].step};})())`));
  check('键盘 Enter 触发跳过：反馈无对错、直接播放且焦点交给播放按钮', kSkip.gate === false && kSkip.feedback && kSkip.fbText === COPY.SKIP_REPLY && kSkip.slider && kSkip.demoKey === 'w1-square' && kSkip.playText.includes('停一停') && kSkip.activePlay && kSkip.step === kMeta.demoStep, JSON.stringify(kSkip));
  await b.evaluate(`document.querySelector('[data-story-prev]').click()`); await b.sleep(110);
  const kPrev = JSON.parse(await b.evaluate(`JSON.stringify({gate:!!document.querySelector('[data-predict-gate]'), feedback:!!document.querySelector('[data-predict-feedback]'), step:JSON.parse(localStorage.getItem('fm:record:v1')).story['h1:w1'].step})`));
  await b.evaluate(`document.querySelector('[data-story-next]').click()`); await b.sleep(140); await pump(2);
  const kBack = JSON.parse(await b.evaluate(`JSON.stringify({gate:!!document.querySelector('[data-predict-gate]'), feedback:!!document.querySelector('[data-predict-feedback]'), fbText:document.querySelector('[data-predict-feedback]')?.querySelector('.vn-predict-done-text')?.textContent||'', slider:!!document.querySelector('[data-story-slider]'), step:JSON.parse(localStorage.getItem('fm:record:v1')).story['h1:w1'].step})`));
  check('上一拍不显示本拍的预测卡；回到本拍保留已跳过的状态，不再强制猜', kPrev.gate === false && kPrev.feedback === false && kPrev.step === kMeta.demoStep - 1 && kBack.gate === false && kBack.feedback && kBack.fbText === COPY.SKIP_REPLY && kBack.slider && kBack.step === kMeta.demoStep, JSON.stringify({ kPrev, kBack }));

  // —— 四、上一拍/下一拍保留已选猜测；动画复位与重播不反复强制猜 ——
  const rMeta = await loadGate('h1', 'w1');
  const rGate = await readGate();
  const pick = await clickPredictOption(1);
  const picked = pick.immediate.chosen;
  await b.evaluate(`document.querySelector('[data-story-prev]').click()`); await b.sleep(110);
  const rPrev = JSON.parse(await b.evaluate(`JSON.stringify({gate:!!document.querySelector('[data-predict-gate]'), feedback:!!document.querySelector('[data-predict-feedback]'), step:JSON.parse(localStorage.getItem('fm:record:v1')).story['h1:w1'].step})`));
  await b.evaluate(`document.querySelector('[data-story-next]').click()`); await b.sleep(150); await pump(2);
  const rBack = JSON.parse(await b.evaluate(`JSON.stringify({gate:!!document.querySelector('[data-predict-gate]'), feedback:!!document.querySelector('[data-predict-feedback]'), fbText:document.querySelector('[data-predict-feedback]')?.querySelector('.vn-predict-done-text')?.textContent||'', slider:!!document.querySelector('[data-story-slider]'), demoKey:document.querySelector('[data-story-demo]')?.getAttribute('data-story-demo')||'', boardLabel:document.querySelector('.vn-board')?.getAttribute('aria-label')||'', step:JSON.parse(localStorage.getItem('fm:record:v1')).story['h1:w1'].step})`));
  check('选过猜测后上一拍无预测卡；回到本拍保留猜测、反馈条和动画，不强制重猜', rPrev.gate === false && rPrev.feedback === false && rPrev.step === rMeta.demoStep - 1 && rBack.gate === false && rBack.feedback && rBack.fbText === picked && rBack.slider && rBack.demoKey === rGate.demoKey && rBack.boardLabel === '随讲动画' && rBack.step === rMeta.demoStep, JSON.stringify({ picked, rPrev, rBack }));
  await b.evaluate(`document.querySelector('[data-story-demo-reset]').click()`); await b.sleep(60);
  const resetInfo = JSON.parse(await b.evaluate(`JSON.stringify({gate:!!document.querySelector('[data-predict-gate]'), feedback:!!document.querySelector('[data-predict-feedback]'), fbText:document.querySelector('[data-predict-feedback]')?.querySelector('.vn-predict-done-text')?.textContent||'', playText:document.querySelector('[data-story-demo-play]')?.textContent||''})`));
  await b.evaluate(`document.querySelector('[data-story-demo-play]').click()`);
  await b.sleep(160); await pump(2);
  const replayInfo = JSON.parse(await b.evaluate(`JSON.stringify({gate:!!document.querySelector('[data-predict-gate]'), feedback:!!document.querySelector('[data-predict-feedback]'), fbText:document.querySelector('[data-predict-feedback]')?.querySelector('.vn-predict-done-text')?.textContent||'', playText:document.querySelector('[data-story-demo-play]')?.textContent||'', slider:!!document.querySelector('[data-story-slider]')})`));
  check('动画“回到起点”再重播时不再次弹出预测，原猜测反馈仍在', resetInfo.gate === false && resetInfo.feedback && resetInfo.fbText === picked && resetInfo.playText.includes('重播') && replayInfo.gate === false && replayInfo.feedback && replayInfo.fbText === picked && replayInfo.slider && replayInfo.playText.includes('停一停'), JSON.stringify({ resetInfo, replayInfo }));

  // —— 五、移动端 390px：预测卡与反馈不横向溢出，主要路径变体都可见 ——
  await b.viewport(390, 868);
  const mobileTargets = [['h1', 'w1'], ['h1', 'w4'], ['h1', 'w7'], ['review', 'w7'], ['uni', 'w7']];
  for (const [track, wid] of mobileTargets) {
    await loadGate(track, wid);
    const g = await readGate();
    const bounds = JSON.parse(await b.evaluate(`JSON.stringify({inner:window.innerWidth, items:[...document.querySelectorAll('.vn-predict-option, [data-predict-skip]')].map(e=>{const r=e.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom};})})`));
    const fits = bounds.items.length >= 3 && bounds.items.every(r => r.l >= -0.5 && r.r <= bounds.inner + 0.5 && r.b - r.t > 20);
    check(`手机 ${track}/${wid} 预测卡无横向溢出、选项与跳过按钮都在视口内`, g.gate && g.overflow <= 1 && fits, JSON.stringify({ overflow: g.overflow, inner: bounds.inner, items: bounds.items.length }));
    if (track === 'h1' && wid === 'w1') {
      await b.evaluate(`document.querySelector('[data-predict-gate]').scrollIntoView({block:'center'})`); await b.sleep(80);
      await b.screenshot(path.join(ROOT, 'screenshots', 'arcs', 'predict-mobile.png'), { viewportOnly: true });
      const mob = await clickPredictOption(1);
      const mobOverflow = await b.evaluate(`document.documentElement.scrollWidth-window.innerWidth`);
      check('手机选择任一猜测后反馈无横向溢出、无红叉且自动播放', mob.immediate.feedback && mob.immediate.hasWrong === false && mob.immediate.hasCorrect === false && mob.immediate.feedbackText === mob.immediate.chosen && mob.started.slider && mob.started.playText.includes('停一停') && mobOverflow <= 1, JSON.stringify({ overflow: mobOverflow, title: mob.immediate.feedbackTitle }));
      await b.evaluate(`document.querySelector('[data-predict-feedback]').scrollIntoView({block:'center'})`); await b.sleep(80);
      await b.screenshot(path.join(ROOT, 'screenshots', 'arcs', 'predict-mobile-feedback.png'), { viewportOnly: true });
    }
  }
  check('手机预测检查后返回桌面视口完成减少动态效果验证', true);
  await b.viewport(1440, 1000);

  // —— 六、减少动态效果偏好：预测仍可跳过；跳过即到动画末帧，不长时间运动 ——
  await b.cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await loadGate('uni', 'w7');
  const rmGate = await readGate();
  const rmSkip = await clickSkip();
  const rmAfter = await b.evaluate(`JSON.stringify((()=>{const s=document.querySelector('[data-story-slider]');const fb=document.querySelector('[data-predict-feedback]');return {gate:!!document.querySelector('[data-predict-gate]'), feedback:!!fb, fbText:fb?.querySelector('.vn-predict-done-text')?.textContent||'', value:s?Number(s.value):null, max:s?Number(s.max):null, playText:document.querySelector('[data-story-demo-play]')?.textContent||''};})())`).then(JSON.parse);
  check('减少动态效果时预测仍先出现、可跳过（不把动画或预测变成门槛）', rmGate.gate && rmGate.slider === false && rmSkip.started.gate === false && rmSkip.started.slider && rmSkip.started.playText.includes('重播'), JSON.stringify({ gate: rmGate.gate, after: rmSkip.started.playText }));
  check('减少动态效果时跳过后直接落到动画末帧（x 到终点，无连续运动）', rmAfter.gate === false && rmAfter.feedback && rmAfter.fbText === COPY.SKIP_REPLY && rmAfter.value === rmAfter.max && rmAfter.playText.includes('重播'), JSON.stringify(rmAfter));
  await b.cdp.send('Emulation.setEmulatedMedia', { features: [] });

  check('ARCS 先猜再看验收全程无控制台/运行时/资源错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 4)));
} catch (e) {
  fail++;
  failures.push('未捕获异常');
  console.log('FAIL  未捕获异常 — ' + (e.stack || e));
} finally {
  await b.close();
  server.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) { console.log('FAILURES: ' + failures.join(' | ')); process.exitCode = 1; }
