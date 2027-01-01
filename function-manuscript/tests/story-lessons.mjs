// v3.5.1 七幕讲解扩展：讲解卡、随堂小检、旧进度迁移与长卡可读性。
import path from 'node:path';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const { server, url } = await startStaticServer();
const b = await launchBrowser();
const shots = path.join(ROOT, 'screenshots');
let pass = 0, fail = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log('PASS  ' + name); }
  else { fail++; failures.push(name); console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
const sleep = ms => b.sleep(ms);
const state = () => b.evaluate(`JSON.parse(localStorage.getItem('fm:record:v1')||'null')`);
async function goTrack(track = 'h1') {
  await b.evaluate(`location.hash='#/'`); await sleep(120);
  await b.evaluate(`document.querySelector('[data-select-track="${track}"]')?.click()`); await sleep(260);
}
async function showBeat(wid, step, track = 'h1') {
  await b.evaluate(`location.hash='#/report'`); await sleep(80);
  await b.evaluate(`(()=>{const r=window.FMStore.get();r.trackId=${JSON.stringify(track)};r.currentWindowId=${JSON.stringify(wid)};r.story=r.story||{};r.story[${JSON.stringify(track + ':' + wid)}]={flowVersion:4,step:${step},done:false,choices:{},demos:{},completedAt:null};window.FMStore.update(()=>{});location.hash='#/window/${wid}';})()`);
  await sleep(300);
}
try {
  await b.viewport(1440, 1000);
  await b.goto(url); await b.evaluate('localStorage.clear()'); await b.goto(url); await sleep(260);
  await goTrack('h1');

  const runtime = JSON.parse(await b.evaluate(`JSON.stringify({app:FMStoryApp.version,lessons:FMStory.LESSONS_VERSION,content:FMContent.VERSION,story:FMStory.VERSION,script:!!document.querySelector('script[src="js/story-lessons.js"]')})`));
  check('v3.6 运行版本、讲解包与引擎 flowVersion 一致为 4', runtime.app === 4 && runtime.lessons === '3.6.0' && runtime.content === '3.6.0' && runtime.story === '3.6.0' && runtime.script, JSON.stringify(runtime));

  const structure = JSON.parse(await b.evaluate(`(()=>{const out=[];for(const t of ['h1','review','uni']){let total=0,teach=0,step=0,branch=0,problems=[];const seen=new Set();for(const w of FMContent.WINDOWS){const a=FMStoryApp.beatsOf(FMStory.EPISODES[w.id],t);total+=a.length;for(const x of a){teach+=x.type==='teach'?1:0;step+=x.type==='choice'&&x.kind==='step'?1:0;branch+=x.type==='choice'&&x.kind!=='step'?1:0;if(x.type==='teach'&&(!x.title||!x.lead||!Array.isArray(x.steps)||x.steps.length<3||!x.steps.every(s=>s.label&&s.text)||!Array.isArray(x.formula)||!x.formula.length||!x.takeaway))problems.push(x.id);if(x.type==='choice'&&x.kind==='step'&&(x.options.length<3||x.options.filter(o=>o.correct).length!==1||x.options.some(o=>!o.reply)))problems.push(x.id);if(x.id){if(seen.has(x.id))problems.push('dup:'+x.id);seen.add(x.id);}}}out.push({t,total,teach,step,branch,problems});}return JSON.stringify(out);})()`));
  check('三档流程延长为 124 / 125 / 128 拍，且不删除任何原拍', structure.map(x => x.total).join(',') === '124,125,128' && structure.every(x => x.branch === 13), JSON.stringify(structure));
  check('新增 27 / 28 / 29 张讲解卡、7 道公共随堂小检，字段与单解完整', structure.map(x => x.teach).join(',') === '27,28,29' && structure.every(x => x.step === 7 && x.problems.length === 0), JSON.stringify(structure));

  const scoped = JSON.parse(await b.evaluate(`JSON.stringify({h1:FMStoryApp.beatsOf(FMStory.EPISODES.w7,'h1').map(x=>x.id),review:FMStoryApp.beatsOf(FMStory.EPISODES.w7,'review').map(x=>x.id),uni:FMStoryApp.beatsOf(FMStory.EPISODES.w7,'uni').map(x=>x.id),branch:FMStoryApp.beatsOf(FMStory.EPISODES.w1,'h1')[4]?.id})`));
  check('第七幕三条路线的专属讲解互不串场，原“替尼丁图报数”仍在原位置', scoped.h1.includes('w7-t-h1') && !scoped.h1.includes('w7-t-uni1') && !scoped.h1.includes('w7-t-rev1') && scoped.review.includes('w7-t-rev1') && !scoped.review.includes('w7-t-uni1') && scoped.uni.includes('w7-t-uni1') && !scoped.uni.includes('w7-t-h1') && scoped.branch === 'w1-b1');

  // 旧进度迁移：v3 的 flowVersion 在 store 清洗后变为 0，引擎归一化回第 0 拍；点下一步后保存为 v4。
  await b.evaluate(`location.hash='#/report'`); await sleep(80);
  await b.evaluate(`(()=>{const r=window.FMStore.get();r.trackId='h1';r.currentWindowId='w1';r.story['h1:w1']={flowVersion:3,step:10,done:true,choices:{'w1-b1':1},demos:{},completedAt:'2026-01-01T00:00:00.000Z'};window.FMStore.update(()=>{});location.hash='#/window/w1';})()`); await sleep(280);
  const afterOld = JSON.parse(await b.evaluate(`JSON.stringify({step:document.querySelector('[data-story-step]')?.getAttribute('data-story-step'),finale:!!document.querySelector('.vn-finale'),top:document.querySelector('[data-core-progress]')?.textContent})`));
  check('旧版 flowVersion:3 进度不会误入新的讲解拍，而是从本幕第 0 拍开始', afterOld.step === '0' && !afterOld.finale && afterOld.top === '0/7', JSON.stringify(afterOld));
  await b.evaluate(`document.querySelector('[data-story-next]')?.click()`); await sleep(90);
  const migrated = await state();
  check('迁移后前进一步写回 flowVersion:4 并保留旧选择记录', migrated.story['h1:w1']?.flowVersion === 4 && migrated.story['h1:w1']?.step === 1 && migrated.story['h1:w1']?.choices['w1-b1'] === 1, JSON.stringify(migrated.story['h1:w1']));

  await showBeat('w1', 7);
  const teach = JSON.parse(await b.evaluate(`JSON.stringify({cls:document.querySelector('.vn-dialogue')?.className||'',title:document.querySelector('.vn-teach h2')?.innerText||'',lead:!!document.querySelector('.vn-teach-lead'),steps:document.querySelectorAll('.vn-teach-steps li').length,formula:document.querySelector('.vn-teach-formula')?.innerText||'',take:document.querySelector('.vn-teach-takeaway')?.innerText||'',live:document.querySelector('[data-story-live]')?.textContent||'',art:!!document.querySelector('.vn-board.is-note .vn-static-art svg'),gaze:!!document.querySelector('.vn-takeaway'),nextDisabled:document.querySelector('[data-story-next]')?.disabled})`));
  check('第 1 幕讲解卡渲染标题、三步说明、公式、收束与图解旁注', teach.cls.includes('is-teach') && teach.title.includes('一张表') && teach.lead && teach.steps === 3 && teach.formula.includes('输入 x') && teach.take && teach.art && !teach.gaze, JSON.stringify(teach));
  check('讲解卡读屏播报标题与收束，且不拦着继续', teach.live.includes('讲解：') && teach.live.includes('一张表') && teach.nextDisabled === false);
  await b.screenshot(path.join(shots, 'lesson-w1-desktop.png'), { viewportOnly: true });

  await showBeat('w1', 15);
  const stepChoice = JSON.parse(await b.evaluate(`JSON.stringify({turn:document.querySelector('.vn-turn-label')?.innerText||'',opts:document.querySelectorAll('[data-story-option]').length,kind:FMStoryApp.beatsOf(FMStory.EPISODES.w1,'h1')[15]?.kind})`));
  check('随堂小检沿用对白内选择界面，标为“随堂一问”', stepChoice.kind === 'step' && stepChoice.turn.includes('随堂一问') && stepChoice.opts === 3, JSON.stringify(stepChoice));
  await b.evaluate(`document.querySelector('[data-story-option]').click()`); await sleep(75);
  const wrong = JSON.parse(await b.evaluate(`JSON.stringify({wrong:!!document.querySelector('[data-choice-feedback].is-wrong'),next:document.querySelector('[data-story-next]')?.disabled})`));
  check('小检答错给出非评价性反馈，可改选、可继续', wrong.wrong && wrong.next === false, JSON.stringify(wrong));
  await goTrack('h1'); await showBeat('w1', 15);
  const correctIdx = await b.evaluate(`FMStoryApp.beatsOf(FMStory.EPISODES.w1,'h1')[15].options.findIndex(o=>o.correct)`);
  await b.evaluate(`document.querySelector('[data-story-option="${correctIdx}"]').click()`); await sleep(80);
  const savedChoice = (await state()).story['h1:w1'].choices['w1-step'];
  check('小检答对后写入 choices，不改变原情境抉择的统计方式', savedChoice === correctIdx && await b.evaluate(`!!document.querySelector('[data-choice-feedback].is-right')`));

  await showBeat('w7', 10);
  const longCard = JSON.parse(await b.evaluate(`JSON.stringify({title:document.querySelector('.vn-teach h2')?.innerText||'',h:Math.round(document.querySelector('.vn-dialogue')?.getBoundingClientRect().height||0),screenBottom:Math.round(document.querySelector('.vn-dialogue')?.getBoundingClientRect().bottom||0),innerHeight:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,errors:document.querySelectorAll('.story-error').length})`));
  check('最长讲解卡（第 7 幕建模配方）在 1440×1000 首屏内可完整读到收束', longCard.title.includes('A = x(12−2x)') && longCard.h < 600 && longCard.screenBottom <= longCard.innerHeight + 1 && longCard.overflow <= 1 && longCard.errors === 0, JSON.stringify(longCard));
  await b.screenshot(path.join(shots, 'lesson-w7-desktop.png'), { viewportOnly: true });

  await b.viewport(390, 868); await sleep(260);
  await b.evaluate('window.scrollTo(0,0)'); await sleep(120);
  const mobile = JSON.parse(await b.evaluate(`JSON.stringify({overflow:document.documentElement.scrollWidth-innerWidth,title:document.querySelector('.vn-teach h2')?.innerText||'',card:document.querySelector('.vn-dialogue.is-teach')?.getBoundingClientRect().width||0,steps:document.querySelectorAll('.vn-teach-steps li').length})`));
  check('手机 390px 下长讲解卡无横向溢出，标题与三步正文保留', mobile.overflow <= 1 && mobile.title.includes('A = x') && mobile.steps === 3 && mobile.card > 280, JSON.stringify(mobile));
  await b.screenshot(path.join(shots, 'lesson-w7-mobile.png'), { viewportOnly: true });
  check('讲解流程联调无控制台、运行时、资源错误', b.errors.length === 0, JSON.stringify(b.errors.slice(0, 4)));
} catch (e) { fail++; failures.push('未捕获异常'); console.log('FAIL  未捕获异常 — ' + (e.stack || e)); }
finally { await b.close(); server.close(); }
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
