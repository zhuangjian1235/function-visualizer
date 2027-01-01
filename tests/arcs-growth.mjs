// ARCS Satisfaction · 证据册「我的变化」成长叙事卡验收：纯函数口径、各状态文案、路线、响应式、打印与既有模块回归。
import fs from 'node:fs';
import path from 'node:path';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const { server, url } = await startStaticServer();
const b = await launchBrowser();
b.cdp.on('Page.javascriptDialogOpening', () => { b.cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
const shots = path.join(ROOT, 'screenshots', 'arcs');
fs.mkdirSync(shots, { recursive: true });

let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) pass++; else fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
function eq(name, got, want) {
  check(name, JSON.stringify(got) === JSON.stringify(want), `实际=${JSON.stringify(got)} 期望=${JSON.stringify(want)}`);
}
const sleep = b.sleep;
const j = s => JSON.parse(s);
const norm = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
function textOf(html) {
  return norm(String(html).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
}
const BANNED_CLAIMS = ['证明了', '能力提升', '提升了能力', '你已经掌握', '变聪明', '满分', '只差一点', '排名第', '超过了', '退步', '变差', '失败', '糟糕', '不够努力', '失望', '懒惰'];
function noOverclaim(label, text) {
  const hits = BANNED_CLAIMS.filter(w => text.includes(w));
  check(`${label}：没有夸大、焦虑或羞辱性推断`, hits.length === 0, hits.join('、'));
}

const FIXED = '2027-01-02T02:00:00.000Z';
const rawRecord = value => JSON.stringify(JSON.stringify(value));

try {
  await b.viewport(1440, 1000);
  await b.goto(url);
  await b.evaluate('localStorage.clear()');
  const firstLoad = b.cdp.once('Page.loadEventFired');
  await b.cdp.send('Page.reload', { ignoreCache: true });
  await firstLoad;
  await sleep(260);
  await b.evaluate("location.hash = '#/report'");
  await sleep(320);

  check('成长叙事卡脚本加载并暴露 window.FMGrowthCard', await b.evaluate("typeof window.FMGrowthCard === 'object' && ['derive','render','summarize','BOUNDARY_TEXT'].every(k => k in window.FMGrowthCard)"));
  const boundary = await b.evaluate('window.FMGrowthCard.BOUNDARY_TEXT');
  ['可选的自检', '不是等值或信效度检验', '不能证明本工具造成了提分', '不显示排名', '不与同学比较', '不是能力判决'].forEach(w => check(`边界声明包含「${w}」`, boundary.includes(w)));
  check('边界声明写明前后测各 4 题', boundary.includes('前测 4 题') && boundary.includes('后测 4 题'));

  const base = j(await b.evaluate('JSON.stringify(FMStore.get())'));
  const meta = j(await b.evaluate(`JSON.stringify((()=>{
    const assess = {}, tasks = {};
    Object.keys(FMContent.ASSESSMENTS).forEach(t => { assess[t] = {}; ['pre','post'].forEach(k => { assess[t][k] = FMContent.ASSESSMENTS[t][k].map(q => ({ id: q.id, dimension: q.dimension })); }); });
    Object.keys(FMContent.TASKS).forEach(w => { tasks[w] = {}; Object.keys(FMContent.TASKS[w]).forEach(t => { tasks[w][t] = FMContent.TASKS[w][t].map(x => ({ id: x.id, dimension: x.dimension })); }); });
    return { assess, tasks };
  })())`));
  Object.keys(meta.assess).forEach(t => ['pre', 'post'].forEach(k => {
    const dims = meta.assess[t][k].map(q => q.dimension).sort().join(',');
    check(`${t} ${k === 'pre' ? '前测' : '后测'}仍是四题、覆盖四个核心维度`, meta.assess[t][k].length === 4 && dims === 'change,concept,model,property', dims);
  }));

  function makeRecord(spec = {}) {
    const rec = JSON.parse(JSON.stringify(base));
    const track = spec.track || 'h1';
    rec.trackId = track; rec.started = true; rec.responses = {}; rec.reflections = {}; rec.story = {};
    rec.assessments = { pre: { answers: {}, completedAt: null }, post: { answers: {}, completedAt: null } };
    ['pre', 'post'].forEach(kind => {
      const rule = spec[kind]; if (!rule) return;
      const allDims = meta.assess[track][kind].map(q => q.dimension);
      const r = Array.isArray(rule) ? { answered: allDims, correct: rule } : { answered: rule.answered || allDims, correct: rule.correct || [] };
      meta.assess[track][kind].forEach(q => {
        if (!r.answered.includes(q.dimension)) return;
        rec.assessments[kind].answers[q.id] = { answer: 0, correct: r.correct.includes(q.dimension), at: FIXED };
      });
      if (r.answered.length === allDims.length) rec.assessments[kind].completedAt = FIXED;
    });
    (spec.reflections || []).forEach(x => { rec.reflections[`${x[0]}:${x[1]}:reflection`] = x[2]; });
    function addIndependent(forTrack, count, startAt = 0) {
      let n = 0;
      Object.keys(meta.tasks).sort().forEach(w => {
        (meta.tasks[w][forTrack] || []).forEach(t => {
          if (n < startAt || n >= startAt + count || t.dimension === 'observe' || rec.responses[t.id]) return;
          rec.responses[t.id] = { attempts: [], hintsRevealed: 0, mastery: 'independent', firstCorrect: true };
          n++;
        });
      });
      return n - startAt;
    }
    if (spec.independent) {
      const added = addIndependent(track, spec.independent);
      if (added !== spec.independent) throw new Error(`fixture: ${track} 可用核心任务不足 ${spec.independent}`);
    }
    if (spec.otherIndependent) {
      const o = spec.otherIndependent;
      const added = addIndependent(o.track, o.count);
      if (added !== o.count) throw new Error(`fixture: ${o.track} 可用核心任务不足 ${o.count}`);
    }
    if (spec.strayAnswers) Object.assign(rec.assessments[spec.strayKind || 'pre'].answers, spec.strayAnswers);
    return rec;
  }

  async function writeRecord(rec) {
    await b.evaluate(`localStorage.setItem('fm:record:v1', ${rawRecord(rec)})`);
  }
  async function reload() {
    const loaded = b.cdp.once('Page.loadEventFired');
    await b.cdp.send('Page.reload', { ignoreCache: true });
    await loaded;
    await sleep(300);
  }
  async function show(rec) {
    const errorsBefore = b.errors.length;
    await writeRecord(rec);
    await reload();
    await b.evaluate('window.scrollTo(0, 0)');
    await sleep(80);
    return errorsBefore;
  }
  async function noNewErrors(label, before) {
    const fresh = b.errors.slice(before);
    check(`${label}：无控制台错误、未捕获异常或资源失败`, fresh.length === 0, fresh.join(' | '));
  }

  async function getCard() {
    const raw = await b.evaluate(`JSON.stringify((()=>{
      const c = document.querySelector('[data-growth-card]'); if (!c) return null;
      const t = s => { const e = c.querySelector(s); return e ? e.textContent.replace(/\\s+/g, ' ').trim() : null; };
      const marks = li => [...li.querySelectorAll('.growth-mark b')].map(x => x.textContent.trim());
      return {
        status: c.getAttribute('data-growth-status'), direction: c.getAttribute('data-growth-direction'), track: c.getAttribute('data-growth-track'),
        title: t('#growth-title'), badge: t('.growth-badge'), lead: t('.growth-lead'), sub: t('.growth-sub'), boundary: t('.growth-boundary'),
        context: t('.growth-context span:last-child'), delta: t('[data-growth-delta]'), deltaValue: c.querySelector('[data-growth-delta]')?.getAttribute('data-growth-delta') ?? null,
        scoreAria: c.querySelector('.growth-score')?.getAttribute('aria-label') || null, hasDims: !!c.querySelector('.growth-dims'),
        dims: [...c.querySelectorAll('.growth-dim')].map(li => ({ key: li.getAttribute('data-growth-dim'), change: li.getAttribute('data-change'), label: li.querySelector('.growth-dim-label')?.textContent.trim(), tag: li.querySelector('.growth-dim-tag')?.textContent.trim(), marks: marks(li), markAria: li.querySelector('.growth-dim-marks')?.getAttribute('aria-label') })),
        links: [...c.querySelectorAll('.growth-links a')].map(a => ({ text: a.textContent.replace(/\\s+/g, ' ').trim(), href: a.getAttribute('href') })),
        linksNote: t('.growth-links-note'), full: c.innerText.replace(/\\s+/g, ' ').trim()
      };
    })())`);
    return raw ? j(raw) : null;
  }
  const emptyCard = { status: null, direction: null, track: null, title: '', badge: '', lead: '', sub: '', boundary: '', context: null, delta: null, deltaValue: null, scoreAria: null, hasDims: false, dims: [], links: [], linksNote: null, full: '' };
  async function card() { return (await getCard()) || emptyCard; }

  async function layout() {
    return j(await b.evaluate(`JSON.stringify((()=>{
      const c = document.querySelector('[data-growth-card]'), sec = document.querySelector('[data-growth-section]');
      const summary = document.querySelector('.report-summary'), page = document.querySelector('.report-page');
      const eb = [...document.querySelectorAll('.report-section .eyebrow')];
      const aHead = eb.find(e => e.textContent.includes('A / 选做工坊')), bHead = eb.find(e => e.textContent.includes('证据总览'));
      const r = c ? c.getBoundingClientRect() : null, sr = sec ? sec.getBoundingClientRect() : null;
      const score = c?.querySelector('.growth-score'), narrative = c?.querySelector('.growth-narrative'), dim = c?.querySelector('.growth-dim');
      const rect = e => { const q = e.getBoundingClientRect(); return { top: q.top, bottom: q.bottom, left: q.left, right: q.right, width: q.width, height: q.height }; };
      const cs = e => e ? getComputedStyle(e) : null;
      return {
        vw: innerWidth, vh: innerHeight, scrollW: document.documentElement.scrollWidth, scrollY: window.scrollY,
        vvW: window.visualViewport ? window.visualViewport.width : innerWidth,
        card: r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height } : null,
        evidence: (() => { const e = document.querySelector('.report-page .evidence-table'); if (!e) return null; const q = e.getBoundingClientRect(); return { left: q.left, right: q.right, width: q.width, scrollW: e.scrollWidth, clientW: e.clientWidth }; })(),
        sectionTop: sr ? sr.top : null, summaryBottom: summary ? summary.getBoundingClientRect().bottom : null,
        bodyScrollW: c ? c.scrollWidth : null, bodyClientW: c ? c.clientWidth : null,
        dims: [...(c?.querySelectorAll('.growth-dim') || [])].map(rect),
        scoreRect: score ? rect(score) : null, narrativeRect: narrative ? rect(narrative) : null,
        bodyCols: cs(c?.querySelector('.growth-body'))?.gridTemplateColumns || null, dimsCols: cs(c?.querySelector('.growth-dims'))?.gridTemplateColumns || null,
        cardBg: cs(c)?.backgroundColor || null, cardColor: cs(c)?.color || null, cardDisplay: cs(c)?.display || null, breakInside: cs(c)?.breakInside || null,
        leadColor: cs(c?.querySelector('.growth-lead'))?.color || null, boundaryColor: cs(c?.querySelector('.growth-boundary'))?.color || null,
        linksDisplay: cs(c?.querySelector('.growth-links'))?.display || null, dimDisplay: cs(dim)?.display || null, dimBg: cs(dim)?.backgroundColor || null, dimColor: cs(dim)?.color || null,
        summaryNextIsGrowth: !!(summary && summary.nextElementSibling && summary.nextElementSibling.matches('[data-growth-section]')),
        growthBeforeA: !!(c && aHead && (c.compareDocumentPosition(aHead) & Node.DOCUMENT_POSITION_FOLLOWING)),
        growthBeforeEvidence: !!(c && bHead && (c.compareDocumentPosition(bHead) & Node.DOCUMENT_POSITION_FOLLOWING)),
        statCards: [...document.querySelectorAll('.report-summary .stat-card')].map(x => x.textContent.replace(/\\s+/g, ' ').trim()),
        assessStat: document.querySelector('.report-summary .stat-assess')?.textContent.replace(/\\s+/g, ' ').trim() || null,
        nextTasks: [...document.querySelectorAll('.next-section .next-task')].map(a => ({ href: a.getAttribute('href'), text: a.textContent.replace(/\\s+/g, ' ').trim() })),
        actions: { print: document.querySelectorAll('[data-print]').length, export: document.querySelectorAll('[data-export]').length, reset: document.querySelectorAll('[data-reset]').length },
        growthButtons: c ? c.querySelectorAll('button').length : null,
        growthLinks: c ? [...c.querySelectorAll('a')].map(a => a.getAttribute('href')) : []
      };
    })())`));
  }

  async function derivePure(rec, track) {
    return j(await b.evaluate(`JSON.stringify(FMGrowthCard.derive(${JSON.stringify(rec)}, ${JSON.stringify(track)}, FMContent))`));
  }
  async function renderPure(rec, track) {
    return await b.evaluate(`FMGrowthCard.render(${JSON.stringify(rec)}, ${JSON.stringify(track)}, { content: FMContent })`);
  }

  /* ---------- 纯函数：空值、半卷、不写回、文案边界 ---------- */
  const nullDerive = await derivePure(null, 'h1');
  check('纯函数：null 记录不报错，判为空状态且无差值', nullDerive.status === 'empty' && nullDerive.delta === null && nullDerive.direction === 'none' && nullDerive.pre.total === 4 && nullDerive.post.total === 4);
  eq('纯函数：四维顺序固定为 对应与表示→性质与论证→变化与累积→建模与迁移', nullDerive.dimensions.map(d => d.label), ['对应与表示', '性质与论证', '变化与累积', '建模与迁移']);
  const nullHtml = await renderPure(null, 'h1');
  check('纯函数：空记录只给下一步邀请，不生成维度或差值', nullHtml.includes('还没有前后测记录') && nullHtml.includes('完成前测和后测后，这里会并排展示你的变化') && !nullHtml.includes('growth-dims') && !nullHtml.includes('growth-delta'));
  noOverclaim('空状态渲染', textOf(nullHtml));

  const partialPre = makeRecord({ pre: { answered: ['concept', 'property'], correct: ['concept'] }, post: null });
  const partialDerive = await derivePure(partialPre, 'h1');
  check('纯函数：仅前测答了两题不冒充完成卷', partialDerive.status === 'empty' && partialDerive.pre.answered === 2 && partialDerive.pre.done === false && partialDerive.pre.correct === 1 && partialDerive.delta === null);
  const partialHtml = await renderPure(partialPre, 'h1');
  check('纯函数：半卷状态温和说明进度，不展示分数变化', partialHtml.includes('自检还在路上。') && partialHtml.includes('前测已写下 2/4 题') && partialHtml.includes('后测尚未开始') && !partialHtml.includes('growth-delta') && !partialHtml.includes('前测 1/4'));
  noOverclaim('半卷渲染', textOf(partialHtml));

  const preWithPartialPost = makeRecord({ pre: ['concept'], post: { answered: ['change'], correct: ['change'] } });
  const prePartialDerive = await derivePure(preWithPartialPost, 'h1');
  check('纯函数：前测完成+后测半卷仍为仅前测，不计算差值', prePartialDerive.status === 'pre-only' && prePartialDerive.delta === null && prePartialDerive.post.answered === 1 && prePartialDerive.post.done === false);
  const prePartialHtml = await renderPure(preWithPartialPost, 'h1');
  check('纯函数：仅前测时如实说明后测已写几题、还差几题', prePartialHtml.includes('前测 1/4 已留下。') && prePartialHtml.includes('后测已写下 1/4 题，还差 3 题') && prePartialHtml.includes('完成后测后，这里会并排展示两次的变化') && !prePartialHtml.includes('growth-dims') && !prePartialHtml.includes('growth-delta'));
  noOverclaim('仅前测渲染', textOf(prePartialHtml));

  const onlyOneEmpty = makeRecord({ post: ['concept', 'property'] });
  const aloneDerive = await derivePure(onlyOneEmpty, 'h1');
  check('纯函数：仅后测时前后口径不混用', aloneDerive.status === 'post-only' && aloneDerive.pre.done === false && aloneDerive.post.correct === 2 && aloneDerive.delta === null);
  const aloneHtml = await renderPure(onlyOneEmpty, 'h1');
  check('纯函数：仅后测给补前测邀请，不编造前测分数', aloneHtml.includes('后测 2/4 已留下。') && aloneHtml.includes('完成前测后，这里会并排展示两次的变化') && aloneHtml.includes('href="#/assess/pre"') && !aloneHtml.includes('growth-dims') && !aloneHtml.includes('growth-delta'));

  const improveRec = makeRecord({ pre: ['concept'], post: ['concept', 'property', 'change'] });
  const improvePure = await derivePure(improveRec, 'h1');
  eq('纯函数：提高差值 +2，方向 up', [improvePure.status, improvePure.delta, improvePure.direction, improvePure.pre.correct, improvePure.post.correct], ['both', 2, 'up', 1, 3]);
  eq('纯函数：提高时逐维度变化与标签', improvePure.dimensions.map(d => [d.key, d.change, d.tag, d.preMark, d.postMark]), [
    ['concept', 'keep-right', '保持答对', 'right', 'right'],
    ['property', 'up', '这次答对', 'wrong', 'right'],
    ['change', 'up', '这次答对', 'wrong', 'right'],
    ['model', 'keep-miss', '仍有疑问', 'wrong', 'wrong']
  ]);
  const beforeMutate = JSON.stringify(improveRec);
  const improveHtml = await renderPure(improveRec, 'h1');
  check('纯函数：渲染是只读派生，不修改传入记录', JSON.stringify(improveRec) === beforeMutate);
  noOverclaim('提高文案', textOf(improveHtml));
  check('纯函数：提高文案只陈述答对题数变化，不推断因果', textOf(improveHtml).includes('前测 1/4 → 后测 3/4，这次多答对 2 题。') && !textOf(improveHtml).includes('证明了') && !textOf(improveHtml).includes('因为使用'));

  const sameRec = makeRecord({ pre: ['concept', 'property'], post: ['concept', 'property'] });
  const samePure = await derivePure(sameRec, 'h1');
  const sameHtml = await renderPure(sameRec, 'h1');
  const sameText = textOf(sameHtml);
  check('纯函数：持平为 delta 0 / same，不写成提高或下降', samePure.delta === 0 && samePure.direction === 'same' && samePure.dimensions.map(d => d.change).join(',') === 'keep-right,keep-right,keep-miss,keep-miss');
  check('纯函数：持平文案不把持平当退步或成功', sameText.includes('前测 2/4 → 后测 2/4，两次答对的一样多。') && sameText.includes('分数持平，不说明你原地踏步') && sameText.includes('回到报告 D/E 段') && !sameText.includes('多答对') && !sameText.includes('少答对'));
  noOverclaim('持平文案', sameText);

  const zeroRec = makeRecord({ pre: [], post: [] });
  const zeroHtml = await renderPure(zeroRec, 'h1');
  const zeroText = textOf(zeroHtml);
  check('纯函数：两份都 0/4 也温和、不制造“只差一点”', zeroText.includes('前测 0/4 → 后测 0/4，两次答对的一样多。') && zeroText.includes('不是能力判决') && !zeroText.includes('只差') && !zeroText.includes('满分'));
  noOverclaim('全错持平文案', zeroText);

  const downRec = makeRecord({ pre: ['concept', 'property', 'change', 'model'], post: ['concept'] });
  const downPure = await derivePure(downRec, 'h1');
  const downHtml = await renderPure(downRec, 'h1');
  const downText = textOf(downHtml);
  check('纯函数：下降为 delta -3 / down，逐维如实标记', downPure.delta === -3 && downPure.direction === 'down' && downPure.dimensions.map(d => d.change).join(',') === 'keep-right,down,down,down');
  check('纯函数：下降文案说明只是四题快照、不是能力判决，并指向 D/E 段', downText.includes('前测 4/4 → 后测 1/4，这次少答对 3 题。') && downText.includes('这只是四道题的快照，不是能力判决') && downText.includes('回到报告 D/E 段看理由与反思') && !downText.includes('多答对'));
  noOverclaim('下降文案', downText);

  const badRec = { schema: 'x', assessments: { pre: { answers: null }, post: 'oops' }, responses: [], reflections: null, trackId: 'uni' };
  let badDerive = null, badThrow = '';
  try { badDerive = await b.evaluate(`JSON.stringify(FMGrowthCard.derive(${JSON.stringify(badRec)}, 'h1', FMContent))`); } catch (e) { badThrow = String(e); }
  check('纯函数：畸形字段不抛错，退回温和空状态', !badThrow && !!badDerive && JSON.parse(badDerive).status === 'empty', badThrow);
  check('纯函数：记录原样未写入新字段（存储层无需迁移）', await b.evaluate(`(()=>{ const k='fm:record:v1'; const before=localStorage.getItem(k); FMGrowthCard.render(JSON.parse(before), 'h1'); return localStorage.getItem(k)===before; })()`));

  /* ---------- 实页 1：空记录 ---------- */
  {
    await writeRecord(base);
    const before = b.errors.length;
    await reload();
    await b.evaluate('window.scrollTo(0, 0)');
    await sleep(80);
    const c = await card(), L = await layout();
    check('空记录：卡片出现在 #/report', !!L.card);
    eq('空记录：状态 empty、方向 none', [c.status, c.direction, c.track], ['empty', 'none', 'h1']);
    check('空记录：标题与不排名徽标', c.title === '我的变化' && c.badge.includes('不排名') && c.badge.includes('只和自己比'));
    check('空记录：温和引导完成前后测，不编造变化', c.lead.includes('还没有前后测记录') && c.sub.includes('完成前测和后测后，这里会并排展示你的变化') && c.sub.includes('不排名') && !c.hasDims && c.delta === null && c.dims.length === 0);
    eq('空记录：只显示去完成前后测的入口', c.links.map(x => x.href), ['#/assess/pre', '#/assess/post']);
    check('空记录：边界声明完整可见', c.boundary === `边界说明：${boundary}`);
    noOverclaim('空记录页面', c.full);
    check('位置：紧接统计卡、位于 A 工坊掌握与 B 证据总览之前', L.summaryNextIsGrowth && L.growthBeforeA && L.growthBeforeEvidence);
    check('空记录：无控制台错误或资源失败', b.errors.length === before, b.errors.slice(before).join(' | '));
    check('既有统计：仍为五张统计卡，空记录显示尚未完成', L.statCards.length === 5 && L.statCards[0].includes('七幕情景进度') && L.statCards[4].includes('尚未完成'));
    check('既有下一步按钮未受影响：三条继续听戏入口仍在', L.nextTasks.length === 3 && L.nextTasks[0].href === '#/window/w1' && L.nextTasks[0].text.includes('继续听这一幕'));
    eq('既有操作按钮数量未变：打印 1 / 导出 2 / 重置 1', L.actions, { print: 1, export: 2, reset: 1 });
    check('成长卡只有链接、没有新增可截获事件的按钮', L.growthButtons === 0 && L.growthLinks.every(h => h.startsWith('#/')));
    await b.screenshot(path.join(shots, 'growth-empty.png'), { viewportOnly: true });
  }

  /* ---------- 实页 2：仅前测 ---------- */
  {
    const errorsBefore = await show(makeRecord({ pre: ['concept', 'property'], post: null }));
    const c = await card(), L = await layout();
    eq('仅前测：状态 pre-only、方向 none', [c.status, c.direction, c.deltaValue], ['pre-only', 'none', null]);
    check('仅前测：分数只展示前测，后测为待完成', c.scoreAria === '前测 2 / 4，后测待完成' && !c.hasDims);
    check('仅前测：主句如实给前测分数，邀请完成前测后才展示变化', c.lead === '前测 2/4 已留下。' && c.sub === '完成后测后，这里会并排展示两次的变化。');
    check('仅前测：CTA 指向未完成的后测', c.links.length === 1 && c.links[0].href === '#/assess/post' && c.links[0].text.includes('去完成后测'));
    check('仅前测：不显示差值、不推断变化', c.delta === null && !c.full.includes('多答对') && !c.full.includes('少答对'));
    noOverclaim('仅前测页面', c.full);
    check('仅前测：既有统计卡口径一致（前测 2 / 4 · 后测未完成）', L.statCards.length === 5 && L.assessStat.includes('2 / 4') && L.assessStat.includes('后测未完成'));
    await noNewErrors('仅前测页面', errorsBefore);
  }

  /* ---------- 实页 3：仅后测 ---------- */
  {
    const errorsBefore = await show(makeRecord({ pre: null, post: ['change', 'model'] }));
    const c = await card(), L = await layout();
    eq('仅后测：状态 post-only、方向 none', [c.status, c.direction, c.deltaValue], ['post-only', 'none', null]);
    check('仅后测：分数只展示后测，前测为待完成', c.scoreAria === '前测待完成，后测 2 / 4' && !c.hasDims);
    check('仅后测：邀请补前测，不编造前测分数', c.lead === '后测 2/4 已留下。' && c.sub === '完成前测后，这里会并排展示两次的变化。' && c.links.length === 1 && c.links[0].href === '#/assess/pre');
    check('仅后测：不显示差值', c.delta === null && !c.full.includes('多答对') && !c.full.includes('少答对') && !c.full.includes('前测 0/4'));
    noOverclaim('仅后测页面', c.full);
    check('仅后测：既有统计卡口径一致', L.statCards.length === 5 && L.assessStat.includes('前测未完成') && L.assessStat.includes('后测 2/4'));
    await noNewErrors('仅后测页面', errorsBefore);
  }

  /* ---------- 实页 4：两次都完成且提高（含反思与独立掌握语境） ---------- */
  let richLayout = null, richCard = null;
  {
    const rich = makeRecord({
      track: 'h1', pre: ['concept'], post: ['concept', 'property', 'change'], independent: 2,
      reflections: [['h1', 'w1', '我原来以为函数只是算数，后来发现图像也能说明变化。'], ['h1', 'w2', '我还想弄清楚斜率的正负怎样影响图像。'], ['review', 'w1', '这是另一条路径的反思，不应计入。']],
      otherIndependent: { track: 'review', count: 1 }
    });
    const errorsBefore = await show(rich);
    const c = await card(), L = await layout();
    richCard = c; richLayout = L;
    eq('提高：状态 both / up，记录路线 h1', [c.status, c.direction, c.track], ['both', 'up', 'h1']);
    check('提高：分数区并排展示前测 1/4 → 后测 3/4 与 +2 题', c.scoreAria === '前测 1 / 4，后测 3 / 4，多答对 2 题' && c.delta === '+2 题' && c.deltaValue === '2');
    check('提高：主句精确陈述“多答对 2 题”', c.lead === '前测 1/4 → 后测 3/4，这次多答对 2 题。');
    check('提高：副句只引导回看，不推断能力或因果', c.sub === '把两次回答并排放在一起，你会更清楚哪一处已经想通、哪一处还值得再看一眼。');
    eq('提高：四个维度逐题变化与标签正确', c.dims.map(d => [d.key, d.change, d.label, d.tag, d.marks]), [
      ['concept', 'keep-right', '对应与表示', '保持答对', ['✓', '✓']],
      ['property', 'up', '性质与论证', '这次答对', ['×', '✓']],
      ['change', 'up', '变化与累积', '这次答对', ['×', '✓']],
      ['model', 'keep-miss', '建模与迁移', '仍有疑问', ['×', '×']]
    ]);
    check('提高：维度标记带可读的无障碍说明', c.dims[0].markAria === '对应与表示：前测答对，后测答对' && c.dims[3].markAria === '建模与迁移：前测没答对，后测没答对');
    check('提高：给回看逐题入口并指向报告 D 段', c.links.map(x => x.href).join(',') === '#/assess/pre,#/assess/post' && c.links[0].text.includes('回看前测逐题') && c.links[1].text.includes('回看后测逐题') && c.linksNote === '完整说明见报告 D 段');
    check('提高：成长语境只数当前路径——独立掌握 2 项、反思 2 段', c.context === '在选做工坊里，你已经独立掌握 2 项，也写下 2 段反思。这些也是这次学习留下的真实痕迹。' && !c.context.includes('3 项') && !c.context.includes('3 段'));
    check('提高：边界声明始终显示', c.boundary === `边界说明：${boundary}`);
    noOverclaim('提高页面', c.full);
    check('提高：既有统计卡仍为五张且数值与记录一致', L.statCards.length === 5 && L.statCards[1].includes('2 项') && L.assessStat.includes('1 → 3') && L.assessStat.includes('变化 +2'));
    check('提高：既有下一步按钮仍为三条', L.nextTasks.length === 3 && L.nextTasks[0].href === '#/window/w1');
    check('提高：卡片紧接统计卡、位于 A 与 B 之前', L.summaryNextIsGrowth && L.growthBeforeA && L.growthBeforeEvidence);
    check('提高：1440×1000 下成长卡完整落在报告首屏', !!L.card && L.card.top >= 0 && L.card.bottom <= 1000 + 1 && L.card.top < 1000, L.card ? `top=${Math.round(L.card.top)} bottom=${Math.round(L.card.bottom)} vh=${L.vh}` : '');
    check('提高：桌面版为分数/叙事双栏与四维四列', L.bodyCols && L.bodyCols.trim().split(/\s+/).length === 2 && L.dimsCols && L.dimsCols.trim().split(/\s+/).length === 4, `body=${L.bodyCols} dims=${L.dimsCols}`);
    await noNewErrors('提高页面', errorsBefore);
    await b.screenshot(path.join(shots, 'growth.png'), { viewportOnly: true });
  }

  /* ---------- 实页 5：持平 ---------- */
  {
    const errorsBefore = await show(makeRecord({ pre: ['concept', 'property'], post: ['concept', 'property'] }));
    const c = await card(), L = await layout();
    eq('持平：状态 both / same，差值属性为 0', [c.status, c.direction, c.delta, c.deltaValue], ['both', 'same', '持平', '0']);
    check('持平：主句与副句温和解释，不把持平说成原地踏步', c.lead === '前测 2/4 → 后测 2/4，两次答对的一样多。' && c.sub.includes('分数持平，不说明你原地踏步') && c.sub.includes('回到报告 D/E 段'));
    eq('持平：维度标签如实区分保持答对与仍有疑问', c.dims.map(d => [d.key, d.change, d.tag]), [['concept', 'keep-right', '保持答对'], ['property', 'keep-right', '保持答对'], ['change', 'keep-miss', '仍有疑问'], ['model', 'keep-miss', '仍有疑问']]);
    check('持平：仍附边界声明，不出现提高/下降措辞', c.boundary === `边界说明：${boundary}` && !c.full.includes('多答对') && !c.full.includes('少答对'));
    noOverclaim('持平页面', c.full);
    check('持平：既有统计卡显示 2 → 2 与变化 +0', L.statCards.length === 5 && L.assessStat.includes('2 → 2') && L.assessStat.includes('变化 +0'));
    await noNewErrors('持平页面', errorsBefore);
  }

  /* ---------- 实页 6：下降 ---------- */
  {
    const errorsBefore = await show(makeRecord({ pre: ['concept', 'property', 'change', 'model'], post: ['concept'] }));
    const c = await card(), L = await layout();
    eq('下降：状态 both / down，差值 -3', [c.status, c.direction, c.delta, c.deltaValue], ['both', 'down', '-3 题', '-3']);
    check('下降：主句如实说少答对 3 题，不回避也不加码', c.lead === '前测 4/4 → 后测 1/4，这次少答对 3 题。');
    check('下降：副句给“四题快照、不是能力判决、回看 D/E 段”的落点', c.sub.includes('一次作答有起伏很常见') && c.sub.includes('这只是四道题的快照，不是能力判决') && c.sub.includes('回到报告 D/E 段看理由与反思') && c.boundary === `边界说明：${boundary}`);
    eq('下降：逐维标记为 保持答对 + 三个这次没答对', c.dims.map(d => [d.key, d.change, d.tag]), [['concept', 'keep-right', '保持答对'], ['property', 'down', '这次没答对'], ['change', 'down', '这次没答对'], ['model', 'down', '这次没答对']]);
    noOverclaim('下降页面', c.full);
    check('下降：既有统计卡仍显示 4 → 1 与变化 -3', L.statCards.length === 5 && L.assessStat.includes('4 → 1') && L.assessStat.includes('变化 -3'));
    await noNewErrors('下降页面', errorsBefore);
  }

  /* ---------- 实页 7：review 路线 ---------- */
  {
    const errorsBefore = await show(makeRecord({ track: 'review', pre: ['concept'], post: ['concept', 'property', 'change', 'model'] }));
    const c = await card(), L = await layout();
    eq('review 路线：卡片标注 track=review 且按本路线 1→4 计算', [c.track, c.status, c.direction, c.delta], ['review', 'both', 'up', '+3 题']);
    check('review 路线：主句与分数用本路线', c.lead === '前测 1/4 → 后测 4/4，这次多答对 3 题。' && c.scoreAria === '前测 1 / 4，后测 4 / 4，多答对 3 题');
    eq('review 路线：四个维度仍按固定顺序显示', c.dims.map(d => d.label), ['对应与表示', '性质与论证', '变化与累积', '建模与迁移']);
    check('review 路线：报告路线标记与卡片一致且统计用本路线', await b.evaluate("document.querySelector('.report-track')?.classList.contains('t-review')") && L.assessStat.includes('1 → 4'));
    check('review 路线：统计卡显示 1 → 4 与变化 +3', L.assessStat.includes('1 → 4') && L.assessStat.includes('变化 +3'));
    await noNewErrors('review 路线页面', errorsBefore);
  }

  /* ---------- 实页 8：uni 路线（题序不同 + 跨路线记录隔离） ---------- */
  {
    const uni = makeRecord({
      track: 'uni', pre: ['property', 'model'], post: ['change', 'model'],
      reflections: [['uni', 'w1', '前测时我只会看形式，现在我更愿意先画图。'], ['uni', 'w2', '我还想追问：变化率为什么会是函数？'], ['uni', 'w3', '   '], ['h1', 'w1', '高一另一条路径的反思。']],
      independent: 2, otherIndependent: { track: 'h1', count: 1 },
      strayAnswers: { 'h1-pre-1': { answer: 0, correct: true, at: FIXED }, 'h1-pre-2': { answer: 0, correct: true, at: FIXED }, 'h1-post-1': { answer: 0, correct: true, at: FIXED } }
    });
    const errorsBefore = await show(uni);
    const c = await card(), L = await layout();
    eq('uni 路线：卡片标注 track=uni，仍为 2→2 持平（不被混入的 h1 答案抬高）', [c.track, c.status, c.direction, c.delta], ['uni', 'both', 'same', '持平']);
    check('uni 路线（题序变化）：按维度而非题号归并答对变化', c.scoreAria === '前测 2 / 4，后测 2 / 4，两次答对的一样多' && c.lead === '前测 2/4 → 后测 2/4，两次答对的一样多。');
    eq('uni 路线：逐维变化与记录一致', c.dims.map(d => [d.key, d.change, d.tag, d.marks]), [
      ['concept', 'keep-miss', '仍有疑问', ['×', '×']],
      ['property', 'down', '这次没答对', ['✓', '×']],
      ['change', 'up', '这次答对', ['×', '✓']],
      ['model', 'keep-right', '保持答对', ['✓', '✓']]
    ]);
    check('uni 路线：语境只计 uni 的独立掌握 2 项与反思 2 段', c.context === '在选做工坊里，你已经独立掌握 2 项，也写下 2 段反思。这些也是这次学习留下的真实痕迹。' && !c.context.includes('3 项') && !c.context.includes('3 段'));
    check('uni 路线：既有统计卡只算本路线的前后测', L.assessStat.includes('2 → 2') && L.assessStat.includes('变化 +0'));
    check('uni 路线：报告路线标记与卡片一致均为 uni', c.track === 'uni' && await b.evaluate("document.querySelector('.report-track')?.classList.contains('t-uni')"));
    noOverclaim('uni 路线页面', c.full);
    await noNewErrors('uni 路线页面', errorsBefore);
  }

  /* ---------- 390px 移动端：单列且无横向溢出 ---------- */
  {
    const rich = makeRecord({
      track: 'h1', pre: ['concept'], post: ['concept', 'property', 'change'], independent: 2,
      reflections: [['h1', 'w1', '我原来以为函数只是算数，后来发现图像也能说明变化。'], ['h1', 'w2', '我还想弄清楚斜率的正负怎样影响图像。']]
    });
    const errorsBefore = await show(rich);
    await b.viewport(390, 844);
    // 视口切换后重新加载，让移动端布局视口（meta viewport）真正按 390px 生效。
    const mobileLoad = b.cdp.once('Page.loadEventFired');
    await b.cdp.send('Page.reload', { ignoreCache: true });
    await mobileLoad;
    await sleep(340);
    await b.evaluate('window.scrollTo(0, 0)');
    await sleep(80);
    const L = await layout(), c = await card();
    check('390px：移动端视口生效且页面无横向溢出', Math.abs(L.vw - 390) <= 1 && Math.abs(L.vvW - 390) <= 1 && L.scrollW <= 391, `scrollW=${L.scrollW} innerWidth=${L.vw} visualViewport=${L.vvW}`);
    check('390px：成长卡宽于内容但不超过视口，卡内无横向滚动', !!L.card && L.card.left >= -0.5 && L.card.right <= L.vw + 0.5 && L.bodyScrollW <= L.bodyClientW + 1, L.card ? `left=${L.card.left} right=${L.card.right}` : '');
    check('390px：报告既有的证据总览表也收起为窄屏宽度（不再撑破整页）', !!L.evidence && L.evidence.left >= 0 && L.evidence.right <= L.vw + 0.5 && L.evidence.scrollW <= L.evidence.clientW + 1, L.evidence ? `left=${Math.round(L.evidence.left)} right=${Math.round(L.evidence.right)} w=${Math.round(L.evidence.width)}` : 'missing');
    check('390px：分数与叙事改为上下单列', L.bodyCols && L.bodyCols.trim().split(/\s+/).length === 1 && !!L.scoreRect && !!L.narrativeRect && L.narrativeRect.top >= L.scoreRect.bottom - 1, `body=${L.bodyCols}`);
    check('390px：四个维度改为单列堆叠', L.dims.length === 4 && L.dims.every((d, i) => d.right <= L.vw + 0.5 && (i === 0 || d.top >= L.dims[i - 1].bottom - 1)), L.dims.map(d => `${Math.round(d.left)}–${Math.round(d.right)}`).join(' '));
    check('390px：卡片内容与边界声明仍在（未隐藏）', c.boundary === `边界说明：${boundary}` && c.lead === '前测 1/4 → 后测 3/4，这次多答对 2 题。' && c.dims.length === 4 && c.badge.includes('不排名'));
    noOverclaim('390px 页面', c.full);
    await b.evaluate(`(() => { const el = document.querySelector('[data-growth-section]'); const head = document.querySelector('.ot-head') || document.querySelector('.site-head'); const offset = (head ? head.getBoundingClientRect().height : 0) + 14; window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset), behavior: 'instant' }); })()`);
    await sleep(200);
    const afterScroll = await layout();
    check('390px：滚动定位后卡片仍未溢出', afterScroll.scrollW - afterScroll.vw <= 1 && afterScroll.card && afterScroll.card.left >= -0.5 && afterScroll.card.right <= afterScroll.vw + 0.5);
    await b.screenshot(path.join(shots, 'growth-mobile.png'), { viewportOnly: true });
    await noNewErrors('390px 页面', errorsBefore);
  }

  /* ---------- 打印 / 另存为 PDF：保留卡片、白底深字、隐藏交互 ---------- */
  {
    await b.viewport(794, 1123);
    await b.cdp.send('Emulation.setEmulatedMedia', { media: 'print' });
    await sleep(320);
    await b.evaluate(`(() => { const el = document.querySelector('[data-growth-section]'); window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 28), behavior: 'instant' }); })()`);
    await sleep(220);
    const L = await layout(), c = await card();
    check('打印：成长卡仍显示且未被裁出页面', L.cardDisplay !== 'none' && !!L.card && L.card.width > 100 && L.card.height > 100 && L.card.left >= -0.5 && L.card.right <= L.vw + 0.5, L.card ? `w=${Math.round(L.card.width)} h=${Math.round(L.card.height)} vw=${L.vw}` : '');
    check('打印：卡片改为白底深字', L.cardBg === 'rgb(255, 255, 255)' && L.cardColor === 'rgb(34, 34, 34)', `bg=${L.cardBg} color=${L.cardColor}`);
    check('打印：主句、边界声明、分数与维度改为可读深色文字', L.leadColor === 'rgb(17, 17, 17)' && L.boundaryColor === 'rgb(51, 51, 51)' && L.dimBg === 'rgb(255, 255, 255)' && L.dimColor === 'rgb(34, 34, 34)' && L.dimDisplay !== 'none', `lead=${L.leadColor} boundary=${L.boundaryColor} dimBg=${L.dimBg} dimColor=${L.dimColor}`);
    check('打印：交互链接隐藏，避免把按钮当作打印内容', L.linksDisplay === 'none' && c.links.length === 2 && c.dims.length === 4 && c.boundary === `边界说明：${boundary}`);
    check('打印：卡片设置 break-inside avoid，四个维度均可见', L.breakInside === 'avoid' && L.dims.length === 4 && L.dims.every(d => d.height > 20 && d.left >= -0.5 && d.right <= L.vw + 0.5), `breakInside=${L.breakInside}`);
    await b.screenshot(path.join(shots, 'growth-print.png'), { viewportOnly: true });
    await b.cdp.send('Emulation.setEmulatedMedia', { media: '' });
    await b.viewport(1440, 1000);
    await sleep(220);
  }

  /* ---------- 汇总 ---------- */
  check('全流程结束时浏览器错误记录为空', b.errors.length === 0, b.errors.join(' | '));
  check('截图产出 growth.png 且为有效 PNG', fs.existsSync(path.join(shots, 'growth.png')) && fs.statSync(path.join(shots, 'growth.png')).size > 20000);
  if (richLayout && richLayout.card) console.log(`INFO  首屏布局：统计卡底 ${Math.round(richLayout.summaryBottom)}px，成长卡 ${Math.round(richLayout.card.top)}–${Math.round(richLayout.card.bottom)}px（视口高 ${richLayout.vh}px）`);
} catch (e) {
  fail++;
  console.error('FATAL', e && e.stack || e);
} finally {
  await b.close();
  await new Promise(resolve => server.close(resolve));
  console.log(`\nARCS growth card: ${pass} passed, ${fail} failed`);
  if (fail > 0) process.exitCode = 1;
}
