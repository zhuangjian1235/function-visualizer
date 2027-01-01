// v3.0.0 视觉小说主流程端到端验收：真实点击、真实 localStorage、零依赖 CDP。
import { startStaticServer, launchBrowser } from './browser-harness.mjs';

const { server, url } = await startStaticServer();
const b = await launchBrowser();
// 切换路径时，只要旧路径已有学习证据，页面会先弹出确认框；自动确认以便继续验证。
b.cdp.on('Page.javascriptDialogOpening', () => { b.cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
let pass = 0, fail = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; failures.push(name); console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
const snap = () => b.evaluate(`(()=>{const r=JSON.parse(localStorage.getItem('fm:record:v1'));return JSON.stringify({track:r.trackId, story:r.story, current:r.currentWindowId, responses:r.responses});})()`).then(JSON.parse);
const info = () => b.evaluate(`(()=>{const r=JSON.parse(localStorage.getItem('fm:record:v1'));const t=r.trackId;const wid=location.hash.split('/').pop();const s=r.story[t+':'+wid]||{step:0,done:false};const beats=FMStoryApp.beatsOf(FMStory.EPISODES[wid],t);const b=s.step<beats.length?beats[s.step]:null;const d=b?FMStoryApp.demoFor(FMStory.EPISODES[wid],b,t):null;return JSON.stringify({step:s.step||0,done:!!s.done,type:b?b.type:'finale',id:b?b.id:null,correct:b&&b.type==='choice'?b.options.findIndex(o=>o.correct):-1,demoId:d?d.id:null,demoKey:d?d.demo:null});})()`).then(JSON.parse);
async function next() { await b.evaluate(`document.querySelector('[data-story-next]')?.click()`); await b.sleep(38); }
async function chooseRight() {
  await b.evaluate(`(()=>{const r=JSON.parse(localStorage.getItem('fm:record:v1'));const t=r.trackId;const wid=location.hash.split('/').pop();const beat=FMStoryApp.beatsOf(FMStory.EPISODES[wid],t)[r.story[t+':'+wid].step];const i=beat.options.findIndex(o=>o.correct);document.querySelector('[data-story-option="'+i+'"]').click();return i;})()`);
  await b.sleep(65);
}
async function toBeat(want) {
  for (let i = 0; i < 90; i++) {
    const p = await info();
    if (want === 'demo' ? !!p.demoKey : p.type === want) return p;
    if (p.type === 'finale') return p;
    if (p.type === 'choice') await chooseRight();
    await next();
  }
  return await info();
}

try {
  await b.viewport(1440, 1000);
  await b.goto(url); await b.evaluate('localStorage.clear()'); await b.goto(url); await b.sleep(200);
  check('首页标题为《变化与对应 · 函数思想史稿》', (await b.evaluate('document.title')).includes('变化与对应'));
  check('封面主标题与“入戏”剧场版文案已渲染', (await b.evaluate(`document.querySelector('h1')?.innerText||''`)).replace(/\s+/g, '').includes('函数登场') && (await b.evaluate(`document.body.innerText`)).includes('先听人物把问题说出来'));
  check('封面呈现七幕戏单、路线与学习方法', (await b.evaluate(`document.querySelectorAll('.ot-episode').length === 7 && document.querySelectorAll('.ot-method').length === 3 && document.body.innerText.includes('三条路线，同一套七幕')`)));
  check('封面有三条可选学习路径', await b.evaluate(`document.querySelectorAll('[data-select-track]').length === 3`));
  check('封面不再出现“亲手验证”旧口号', !(await b.evaluate(`document.body.innerText`)).includes('亲手验证'));

  await b.evaluate(`document.querySelector('[data-select-track="h1"]').click()`); await b.sleep(380);
  check('选择高一新学后进入第 1 幕', (await b.evaluate('location.hash')) === '#/window/w1');
  check('第 1 幕主舞台为泥板上的第一问', (await b.evaluate(`document.querySelector('.vn-scene-title h1')?.innerText||''`)).includes('泥板上的第一问'));
  check('顶栏七幕进度初始为 0/7', (await b.evaluate(`document.querySelector('[data-core-progress]')?.textContent`)) === '0/7');
  check('第 1 拍即显示人物对白与画境旁注', await b.evaluate(`!!document.querySelector('.vn-prose') && !!document.querySelector('.vn-static-art svg')`));
  check('首次进入第 1 幕从第 0 拍开始（尚无操作时可不写记录）', ((await snap()).story?.['h1:w1']?.step ?? 0) === 0);
  check('舞台含主对话区与七幕进度导航', await b.evaluate(`!!document.querySelector('.vn-dialogue') && document.querySelectorAll('.vn-journey a').length === 7`));
  check('逐拍朗读区可访问并包含当前对白', await b.evaluate(`document.querySelector('[data-story-live]')?.getAttribute('aria-live') === 'polite' && document.querySelector('[data-story-live]').textContent.length > 8`));

  // 逐拍真实点击第 1 幕：情境选择先错后对；唯一一处随讲动画自动播放、暂停、拖动写入 story.demos，
  // 并且不做任何操作也能直接继续，确认动画是给对白配的动态注脚而非“通关门槛”。
  let wrongSeen = false, rightSeen = false, demoAuto = false, demoMoved = false, demoNotGating = false, demoCount = 0;
  for (let guard = 0; guard < 90; guard++) {
    const phase = await info();
    if (phase.type === 'finale') break;
    if (phase.type === 'choice') {
      if (!wrongSeen) {
        const wrongIdx = (phase.correct + 1) % 4;
        await b.evaluate(`document.querySelector('[data-story-option="${wrongIdx}"]').click()`); await b.sleep(65);
        wrongSeen = await b.evaluate(`document.querySelector('[data-choice-feedback]')?.classList.contains('is-wrong') === true && document.querySelector('[data-story-next]')?.disabled === false`);
        let st = await snap();
        check('错误回应在故事内得到非评价性反馈并写入 choices', wrongSeen && st.story['h1:w1'].choices[phase.id] === wrongIdx);
        await b.evaluate(`document.querySelector('[data-story-option="${phase.correct}"]').click()`); await b.sleep(65);
        rightSeen = await b.evaluate(`document.querySelector('[data-choice-feedback]')?.classList.contains('is-right') === true`);
        st = await snap();
        check('改选正确后得到回应且不锁死继续键', rightSeen && st.story['h1:w1'].choices[phase.id] === phase.correct && await b.evaluate(`document.querySelector('[data-story-next]')?.disabled === false`));
      } else await chooseRight();
      await next();
    } else if (phase.demoKey) {
      demoCount++;
      if (demoCount === 1) {
        // 先猜再看是可选的：跳过预测后，既有随讲动画仍应自动开始播放。
        const predictSkipped = await b.evaluate(`(()=>{const s=document.querySelector('[data-predict-skip]');if(!s)return false;s.click();return true;})()`);
        await b.sleep(430);
        demoAuto = await b.evaluate(`document.querySelector('[data-story-demo-play]')?.textContent.includes('停一停') === true`);
        check('第一处随讲动画前有先猜再看，跳过即随对白自动开始播放', predictSkipped && demoAuto && phase.demoKey === 'w1-square', phase.demoKey);
        await b.evaluate(`document.querySelector('[data-story-demo-play]').click()`); await b.sleep(80);
        const before = await b.evaluate(`JSON.parse(localStorage.getItem('fm:record:v1')).story['h1:w1'].demos[${JSON.stringify(phase.demoId)}]?.v`);
        const move = await b.evaluate(`(()=>{const s=document.querySelector('[data-story-slider]');if(!s)return false;s.value=s.max;s.dispatchEvent(new Event('input',{bubbles:true}));return true;})()`);
        await b.sleep(85);
        demoMoved = move && await b.evaluate(`(()=>{const s=JSON.parse(localStorage.getItem('fm:record:v1')).story['h1:w1'].demos[${JSON.stringify(phase.demoId)}];return !!s&&s.done===true&&Number(s.v)>${JSON.stringify(before || 0)}&&document.querySelector('[data-demo-readout]').innerText.includes('25');})()`);
        check('暂停并拖动滑块立刻重算，进度写入 story.demos', demoMoved);
        const canSkipAnimation = await b.evaluate(`document.querySelector('[data-story-next]')?.disabled === false`);
        await next();
        const p2 = await info();
        demoNotGating = canSkipAnimation && p2.step === phase.step + 1;
        check('随讲动画不拖不答也能直接继续听讲，嵌入小节也能立即离开', demoNotGating, JSON.stringify(p2));
      } else await next();
    } else await next();
  }
  check('第 1 幕含一处嵌入对白、可暂停可拖动的随讲动画', demoCount === 1 && demoAuto && demoMoved && demoNotGating, JSON.stringify({ demoCount, demoAuto, demoMoved, demoNotGating }));
  check('第 1 幕走到落幕后 done=true', await b.evaluate(`JSON.parse(localStorage.getItem('fm:record:v1')).story['h1:w1'].done === true`));
  check('落幕页显示收束与下一幕按钮', await b.evaluate(`!!document.querySelector('.vn-finale') && !!document.querySelector('.vn-finale-actions a.btn-primary')`));
  check('顶栏进度随落幕更新为 1/7', (await b.evaluate(`document.querySelector('[data-core-progress]')?.textContent`)) === '1/7');

  // 选做工坊惰性挂载：展开前只留占位；展开后原实验台、预测、任务、反思、概念卡仍在。
  check('展开前工坊未挂载旧实验台（只留占位）', await b.evaluate(`!!document.querySelector('#lab-mount .lab-loading') && !document.querySelector('#lab-mount .lab-top')`));
  await b.evaluate(`document.querySelector('[data-workshop] > summary').click()`); await b.sleep(420);
  check('展开选做工坊后挂载实验台', await b.evaluate(`!!document.querySelector('#lab-mount .lab-top') && !document.querySelector('#lab-mount .lab-loading') && !document.querySelector('.lab-error')`));
  check('工坊保留预测、分层任务、反思、概念卡', await b.evaluate(`!!document.querySelector('[data-prediction-panel]') && document.querySelectorAll('.task-card').length >= 2 && !!document.querySelector('[data-reflection]') && !!document.querySelector('.concept-card')`));
  check('打开工坊不改变七幕进度', (await b.evaluate(`document.querySelector('[data-core-progress]')?.textContent`)) === '1/7');

  const taskProbe = await b.evaluate(`(()=>{const t=FMContent.TASKS.w1.h1.find(x=>x.dimension!=='observe');return JSON.stringify({id:t.id,type:t.type,answer:t.answer,tol:t.tol});})()`).then(JSON.parse);
  let taskFilled = false;
  if (taskProbe.type === 'single') taskFilled = await b.evaluate(`(()=>{const c=document.querySelector('.task-card[data-task-id="${taskProbe.id}"]');const i=c?.querySelector('input[name="ans-${taskProbe.id}"][value="${taskProbe.answer}"]');if(!i)return false;i.click();c.querySelector('[data-task-submit]').click();return true;})()`);
  else if (taskProbe.type === 'numeric') taskFilled = await b.evaluate(`(()=>{const c=document.querySelector('.task-card[data-task-id="${taskProbe.id}"]');const i=c?.querySelector('[data-numeric-input]');if(!i)return false;i.value=${JSON.stringify(String(taskProbe.answer))};i.dispatchEvent(new Event('input',{bubbles:true}));c.querySelector('[data-task-submit]').click();return true;})()`);
  else taskFilled = await b.evaluate(`(()=>{const c=document.querySelector('.task-card[data-task-id="${taskProbe.id}"]');if(!c)return false;for(const v of ${JSON.stringify(taskProbe.answer)}){const i=c.querySelector('input[name="ans-${taskProbe.id}"][value="'+v+'"]');if(!i)return false;i.click();}c.querySelector('[data-task-submit]').click();return true;})()`);
  await b.sleep(180);
  check('工坊核心题提交后写入掌握证据', taskFilled && await b.evaluate(`(()=>{const r=JSON.parse(localStorage.getItem('fm:record:v1'));const x=r.responses[${JSON.stringify(taskProbe.id)}];return !!(x && (x.mastery==='independent'||x.mastery==='supported'));})()`));

  await b.evaluate(`document.querySelector('.vn-finale-actions a.btn-primary').click()`); await b.sleep(320);
  check('落幕的下一幕按钮进入第 2 幕', (await b.evaluate('location.hash')) === '#/window/w2');
  check('进入下一幕时顶部滚动复位', (await b.evaluate('window.scrollY')) === 0);

  // 依次走完 h1 的其余六幕：普通拍下一步，选择题选正确项，动画出现后直接下一步。
  for (let n = 2; n <= 7; n++) {
    const wid = 'w' + n;
    if (n !== 2) { await b.evaluate(`location.hash='#/window/${wid}'`); await b.sleep(250); }
    let guard = 0;
    for (; guard < 90; guard++) {
      const phase = await info();
      if (phase.type === 'finale') break;
      if (phase.type === 'choice') await chooseRight();
      await next();
    }
    check(`第 ${n} 幕在视觉小说舞台走到落幕`, await b.evaluate(`JSON.parse(localStorage.getItem('fm:record:v1')).story['h1:${wid}']?.done === true`));
  }
  check('高一新学七幕全部完成后顶栏 7/7', (await b.evaluate(`document.querySelector('[data-core-progress]')?.textContent`)) === '7/7');

  // 重看一幕不丢完成进度也不清零；重看片段会带温和提示。
  await b.evaluate(`location.hash='#/window/w1'`); await b.sleep(260);
  check('再次进入已完成的第 1 幕停在落幕页', await b.evaluate(`!!document.querySelector('.vn-finale')`));
  await b.evaluate(`document.querySelector('[data-story-replay]').click()`); await b.sleep(150);
  check('重看后回到第 0 拍、进度仍为 7/7 且有重看提示', (await info()).step === 0 && (await b.evaluate(`document.querySelector('[data-core-progress]')?.textContent`)) === '7/7' && await b.evaluate(`!!document.querySelector('.vn-revisit')`));

  await b.evaluate(`location.hash='#/report'`); await b.sleep(300);
  const reportText = await b.evaluate(`document.body.innerText`);
  check('证据册主卡显示七幕进度 7 / 7', /七幕情景进度[\s\S]*7\s*\/\s*7/.test(reportText));
  check('证据册报告工坊掌握与情景进度分开', reportText.includes('工坊里的掌握证据') && reportText.includes('七幕情景与工坊证据总览'));
  check('证据册导出、导入、打印入口还在', await b.evaluate(`!!document.querySelector('[data-export]') && !!document.querySelector('[data-import-trigger]') && !!document.querySelector('[data-print]')`));
  const exported = await b.evaluate(`FMStore.exportText()`);
  let exportObj = null; try { exportObj = JSON.parse(exported); } catch (e) { /* checked next */ }
  check('学习记录仍可导出为 JSON', !!exportObj && Object.keys(exportObj.story || {}).length >= 7 && !!exportObj.responses);
  check('导出的记录 schema 与 story.flowVersion=4 正确', !!exportObj && exportObj.schema === 'function-manuscript.learning-record.v1' && Object.values(exportObj.story).some(s => s.flowVersion === 4));
  const afterReload = b.cdp.once('Page.loadEventFired');
  await b.cdp.send('Page.reload'); await afterReload; await b.sleep(300);
  check('刷新页面后七幕情景进度仍为 7/7（flowVersion 经清洗后保留）', await b.evaluate(`(()=>{const r=FMStore.get();return r.story['h1:w7']?.flowVersion===4 && r.story['h1:w7']?.done===true && document.querySelector('[data-core-progress]')?.textContent==='7/7';})()`));

  await b.evaluate(`location.hash='#/map'`); await b.sleep(260);
  check('概念图谱渲染节点与详情', await b.evaluate(`document.querySelectorAll('[data-concept]').length >= 7 && !!document.querySelector('.map-detail')`));
  check('图谱引用的是七幕情景与工坊', (await b.evaluate(`document.body.innerText`)).includes('七幕情景剧场'));
  await b.evaluate(`location.hash='#/assess/pre'`); await b.sleep(260);
  check('前测路由与 4 题仍可用', await b.evaluate(`!!document.querySelector('.assess-head') && document.querySelectorAll('.assess-q').length === 4`));
  await b.evaluate(`location.hash='#/guide'`); await b.sleep(260);
  const guideText = await b.evaluate(`document.body.innerText`);
  check('教师指南为第三版学习链（入景→随讲动画与讲解卡→情境抉择→落幕→工坊）', guideText.includes('随讲动画与讲解卡') && guideText.includes('情境抉择') && guideText.includes('选做工坊') && !guideText.includes('亲手验证'));
  check('教师指南五步学习链、讲解卡与 10–15 分钟节奏说明已更新', await b.evaluate(`document.querySelectorAll('.guide-page .flow-step').length`) === 5 && guideText.includes('讲解卡') && guideText.includes('10–15 分钟一幕'));
  check('教师指南不直接写行为主义、认知主义或英文流派标签', await b.evaluate(`(()=>{const t=document.querySelector('.guide-page').innerText;return !/行为主义|认知主义|BEHAVIORISM|COGNITIVISM/i.test(t) && t.includes('先让每一步走得动') && t.includes('再让新知识挂得上、带得走');})()`));
  check('教师指南已更新可选学习支撑：先猜再看、今天的一问、自评、成长卡、回声、教师摘要与重置', await b.evaluate(`(()=>{const t=document.querySelector('.guide-page').innerText;const need=['先猜再看','今天的一问','我现在能做到','我的变化','学习体验回声','教师摘要','重置进度','不是能力评价','ARCS'];return need.every(x=>t.includes(x)) && document.querySelectorAll('.guide-page .evidence-rules').length === 2 && t.includes('不合成总分');})()`));

  await b.evaluate(`location.hash='#/'`); await b.sleep(260);
  await b.evaluate(`document.querySelector('[data-select-track="uni"]').click()`); await b.sleep(370);
  const s2 = await snap();
  check('切换大学衔接后进入自己的第 1 幕', s2.track === 'uni' && (await b.evaluate('location.hash')) === '#/window/w1');
  check('切换路径后进度按当前路径重置为 0/7', (await b.evaluate(`document.querySelector('[data-core-progress]')?.textContent`)) === '0/7');
  check('切换路径不丢失高一新学的七幕记录', s2.story['h1:w1']?.done === true && s2.story['h1:w7']?.done === true);
  check('大学衔接第 1 幕从第 0 拍开始', (s2.story['uni:w1']?.step || 0) === 0);

  // 三档 × 七幕数据一致性：内嵌 demo 不是独立拍；v3.5 拍数 124/125/128，各 7 个随讲动画、20 个抉择。
  const structure2 = await b.evaluate(`(()=>{const tracks=['h1','review','uni'];return JSON.stringify(tracks.map(t=>{let total=0,demos=0,choices=0,noDemoType=true;for(const w of FMContent.WINDOWS){const a=FMStoryApp.beatsOf(FMStory.EPISODES[w.id],t);total+=a.length;choices+=a.filter(b=>b.type==='choice').length;demos+=a.filter(b=>!!FMStoryApp.demoFor(FMStory.EPISODES[w.id],b,t)).length;if(a.some(b=>b.type==='demo'))noDemoType=false;}return {t,total,demos,choices,noDemoType};}));})()`).then(JSON.parse);
  check('三档路径均有七幕、124/125/128 拍，beatsOf 中无独立 demo 拍', structure2.length === 3 && structure2.every(x => x.noDemoType) && structure2.map(x => x.total).join(',') === '124,125,128');
  check('每档 7 个随讲动画全部内嵌、每档 20 个情境抉择', structure2.every(x => x.demos === 7 && x.choices === 20), JSON.stringify(structure2));

  // v3.5.1 顶栏重置：有进度才启用；取消不丢数据；确认清空进度与笔记，保留阅读偏好。
  await b.evaluate(`(()=>{FMStore.update(r=>{r.prefs.reduceMotion=true;r.prefs.dyslexic=true;r.notes='重置前的临时笔记';});})()`); await b.sleep(160);
  const resetReady = JSON.parse(await b.evaluate(`JSON.stringify((()=>{const el=document.querySelector('header [data-reset-progress]');return {exists:!!el,disabled:el?.disabled,label:el?.getAttribute('aria-label')||'',text:el?.innerText||''};})())`));
  check('有学习进度时顶栏出现可用的重置进度按钮', resetReady.exists && resetReady.disabled === false && resetReady.label.includes('重置') && resetReady.text.includes('重置'), JSON.stringify(resetReady));
  const resetCancelled = JSON.parse(await b.evaluate(`JSON.stringify((()=>{window.__confirmText='';window.confirm=(m)=>{window.__confirmText=m;return false;};document.querySelector('header [data-reset-progress]').click();return {text:window.__confirmText,started:FMStore.get().started,story:Object.keys(FMStore.get().story).length,hash:location.hash};})())`));
  check('取消重置会说明影响且不丢任何记录', resetCancelled.text.includes('确定重置全部学习进度') && resetCancelled.text.includes('阅读偏好会保留') && resetCancelled.started === true && resetCancelled.story > 0 && resetCancelled.hash === '#/window/w1', JSON.stringify(resetCancelled));
  await b.evaluate(`(()=>{window.confirm=()=>true;document.querySelector('header [data-reset-progress]').click();})()`); await b.sleep(360);
  const resetDone = JSON.parse(await b.evaluate(`JSON.stringify((()=>{const r=FMStore.get();return {hash:location.hash,started:r.started,track:r.trackId,story:Object.keys(r.story).length,responses:Object.keys(r.responses).length,labs:Object.keys(r.labs).length,notes:r.notes,prefs:r.prefs,disabled:document.querySelector('header [data-reset-progress]')?.disabled,home:document.body.classList.contains('route-home'),bodyReduce:document.body.classList.contains('reduce-motion'),toast:document.getElementById('fm-toast')?.textContent||''};})())`));
  check('确认后重置全部学习进度、清空证据并回到封面', resetDone.hash === '#/' && resetDone.started === false && resetDone.track === 'h1' && resetDone.story === 0 && resetDone.responses === 0 && resetDone.labs === 0 && resetDone.notes === '' && resetDone.home === true && resetDone.disabled === true && resetDone.toast.includes('学习进度已重置'), JSON.stringify(resetDone));
  check('重置进度保留减弱动态效果与舒展字距偏好', resetDone.prefs.reduceMotion === true && resetDone.prefs.dyslexic === true && resetDone.bodyReduce === true, JSON.stringify(resetDone.prefs));
  await b.evaluate(`document.querySelector('[data-select-track="h1"]').click()`); await b.sleep(380);
  check('重置后重新选路线，顶栏重置按钮再次启用', await b.evaluate(`(()=>{const el=document.querySelector('header [data-reset-progress]');return !!el&&!el.disabled&&FMStore.get().started===true&&location.hash==='#/window/w1';})()`));
  check('全程没有控制台/运行时/资源加载错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 4)));
} catch (e) {
  fail++; failures.push('未捕获异常'); console.log('FAIL  未捕获异常 — ' + (e.stack || e));
} finally {
  await b.close(); server.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
