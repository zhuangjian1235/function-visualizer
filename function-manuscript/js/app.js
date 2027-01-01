/* 《变化与对应》函数思想史稿 · 应用控制器（无构建、无依赖） */
(function () {
  'use strict';
  const C = window.FMContent;
  const S = window.FMStore;
  const root = document.getElementById('app');
  const WMAP = Object.fromEntries(C.WINDOWS.map(w => [w.id, w]));
  const TRACK_IDS = ['h1', 'review', 'uni'];
  const DIM_KEYS = ['concept', 'property', 'change', 'model', 'observe'];
  const CONCEPT_EDGES = [
    ['relation', 'domain'], ['relation', 'represent'], ['domain', 'represent'], ['represent', 'shape'], ['domain', 'shape'],
    ['shape', 'property'], ['represent', 'property'], ['property', 'change'], ['property', 'limit'], ['change', 'limit'],
    ['change', 'integral'], ['integral', 'property'], ['integral', 'model'], ['property', 'model'], ['history', 'relation'],
    ['history', 'model'], ['history', 'limit']
  ];
  let labHandle = null;
  let storyHandle = null;
  let currentRoute = null;
  let selectedConceptId = 'change';
  let toastTimer = null;
  let guideDialog = null;
  let guideKind = '';
  let guideLastFocus = null;

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function trackNow() { return C.TRACKS[S.get().trackId] || C.TRACKS.h1; }
  function fmtPct(n, d) { return d ? Math.round(n / d * 100) + '%' : '—'; }
  function nowISO() { return new Date().toISOString(); }
  function selfCheckLevels() { return Array.isArray(C.SELF_CHECK_LEVELS) ? C.SELF_CHECK_LEVELS : []; }
  function selfCheckLevel(id) { return selfCheckLevels().find(l => l.id === id) || null; }

  function applyPrefs() {
    const p = S.get().prefs || {};
    document.body.classList.toggle('reduce-motion', !!p.reduceMotion);
    document.body.classList.toggle('dyslexic', !!p.dyslexic);
  }
  function toast(msg, kind) {
    let t = document.getElementById('fm-toast');
    if (!t) { t = document.createElement('div'); t.id = 'fm-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.textContent = msg; t.dataset.kind = kind || 'info'; t.classList.add('is-show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('is-show'), 3400);
  }

  /* ---------- 学习证据计算（只统计当前路径的任务） ---------- */
  function tasksOf(trackId) {
    const out = [];
    C.WINDOWS.forEach((w, wi) => C.TASKS[w.id][trackId].forEach(t => out.push(Object.assign({}, t, { windowId: w.id, windowOrder: wi }))));
    return out;
  }
  function calcStats(trackId) {
    const rec = S.get(); const all = tasksOf(trackId);
    const dims = {};
    DIM_KEYS.forEach(k => { dims[k] = { total: 0, mastered: 0, independent: 0, supported: 0, unsolved: 0, unanswered: 0, attempts: 0, hints: 0 }; });
    let attempts = 0, hints = 0;
    all.forEach(t => {
      const d = dims[t.dimension], r = rec.responses[t.id];
      d.total++;
      if (!r) { d.unanswered++; return; }
      attempts += r.attempts.length; hints += r.hintsRevealed || 0;
      d.attempts += r.attempts.length; d.hints += r.hintsRevealed || 0;
      if (r.mastery === 'independent' || r.mastery === 'supported') { d.mastered++; d[r.mastery]++; }
      else if (r.attempts.length) d.unsolved++;
      else d.unanswered++;
    });
    const core = all.filter(t => t.dimension !== 'observe');
    const isMastered = t => { const r = rec.responses[t.id]; return !!(r && (r.mastery === 'independent' || r.mastery === 'supported')); };
    return {
      all, core, dims, attempts, hints,
      coreCount: core.length, coreMastered: core.filter(isMastered).length,
      independent: core.filter(t => rec.responses[t.id] && rec.responses[t.id].mastery === 'independent').length,
      supported: core.filter(t => rec.responses[t.id] && rec.responses[t.id].mastery === 'supported').length,
      unsolved: core.filter(t => rec.responses[t.id] && rec.responses[t.id].mastery === 'unsolved' && rec.responses[t.id].attempts.length > 0).length
    };
  }
  function masteryCounts(wid, trackId) {
    const tasks = C.TASKS[wid][trackId], rec = S.get();
    return { total: tasks.length, mastered: tasks.filter(t => { const r = rec.responses[t.id]; return r && (r.mastery === 'independent' || r.mastery === 'supported'); }).length };
  }
  function windowProgressText(wid, trackId) {
    const c = masteryCounts(wid, trackId), track = C.TRACKS[trackId];
    return track.observe.includes(wid) ? `观景直觉 · 已答对 ${c.mastered}/${c.total}（不计入核心掌握）` : `本窗核心掌握 ${c.mastered}/${c.total}`;
  }
  function refreshProgressDisplays() {
    const track = trackNow();
    document.querySelectorAll('[data-core-progress]').forEach(el => { el.textContent = `${storyDoneCount(track.id)}/7`; });
    document.querySelectorAll('[data-window-mastery]').forEach(el => {
      const wid = el.dataset.windowMastery; el.textContent = windowProgressText(wid, track.id);
      const c = masteryCounts(wid, track.id); el.classList.toggle('is-complete', c.total > 0 && c.mastered === c.total);
    });
    document.querySelectorAll('[data-window-step]').forEach(el => { const c = masteryCounts(el.dataset.windowStep, track.id); el.classList.toggle('is-complete', c.total > 0 && c.mastered === c.total); });
  }
  function hasAnyEvidence(trackId) {
    const rec = S.get(), st = calcStats(trackId);
    const refl = Object.keys(rec.reflections).some(k => k.startsWith(trackId + ':') && rec.reflections[k].trim().length > 0);
    const selfCheck = Object.keys(rec.reflectionSelfChecks || {}).some(k => k.startsWith(trackId + ':') && !!selfCheckLevel(rec.reflectionSelfChecks[k]));
    const ass = ['pre', 'post'].some(k => Object.keys(rec.assessments[k].answers).some(id => id.startsWith(trackId + '-')));
    const story = C.WINDOWS.some(w => { const s = rec.story && rec.story[trackId + ':' + w.id]; return !!(s && (s.done || Number(s.step) > 0)); });
    return st.attempts > 0 || st.hints > 0 || refl || selfCheck || ass || story;
  }
  function storyDoneCount(trackId) { return window.FMStoryApp ? window.FMStoryApp.doneCount(trackId) : 0; }
  function hasLearningProgress(rec) {
    if (!rec) return false;
    if (rec.started || rec.currentWindowId !== 'w1' || String(rec.notes || '').trim()) return true;
    return ['responses', 'reflections', 'reflectionSelfChecks', 'labs', 'predictions', 'story'].some(k => Object.keys(rec[k] || {}).length > 0)
      || ['pre', 'post'].some(k => { const a = rec.assessments && rec.assessments[k]; return !!(a && (a.completedAt || Object.keys(a.answers || {}).length)); });
  }
  function resetProgressButton(rec) {
    const disabled = !hasLearningProgress(rec);
    return `<button class="ot-reset" type="button" data-reset-progress ${disabled ? 'disabled' : ''} title="${disabled ? '暂无学习进度' : '重置全部学习进度'}" aria-label="重置全部学习进度"><span aria-hidden="true">↺</span><span class="ot-reset-long">重置进度</span><span class="ot-reset-short">重置</span></button>`;
  }
  function refreshResetButton() {
    document.querySelectorAll('[data-reset-progress]').forEach(b => {
      const disabled = !hasLearningProgress(S.get());
      b.disabled = disabled;
      b.title = disabled ? '暂无学习进度' : '重置全部学习进度';
    });
  }
  function resetLearningProgress() {
    if (!window.confirm('确定重置全部学习进度吗？七幕进度、作答、前后测、反思与自评、笔记、学习体验回声都会清空，并从封面重新选择路线。阅读偏好会保留；建议先导出备份。此操作不可撤销。')) return;
    const prefs = Object.assign({ reduceMotion: false, dyslexic: false }, S.get().prefs || {});
    S.resetAll(); S.update(r => { r.prefs = prefs; }); applyPrefs();
    selectedConceptId = 'change';
    if (location.hash === '#/' || location.hash === '') renderRoute(); else location.hash = '#/';
    toast('学习进度已重置，已从封面重新开始。阅读偏好已保留。', 'info');
  }

  /* ---------- 顶栏与页脚 ---------- */
  function guideLaunchers() {
    return `<div class="ot-guide-actions" role="group" aria-label="工具箱与指南入口">
        <a class="ot-guide-btn ot-toolbox-link" href="toolbox.html" target="_blank" rel="noopener" aria-label="打开原函数工具箱（在新标签页）" title="打开原函数工具箱（新标签页，完整体验原函数实验室）">原函数工具箱</a>
        <button class="ot-guide-btn" type="button" data-guide-open="learn" aria-haspopup="dialog" title="打开学习指南">学习指南</button>
        <button class="ot-guide-btn" type="button" data-guide-open="teacher" aria-haspopup="dialog" title="打开教师指南">教师指南</button>
      </div>`;
  }
  function topbar(route) {
    const track = trackNow(), rec = S.get();
    const done = storyDoneCount(track.id);
    const active = route.nav || route.name;
    const nav = [
      ['home', '#/', '封面'],
      ['window', '#/window/' + rec.currentWindowId, '七幕'],
      ['map', '#/map', '概念图谱'],
      ['report', '#/report', '证据册']
    ];
    const nowAria = `当前路线：${track.name}，已走完 ${done} 幕，共 7 幕 · 回到封面切换路线`;
    return `<header class="ot-head"><div class="ot-head-inner">
        <a class="ot-brand" href="#/" aria-label="函数思想史稿 · 返回封面"><span class="ot-brand-mark" aria-hidden="true">ƒ</span><span class="ot-brand-copy"><strong>函数思想史稿</strong><small>A STORY OF CHANGE &amp; CORRESPONDENCE</small></span></a>
        <nav class="ot-mainnav" aria-label="主导航">${nav.map(([k, href, label]) => `<a class="${active === k ? 'is-here' : ''}" href="${href}" ${active === k ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
        ${guideLaunchers()}
        <a class="ot-now" data-track="${track.id}" href="#/" aria-label="${esc(nowAria)}"><span class="ot-now-dot" aria-hidden="true"></span><span class="ot-now-label">${esc(track.name)}</span><span class="ot-now-prog" data-core-progress aria-label="七幕进度">${done}/7</span></a>
        ${resetProgressButton(rec)}
      </div></header>`;
  }
  function footer() {
    return `<footer class="ot-footer"><div class="ot-footer-inner">
        <div class="ot-footer-brand"><span class="ot-brand-mark" aria-hidden="true">ƒ</span><div><strong>函数思想史稿</strong><p>把函数放回它出现的问题里：七个历史情景，配上对白、动画和可选的练习。</p></div></div>
        <nav class="ot-footer-links" aria-label="页脚导航"><a href="#/">封面与路径</a><a href="#/map">概念图谱</a><a href="#/report">学习证据册</a><a href="#/guide" data-guide-open="teacher">教师指南</a><a href="docs/function-learning-guide-v${esc(C.VERSION)}.pdf" target="_blank" rel="noopener" data-guide-open="learn">学习指南</a><a href="#/assess/pre">前测</a><a href="#/assess/post">后测</a></nav>
      </div><div class="ot-footer-base"><span>参照《普通高中数学课程标准（2017 年版 2025 年修订）》函数主题</span><span>教学原型 v${esc(C.VERSION)} · 离线运行 · 记录只存在本机</span></div></footer>`;
  }

  /* ---------- 封面 · 入戏 ---------- */
  const HOME_TRACK_COPY = {
    h1: {
      tagline: '先把“对应”看清楚',
      description: '从变量之间的依赖关系学起，再走到两个实数集合之间的对应。用解析式、表格和图象读函数，打牢定义域、值域、单调性、最值与分段函数的基础。',
      goals: [
        '能在具体情境和集合对应两种眼光下判断一个对应是不是函数，并说清定义域和值域。',
        '会从解析式、表格和图象里读出单调性、最值、奇偶性与分段信息，也能用代数运算验证性质。',
        '能在简单的现实问题里选变量、写函数模型，再回到问题里解释结果。',
        '知道导数和积分的直观意义，先建立“变化”和“累积”的印象。这里的观景幕不考导数计算和 ε–δ。'
      ],
      route: '重点读第 1、2、4、5、7 幕。第 3、6 幕是观景幕：看画境和对白，留下变化与累积的直觉，不考导数计算与 ε–δ。'
    },
    review: {
      tagline: '用变化率把函数的性质串起来',
      description: '先快速找回函数概念、表示与性质，再把导数作为主线：从平均变化率走到瞬时变化率，用导数解释单调、极值和最优化。',
      goals: [
        '把函数看作对应关系，在定义域、分段、单调性、奇偶性与周期性之间建立联系。',
        '从平均变化率走到瞬时变化率，理解导数的定义、几何意义和符号表示。',
        '会用导数判断单调性、求极值与最值，处理切线和优化模型，并说明模型在什么范围内适用。',
        '分清极限、连续与可导，知道定积分与微积分基本定理分别在说什么。'
      ],
      route: '七幕都值得读：第 1、2、4、5 幕用来快速唤醒；第 3、6 幕补上导数与极限；第 7 幕用模型检验自己是不是真的会用了。'
    },
    uni: {
      tagline: '把“无限接近”说清楚',
      description: '借历史争论和可视实验，走进函数极限的 ε–δ 定义，讨论连续、可导、中值定理、定积分与微积分基本定理。',
      goals: [
        '分清关系、函数、定义域、陪域和值域，知道解析式只是函数的一种表示。',
        '会用 ε–δ 语言表述并检验函数极限，分清连续与可导。',
        '把导数看成局部线性化，把中值定理看成平均变化率与瞬时变化率之间的桥。',
        '从分割、近似、求和到取极限，理解定积分，并用微积分基本定理连接累积与变化率。'
      ],
      route: '七幕全读。第 1、2、4、5 幕用于辨析，第 3 幕为导数和积分热身，第 6、7 幕是重点，涉及 ε–δ、累积与模型评价。'
    }
  };
  const HOME_EPISODE_BLURB = {
    w1: '一块平方表，让“一个输入对应一个输出”第一次变得可靠。',
    w2: '把方程画成曲线，再从曲线的形状反过来读出方程的信息。',
    w3: '割线越来越靠近切线，斜率从“平均”走向“瞬时”。',
    w4: '“函数”有了名字。欧拉和伯努利争论的是：怎样的一条曲线才算函数？',
    w5: '温度变化未必听一条公式的话。函数能不能不靠解析式来定义？',
    w6: '极限只看趋近的方向，连续要求接得上，可导还要求变化率有确定的趋向。',
    w7: '选变量、写定义域、建模型、做检验。最后一步，是回到现实里看答案是否说得通。'
  };

  function homeTopbar(rec) {
    const track = trackNow();
    const done = storyDoneCount(track.id);
    const curW = WMAP[rec.currentWindowId] || WMAP.w1;
    const nav = [['windows', '#windows', '七幕', true], ['map', '#/map', '概念图谱', false], ['report', '#/report', '证据册', false]];
    const nowHref = rec.started ? '#/window/' + rec.currentWindowId : '#paths';
    const nowLabel = !rec.started ? '七幕待启' : done >= 7 ? '七幕已走完' : track.name;
    const nowAria = !rec.started ? '七幕待启 · 前往选择学习路线' : `当前路线：${track.name}，已走完 ${done} 幕，共 7 幕 · 继续第 ${curW.num} 幕`;
    return `<header class="ot-head"><div class="ot-head-inner">
        <a class="ot-brand" href="#/" aria-label="函数思想史稿 · 回到首页"><span class="ot-brand-mark" aria-hidden="true">ƒ</span><span class="ot-brand-copy"><strong>函数思想史稿</strong><small>A STORY OF CHANGE &amp; CORRESPONDENCE</small></span></a>
        <nav class="ot-mainnav" aria-label="主导航">${nav.map(([key, href, label, here]) => `<a class="${here ? 'is-here' : ''}" href="${href}" ${here ? 'data-scroll-to="windows" aria-current="location"' : ''}>${label}</a>`).join('')}</nav>
        ${guideLaunchers()}
        <a class="ot-now" data-track="${track.id}" href="${nowHref}" ${rec.started ? '' : 'data-scroll-to="paths"'} aria-label="${esc(nowAria)}"><span class="ot-now-dot" aria-hidden="true"></span><span class="ot-now-label">${esc(nowLabel)}</span><span class="ot-now-prog" data-core-progress ${rec.started ? '' : 'hidden'}>${done}/7</span></a>
        ${resetProgressButton(rec)}
      </div></header>`;
  }

  function homeFooter() {
    return `<footer class="ot-footer"><div class="ot-footer-inner">
        <div class="ot-footer-brand"><span class="ot-brand-mark" aria-hidden="true">ƒ</span><div><strong>函数思想史稿</strong><p>把函数放回它出现的问题里：七个历史情景，配上对白、动画和可选的练习。</p></div></div>
        <nav class="ot-footer-links" aria-label="页脚导航"><a href="#paths" data-scroll-to="paths">学习路线</a><a href="#windows" data-scroll-to="windows">七幕戏单</a><a href="#/map">概念图谱</a><a href="#/report">学习证据册</a><a href="#/guide" data-guide-open="teacher">教师指南</a><a href="docs/function-learning-guide-v${esc(C.VERSION)}.pdf" target="_blank" rel="noopener" data-guide-open="learn">学习指南</a><a href="#/assess/pre">前测</a><a href="#/assess/post">后测</a></nav>
      </div><div class="ot-footer-base"><span>参照《普通高中数学课程标准（2017 年版 2025 年修订）》函数主题</span><span>教学原型 v${esc(C.VERSION)} · 离线运行 · 记录只存在本机</span></div></footer>`;
  }

  function renderHome() {
    const rec = S.get(), track = trackNow(), curW = WMAP[rec.currentWindowId] || WMAP.w1;
    const done = storyDoneCount(track.id);
    const continueLabel = done >= 7 ? `回看第 ${curW.num} 幕` : `继续读第 ${curW.num} 幕`;
    const eps = (window.FMStory && window.FMStory.EPISODES) || {};
    const epTitle = w => (eps[w.id] || {}).title || w.title;
    const programme = C.WINDOWS.map(w => {
      const state = rec.story && rec.story[track.id + ':' + w.id];
      const isDone = !!(rec.started && state && state.done);
      const isCurrent = w.id === rec.currentWindowId;
      return `<li class="${isCurrent ? 'is-current' : ''}${isDone ? ' is-done' : ''}"><a class="ot-prog-link" href="#/window/${w.id}" ${isCurrent ? 'aria-current="step"' : ''}><span class="ot-prog-num">${esc(w.num)}</span><span>${esc(epTitle(w))}</span><span class="ot-prog-go" aria-hidden="true">→</span></a></li>`;
    }).join('');
    const cards = TRACK_IDS.map(id => {
      const t = C.TRACKS[id], copy = HOME_TRACK_COPY[id], isCurrent = rec.started && rec.trackId === id;
      const pathDone = storyDoneCount(id);
      let progress = '';
      if (isCurrent) progress = `<span>已走完 ${pathDone}/7 幕</span>`;
      else if (pathDone > 0) progress = `<span>已读 ${pathDone}/7 幕</span>`;
      const btnLabel = isCurrent ? '继续这条路线' : rec.started ? '换到这条路线' : '沿这条路线入场';
      return `<article class="ot-track${isCurrent ? ' is-current' : ''}" data-track="${id}">
        <div class="ot-track-top"><span class="ot-track-num" aria-hidden="true">${esc(t.number)}</span>${isCurrent ? '<span class="ot-track-current">当前路线</span>' : ''}</div>
        <p class="ot-track-badge">${esc(t.badge)}</p><h3>${esc(t.name)}</h3><p class="ot-track-tagline">${esc(copy.tagline)}</p><p class="ot-track-desc">${esc(copy.description)}</p>
        <ul class="ot-track-goals">${copy.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul>
        <div class="ot-track-meta"><span>${esc(t.duration)}</span>${progress}</div>
        <p class="ot-track-route"><b>路线</b>${esc(copy.route)}</p>
        <button class="ot-track-btn${isCurrent ? ' is-current' : ''}" type="button" data-select-track="${id}">${btnLabel} <span aria-hidden="true">→</span></button>
      </article>`;
    }).join('');
    const roster = C.WINDOWS.map(w => {
      const observed = track.observe.includes(w.id);
      return `<a class="ot-episode" href="#/window/${w.id}">
        <span class="ot-episode-num" aria-hidden="true">${esc(w.num)}</span>
        <div class="ot-episode-body"><p class="ot-episode-era">${esc(w.shortEra)}<i aria-hidden="true">·</i>${esc(w.era)}</p><h3 class="ot-episode-title">${esc(epTitle(w))}${observed ? '<span class="ot-episode-flag">观景幕</span>' : ''}</h3><p class="ot-episode-blurb">${esc(HOME_EPISODE_BLURB[w.id] || '')}</p><p class="ot-episode-focus"><b>${esc(track.name)} · 这一幕看什么</b>${esc(w.focus[track.id])}</p></div>
        <span class="ot-episode-go" aria-hidden="true">↗</span>
      </a>`;
    }).join('');
    const primaryHref = rec.started ? '#/window/' + rec.currentWindowId : '#paths';
    const primaryAttr = rec.started ? '' : 'data-scroll-to="paths"';
    const primaryLabel = rec.started ? continueLabel : '挑一条路线，开始第一幕';
    const secondary = rec.started
      ? '<a class="ot-link" href="#paths" data-scroll-to="paths">换一条路线 <span aria-hidden="true">↓</span></a>'
      : '<a class="ot-link" href="#/guide" data-guide-open="teacher">先读教师指南 <span aria-hidden="true">↗</span></a>';
    const returning = rec.started ? `<div class="ot-returning"><div class="ot-returning-inner">
        <div><p class="ot-returning-kicker">上次读到</p><p class="ot-returning-title">${esc(track.name)}<span class="ot-sep" aria-hidden="true">/</span>第 ${esc(curW.num)} 幕 · ${esc(epTitle(curW))}</p></div>
        <div class="ot-returning-actions"><span>已走完 <b>${done}/7</b> 幕</span><a href="#/window/${rec.currentWindowId}">${continueLabel} <span aria-hidden="true">→</span></a><a href="#/report">学习证据册</a></div>
      </div></div>` : '';
    const closingTitle = !rec.started ? '挑一条路线，先听第一句话。' : done >= 7 ? '七幕走完了，回过头再看一眼。' : '故事停在半途，下一句还在等你。';
    const closingLead = !rec.started ? '不用先准备什么。从第一幕开始，听人物把问题说出来，再看图怎样随讲述变化。' : done >= 7 ? '可以回看任意一幕，也可以到学习证据册里，看自己这一路留下了什么。' : '不用从头来。回到刚才那一幕，从上一句对白接着说。';
    const closingKicker = done >= 7 ? '回望' : '开场';
    const closingActions = rec.started
      ? `<a class="ot-btn ot-btn-primary" href="#/window/${rec.currentWindowId}">${primaryLabel} <span aria-hidden="true">→</span></a>${done >= 7 ? '<a class="ot-link" href="#/report">打开学习证据册 <span aria-hidden="true">↗</span></a>' : '<a class="ot-link" href="#paths" data-scroll-to="paths">换一条路线 <span aria-hidden="true">↑</span></a>'}`
      : '<a class="ot-btn ot-btn-primary" href="#paths" data-scroll-to="paths">挑一条路线 <span aria-hidden="true">↓</span></a><a class="ot-link" href="#/guide" data-guide-open="teacher">先读教师指南 <span aria-hidden="true">↗</span></a>';
    return `<div class="home-theatre">` + homeTopbar(rec) + `<main id="main-content" tabindex="-1" class="ot-main">
      <section class="ot-hero" aria-labelledby="ot-title">
        <div class="ot-scene" data-home-scene aria-hidden="true"></div><div class="ot-wash" aria-hidden="true"></div><div class="ot-frame" aria-hidden="true"></div>
        <div class="ot-hero-inner">
          <div class="ot-hero-copy">
            <p class="ot-prelude">数学史情景学习剧场<span class="ot-prelude-time">约公元前 1800 年 — 今天</span></p>
            <h1 id="ot-title">函数<br>登场<span class="ot-period">。</span></h1>
            <p class="ot-lead">从尼普尔书吏的一块平方表，到笛卡尔的书房、牛顿的切线，再到今天的城市与田野。七幕数学史情景，先听人物把问题说出来，再看图象怎样随讲述变化。函数，就是这样从一条公式，慢慢长成描述变化与对应的数学语言。</p>
            <div class="ot-actions"><a class="ot-btn ot-btn-primary" href="${primaryHref}" ${primaryAttr}>${primaryLabel} <span aria-hidden="true">→</span></a>${secondary}</div>
            <div class="ot-gates"><span class="ot-gates-label">入场可选</span><span>高一新学</span><span>高二高三复习</span><span>大学衔接</span></div>
          </div>
          <aside class="ot-programme" aria-label="七幕戏单">
            <div class="ot-programme-head"><strong>本季戏单</strong><small>PROGRAMME · 01—07</small></div>
            <ol>${programme}</ol>
            <div class="ot-programme-foot"><span>${rec.started ? `已走完 ${done}/7 幕` : '三条路线，按需选一条'}</span><a href="${rec.started ? '#/window/' + rec.currentWindowId : '#paths'}" ${rec.started ? '' : 'data-scroll-to="paths"'}>${rec.started ? continueLabel + ' →' : '挑一条入场 →'}</a></div>
          </aside>
        </div>
        <div class="ot-hero-foot"><span>单幕对白与动画约 6–10 分钟<span class="ot-foot-dot">·</span>可暂停<span class="ot-foot-dot">·</span>可重看<span class="ot-foot-dot">·</span>离线可用</span><span>沿着历史里的问题，看函数概念怎样长出来</span></div>
      </section>
      ${returning}
      <section class="ot-section" id="paths" aria-labelledby="ot-paths-title">
        <div class="ot-section-head"><div><p class="ot-kicker"><span>01</span> / 入场路线</p><h2 id="ot-paths-title">三条路线，同一套七幕</h2></div><p class="ot-section-side">三条路线共用七幕戏单，每幕的观看重点、讲解深度和练习要求不同。按自己现在最接近的学习进度选一条。中途也可以换；原来的作答还留在本机，只是证据册会按当前路线统计。</p></div>
        <div class="ot-tracks">${cards}</div>
        <p class="ot-paths-note">前后测是选做的，不计入掌握率。可以在走完路线前后，到「证据册」里完成。</p>
      </section>
      <section class="ot-section" id="windows" aria-labelledby="ot-windows-title">
        <div class="ot-section-head"><div><p class="ot-kicker"><span>02</span> / 七幕戏单</p><h2 id="ot-windows-title">七个历史问题，把函数一步步问清楚</h2></div><p class="ot-section-side">下面按「${esc(track.name)}」的视角列出每一幕的看点；换一条路线，看点也会跟着变。点开幕名就能入场——先读对白、看随讲动画，想练再去幕后工坊。</p></div>
        <div class="ot-roster">${roster}</div>
      </section>
      <section class="ot-section" id="how" aria-labelledby="ot-method-title">
        <div class="ot-section-head"><div><p class="ot-kicker"><span>03</span> / 这样学</p><h2 id="ot-method-title">先入景，再动手，最后自己说一遍</h2></div><p class="ot-section-side">每一幕都按同一个节奏展开。听人物把问题问出来，在对白里看图象变化，在转折处做一次判断，再用落幕卡收束。练习放在故事之后，需要时再打开。</p></div>
        <div class="ot-methods">
          <article class="ot-method"><span class="ot-method-num" aria-hidden="true">01</span><h3>先听他们为什么争</h3><p>每幕都有具体的年代、地点和人物。先读对白，碰到分歧就选一个最接近自己想法的回应。选错不扣分，可以改选，也可以先跳过。先有问题，后面的定义才有落脚处。</p><span class="ot-method-tag">情境认知 · 先备知识</span></article>
          <article class="ot-method"><span class="ot-method-num" aria-hidden="true">02</span><h3>说到哪里，图就变到哪里</h3><p>抛物线随参数平移，割线向切线靠拢，面积被越分越细。动画嵌在对白中间，由讲述带出来；可以暂停，也可以拖回任意节点重看。它不计分，也不会拦着情节往下走。</p><span class="ot-method-tag">多重表征 · 双重编码</span></article>
          <article class="ot-method"><span class="ot-method-num" aria-hidden="true">03</span><h3>落幕时，试着自己说一遍</h3><p>每幕结束都有一张卡，把刚才看到、听到的收成几句话。还想练，就展开幕后的工坊：实验、分层任务、提示和反思都在那里。它们记录掌握情况，但不影响你看完七幕。</p><span class="ot-method-tag">即时反馈 · 精加工 · 元认知</span></article>
        </div>
        <p class="ot-method-note">这套设计参照行为主义与认知主义：用小步提问、即时反馈和可重试的练习，配合历史情景、多种表示与反思。故事和动画帮助理解，但不能替代学生自己说清理由。</p>
      </section>
      <section class="ot-closing" aria-labelledby="ot-closing-title">
        <div class="ot-closing-inner"><div class="ot-closing-copy"><p class="ot-kicker"><span>04</span> / ${closingKicker}</p><h2 id="ot-closing-title">${closingTitle}</h2><p>${closingLead}</p></div><div class="ot-closing-actions">${closingActions}</div></div>
      </section>
    </main>` + homeFooter() + `</div>`;
  }
  function bindHome() {
    root.querySelectorAll('[data-select-track]').forEach(btn => btn.addEventListener('click', () => selectTrack(btn.dataset.selectTrack)));
    root.querySelectorAll('[data-scroll-to]').forEach(a => a.addEventListener('click', ev => {
      ev.preventDefault(); const target = document.getElementById(a.dataset.scrollTo);
      if (target) target.scrollIntoView({ behavior: S.get().prefs.reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }));
  }
  function selectTrack(id) {
    const t = C.TRACKS[id]; if (!t) return;
    const rec = S.get();
    if (rec.trackId !== id && hasAnyEvidence(rec.trackId)) {
      const old = C.TRACKS[rec.trackId].name;
      if (!window.confirm(`从「${old}」切换到「${t.name}」后，证据册只统计新路径；原有记录仍保存在本机，可先导出备份。继续切换吗？`)) return;
    }
    if (rec.trackId === id && rec.started) { location.hash = '#/window/' + rec.currentWindowId; return; }
    S.update(r => { r.trackId = id; if (r.currentWindowId !== 'w1' || rec.trackId !== id) r.currentWindowId = 'w1'; r.started = true; });
    location.hash = '#/window/w1';
  }

  /* ---------- 单窗 ---------- */
  function predictionChoice(trackId, wid) {
    const rec = S.get();
    rec.predictions = rec.predictions || {};
    const own = rec.predictions[trackId + ':' + wid];
    if (typeof own === 'number' && own >= 0) return own;
    // 兼容旧版本记录：旧版预测只保存在 labs[wid] 中，且未区分路径。
    if (rec.trackId === trackId && rec.labs[wid] && typeof rec.labs[wid].predChoice === 'number') return rec.labs[wid].predChoice;
    return null;
  }
  function predictionHtml(w, track, pred) {
    const chosen = predictionChoice(track.id, w.id);
    const answered = chosen !== null && chosen < pred.options.length;
    return `<div class="prediction-head"><span class="predict-kicker">入景预测 · 不计分</span><h3>先想一想，再打开实验：你猜会发生什么？</h3></div>
      <p class="prediction-prompt">${esc(pred.prompt)}</p>
      <div class="predict-options">${pred.options.map((o, i) => `<button class="predict-option ${answered && i === pred.answer ? 'is-answer' : ''} ${answered && i === chosen && chosen !== pred.answer ? 'is-miss' : ''}" type="button" data-pred-idx="${i}" ${answered ? 'aria-pressed="' + (i === chosen) + '"' : ''}><span class="predict-letter">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      ${answered ? `<div class="predict-feedback ${chosen === pred.answer ? 'is-correct' : 'is-wrong'}" role="status" tabindex="-1" data-predict-feedback><b>${chosen === pred.answer ? '你的预测与数学上的判断一致。' : '这是一个值得检验的直觉——预测不是考试。'}</b><span>${esc(pred.explain || '带着你的判断去下面的实验里找证据，再回来对照。')}</span></div>` : `<p class="predict-note">选一个你最认同的答案；选完可以修改，预测不影响任务掌握记录。也建议先预测，再操作实验。</p>`}`;
  }
  function bindPrediction(w, track, pred, panel) {
    panel.querySelectorAll('[data-pred-idx]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.predIdx);
      S.update(r => {
        r.predictions = r.predictions || {};
        r.predictions[track.id + ':' + w.id] = i;
        const st = r.labs[w.id] || {}; st.predChoice = i; r.labs[w.id] = st;
      });
      panel.innerHTML = predictionHtml(w, track, pred); bindPrediction(w, track, pred, panel);
      const next = panel.querySelector(`[data-pred-idx="${i}"]`);
      if (next) next.focus({ preventScroll: true });
    }));
  }
  function taskCardHtml(task, res) {
    const mastered = res && (res.mastery === 'independent' || res.mastery === 'supported');
    const locked = !!mastered;
    const attempts = res ? res.attempts : [];
    const last = attempts.length ? attempts[attempts.length - 1] : null;
    const lastWrong = !locked && last && !last.correct;
    const shown = res ? res.hintsRevealed || 0 : 0;
    const lastAns = last ? last.answer : null;
    const dim = C.DIMENSIONS[task.dimension];
    let inputHtml = '';
    if (task.type === 'single' || task.type === 'multi') {
      inputHtml = `<div class="task-options" role="group" aria-label="选项">${task.options.map((o, i) => {
        const sel = task.type === 'single' ? lastAns === i : Array.isArray(lastAns) && lastAns.includes(i);
        return `<label class="option-item ${sel ? 'is-selected' : ''}"><input type="${task.type === 'single' ? 'radio' : 'checkbox'}" name="ans-${task.id}" value="${i}" ${sel ? 'checked' : ''} ${locked ? 'disabled' : ''}><span class="option-mark" aria-hidden="true"></span><span class="option-text">${esc(o)}</span></label>`;
      }).join('')}</div>`;
    } else {
      inputHtml = `<div class="numeric-row"><label class="sr-only" for="num-${task.id}">填写数值答案</label><input class="numeric-input" id="num-${task.id}" data-numeric-input type="text" inputmode="decimal" autocomplete="off" placeholder="${esc(task.placeholder || '填写一个数')}" value="${lastAns !== null && lastAns !== undefined ? esc(lastAns) : ''}" ${locked ? 'disabled' : ''}></div>`;
    }
    const status = locked ? (res.mastery === 'independent' ? '独立掌握' : '支持下掌握') : lastWrong ? '再试一次' : '待作答';
    const statusClass = locked ? res.mastery : lastWrong ? 'retry' : 'pending';
    let feedback = '';
    if (locked) feedback = `<div class="task-feedback is-correct" role="status" tabindex="-1" data-task-feedback><span class="fb-icon" aria-hidden="true">✓</span><div><b>${res.mastery === 'independent' ? '答对了 · 独立掌握' : '答对了 · 支持下掌握'}</b><p>${res.mastery === 'independent' ? '首次提交即正确，而且没有使用提示。' : '你在尝试、提示或订正的支持下完成了这道题。把理由说清楚，比“记住答案”更重要。'} ${esc(task.explain)}</p></div></div>`;
    else if (lastWrong) feedback = `<div class="task-feedback is-wrong" role="status" tabindex="-1" data-task-feedback><span class="fb-icon" aria-hidden="true">↻</span><div><b>这次还不对，先抓住这条线索。</b><p>${esc((task.hints || [])[0] || '回到上面的实验或概念卡找线索。')} 改一改再提交；需要时再展开下一条提示，或回到概念卡核对。</p></div></div>`;
    const hintItems = (task.hints || []).slice(0, shown).map((h, i) => `<div class="hint-item" tabindex="-1"><span class="hint-num">提示 ${i + 1}</span><span>${esc(h)}</span></div>`).join('');
    const hintButton = !locked && task.hints && shown < task.hints.length ? `<button class="btn btn-small btn-hint" type="button" data-task-hint>${shown ? '再展开一条提示' : '需要一点提示？'} <span>${shown}/${task.hints.length}</span></button>` : '';
    const submitButton = locked ? '' : `<button class="btn btn-primary btn-small" type="button" data-task-submit>提交并检验</button>`;
    const typeLabel = task.type === 'multi' ? '多选' : task.type === 'numeric' ? '填数值' : '单选';
    return `<article class="task-card ${locked ? 'is-correct' : lastWrong ? 'is-wrong' : ''}" data-task-id="${task.id}" tabindex="-1">
      <div class="task-top"><div class="task-tags"><span class="dim-chip dim-${task.dimension}">${esc(dim.label)}</span><span class="type-chip">${typeLabel}</span>${task.dimension === 'observe' ? '<span class="type-chip observe-chip">观景 · 不计核心</span>' : ''}</div><span class="status-pill st-${statusClass}">${status}</span></div>
      <p class="task-prompt">${esc(task.prompt)}</p>${inputHtml}${feedback}
      ${hintItems ? `<div class="hint-list" aria-label="已展开的提示">${hintItems}</div>` : ''}
      <p class="task-msg" data-task-msg role="alert"></p>
      <div class="task-actions">${submitButton}${hintButton}${!locked && task.hints ? `<span class="hint-progress">提示按需展开，会如实记入证据；不会直接扣分。</span>` : ''}</div>
    </article>`;
  }
  function readAnswer(card, task) {
    if (task.type === 'single') { const c = card.querySelector(`input[name="ans-${task.id}"]:checked`); return c ? Number(c.value) : null; }
    if (task.type === 'multi') {
      const arr = Array.from(card.querySelectorAll(`input[name="ans-${task.id}"]:checked`)).map(c => Number(c.value)).sort((a, b) => a - b);
      return arr.length ? arr : null;
    }
    const inp = card.querySelector('[data-numeric-input]'); if (!inp) return null;
    let v = inp.value.trim(); if (!v) return null;
    v = v.replace(/[−–—]/g, '-').replace(/[，。]/g, '.').replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).replace(/\s+/g, '');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(v)) return NaN;
    return Number(v);
  }
  function taskCorrect(task, ans) {
    if (task.type === 'numeric') return Math.abs(Number(ans) - Number(task.answer)) <= (Number(task.tol) || 0.001) + 1e-9;
    if (task.type === 'multi') return Array.isArray(ans) && ans.length === task.answer.length && task.answer.every((v, i) => ans[i] === v);
    return Number(ans) === Number(task.answer);
  }
  function bindTaskCard(card, task) {
    const sub = card.querySelector('[data-task-submit]');
    if (sub) sub.addEventListener('click', () => submitTask(card, task));
    const hint = card.querySelector('[data-task-hint]');
    if (hint) hint.addEventListener('click', () => revealHint(card, task));
    card.querySelectorAll('.task-options input').forEach(inp => inp.addEventListener('change', () => {
      card.querySelectorAll('.option-item').forEach(lab => lab.classList.toggle('is-selected', !!lab.querySelector('input:checked')));
      const msg = card.querySelector('[data-task-msg]'); if (msg) msg.textContent = '';
    }));
    const num = card.querySelector('[data-numeric-input]'); if (num) num.addEventListener('input', () => { const msg = card.querySelector('[data-task-msg]'); if (msg) msg.textContent = ''; });
  }
  function replaceTaskCard(card, task, focusSelector) {
    const wrap = document.createElement('div'); wrap.innerHTML = taskCardHtml(task, S.get().responses[task.id]);
    const next = wrap.firstElementChild; card.replaceWith(next); bindTaskCard(next, task); refreshProgressDisplays();
    if (focusSelector) {
      const target = next.matches(focusSelector) ? next : next.querySelector(focusSelector);
      if (target) target.focus({ preventScroll: true });
    }
  }
  function submitTask(card, task) {
    const current = S.get().responses[task.id]; if (current && (current.mastery === 'independent' || current.mastery === 'supported')) return;
    const ans = readAnswer(card, task), msg = card.querySelector('[data-task-msg]');
    if (ans === null) { msg.textContent = task.type === 'numeric' ? '请先填写一个数值，再提交检验。' : '请先选择一个选项，再提交检验。'; return; }
    if (typeof ans === 'number' && Number.isNaN(ans)) { msg.textContent = '请填写一个有效的数，例如 2、−1.5 或 0.5。'; return; }
    const correct = taskCorrect(task, ans);
    S.update(rec => {
      let res = rec.responses[task.id]; if (!res) res = { attempts: [], hintsRevealed: 0, mastery: 'unsolved', firstCorrect: null };
      const firstAttempt = res.attempts.length === 0;
      res.attempts.push({ answer: ans, correct, hintsUsed: res.hintsRevealed, at: nowISO() });
      if (firstAttempt) res.firstCorrect = correct;
      if (correct) res.mastery = firstAttempt && res.hintsRevealed === 0 ? 'independent' : 'supported';
      else res.mastery = 'unsolved';
      rec.responses[task.id] = res;
    });
    replaceTaskCard(card, task, '[data-task-feedback]');
  }
  function revealHint(card, task) {
    const current = S.get().responses[task.id];
    if (current && (current.mastery === 'independent' || current.mastery === 'supported')) return;
    S.update(rec => {
      let res = rec.responses[task.id]; if (!res) res = { attempts: [], hintsRevealed: 0, mastery: 'unsolved', firstCorrect: null };
      if (res.hintsRevealed < task.hints.length) res.hintsRevealed++;
      rec.responses[task.id] = res;
    });
    replaceTaskCard(card, task, '[data-task-hint], .hint-item:last-child');
  }
  function windowStepsHtml(currentId, track) {
    return `<nav class="window-steps" aria-label="七窗进度">${C.WINDOWS.map(w => { const c = masteryCounts(w.id, track.id); return `<a class="window-step ${w.id === currentId ? 'is-current' : ''} ${c.mastered === c.total ? 'is-complete' : ''}" href="#/window/${w.id}" data-window-step="${w.id}" ${w.id === currentId ? 'aria-current="page"' : ''} title="${esc(w.title)}" aria-label="第 ${esc(w.num)} 窗「${esc(w.title)}」${c.mastered === c.total ? '，已完成' : ''}"><span>${esc(w.num)}</span><em>${c.mastered === c.total ? '✓' : w.id === currentId ? '此刻' : ''}</em></a>`; }).join('')}</nav>`;
  }
  function renderWindowLegacy(wid) {
    const w = WMAP[wid], track = trackNow(), idx = C.WINDOWS.findIndex(x => x.id === wid);
    const prev = idx > 0 ? C.WINDOWS[idx - 1] : null, next = idx < C.WINDOWS.length - 1 ? C.WINDOWS[idx + 1] : null;
    const pred = w.predictions[track.id]; const tasks = C.TASKS[w.id][track.id]; const rec = S.get();
    const reflKey = `${track.id}:${wid}:reflection`, reflVal = rec.reflections[reflKey] || '';
    S.update(r => { r.currentWindowId = wid; r.started = true; });
    const meta = C.LAB_META[wid], tcount = calcStats(track.id);
    return topbar({ name: 'window' }) + `<main id="main-content" tabindex="-1" class="page window-page">
      <nav class="crumbs" aria-label="面包屑"><a href="#/">封面</a><span>/</span><span>${esc(track.name)}</span><span>/</span><span aria-current="page">第 ${esc(w.num)} 窗</span></nav>
      <header class="window-hero"><div class="window-index" aria-hidden="true">${esc(w.num)}</div><div class="window-head-copy"><p class="eyebrow">${esc(w.shortEra)} <span>·</span> ${esc(w.era)}</p><h1>${esc(w.title)}</h1><p class="window-subtitle">${esc(w.subtitle)}</p><div class="window-question"><span class="question-tag">本窗追问</span><q>${esc(w.keyQuestion)}</q></div></div><div class="window-side"><div class="window-route-note">${esc(track.routeNote)}</div><a class="side-link" href="#/report">查看证据册 <span aria-hidden="true">→</span></a></div></header>
      <div class="window-progress-row">${windowStepsHtml(wid, track)}<span class="window-mastery" data-window-mastery="${wid}">${windowProgressText(wid, track.id)}</span></div>
      <section class="window-section story-section"><div class="section-marker"><span>01</span><div><p class="marker-kicker">入景 · 历史档案</p><h2>从一个真实的问题开始</h2></div></div>
        <div class="story-grid"><article class="story-prose"><p class="story-lead">${esc(w.lead)}</p>${w.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}</article>
          <aside class="source-card"><div class="source-label">${esc(w.excerpt.label)}</div><blockquote>${esc(w.excerpt.text)}</blockquote><p class="source-note">${esc(w.excerpt.note)}</p><a class="source-link" href="${esc(w.excerpt.url)}" target="_blank" rel="noopener noreferrer">${esc(w.excerpt.source)} <span aria-hidden="true">↗</span></a></aside></div>
        <div class="history-caution"><span class="caution-mark" aria-hidden="true">!</span><div><b>读史提醒</b><p>${esc(w.caution)}</p></div></div>
        <div class="prediction-panel" data-prediction-panel>${predictionHtml(w, track, pred)}</div>
        <div class="track-focus"><span>本路径的凝视点 · ${esc(track.name)}</span><p>${esc(w.focus[track.id])}</p></div>
      </section>
      <section class="window-section lab-section"><div class="section-marker"><span>02</span><div><p class="marker-kicker">${esc(meta.kicker)}</p><h2>动手 · ${esc(meta.title)}</h2></div></div><p class="section-lead">${esc(meta.hint)}</p><div class="lab-shell" id="lab-mount"><div class="lab-loading">正在展开实验台…</div></div></section>
      <section class="window-section takeaway-section"><div class="section-marker"><span>03</span><div><p class="marker-kicker">概括 · 概念锚点</p><h2>把看见的，变成想到的</h2></div></div><div class="concept-card"><div class="concept-label">${esc(track.name)} · 第 ${esc(w.num)} 窗概念卡</div><p>${esc(w.cards[track.id])}</p><ol class="chain-list" aria-label="概念关系链">${w.cardChain.map((c, i) => `<li><span>${esc(c)}</span>${i < w.cardChain.length - 1 ? '<i aria-hidden="true">→</i>' : ''}</li>`).join('')}</ol></div></section>
      <section class="window-section tasks-section"><div class="section-marker"><span>04</span><div><p class="marker-kicker">检验 · 即时反馈</p><h2>试一试，再把理由说清楚</h2></div></div><p class="section-lead">共 ${tasks.length} 题。提交后立即判定：首次答对且未用提示记为「独立掌握」；订正或在提示支持下答对记为「支持下掌握」。答错可以重试，提示按需展开。</p><div class="task-list">${tasks.map(t => taskCardHtml(t, rec.responses[t.id])).join('')}</div></section>
      <section class="window-section reflection-section"><div class="section-marker"><span>05</span><div><p class="marker-kicker">回望 · 用自己的话</p><h2>把理解说出来，才算真的拥有</h2></div></div><div class="reflection-box"><label for="reflection-${wid}">${esc(w.reflections[track.id])}</label><textarea id="reflection-${wid}" data-reflection rows="5" maxlength="2000" placeholder="写下你的解释、一个仍困惑的问题，或一个生活中的例子…">${esc(reflVal)}</textarea><div class="reflection-foot"><span><i class="local-dot" aria-hidden="true"></i> 只保存在这台设备上，可随时回来修改</span><span><span data-reflection-count>${reflVal.length}</span> / 2000 字</span></div></div></section>
      <nav class="window-pager" aria-label="切换窗口"><a class="pager-link prev" href="${prev ? '#/window/' + prev.id : '#/'}"><span>${prev ? '上一窗 · ' + esc(prev.num) : '回到封面'}</span><b>${prev ? esc(prev.title) : '函数思想史稿'}</b></a><a class="pager-link next" href="${next ? '#/window/' + next.id : '#/report'}"><span>${next ? '下一窗 · ' + esc(next.num) : '七窗走完'}</span><b>${next ? esc(next.title) : '查看学习证据册'}</b></a></nav>
    </main>` + footer();
  }
  function reflectionScaffoldHtml() {
    return `<details class="reflection-scaffold" data-reflection-scaffold>
      <summary><span>写不出来？借三步搭个架子</span><span class="scaffold-hint">只说答案 → 能说过程 → 能说出理由和边界</span></summary>
      <div class="scaffold-body">
        <ol class="scaffold-steps">
          <li><b>只说答案</b><span>先写下此刻的结论、公式或直觉，不必完整。</span></li>
          <li><b>能说过程</b><span>它是怎样一步步得到的？把中间的变化说出来。</span></li>
          <li><b>能说出理由和边界</b><span>为什么这一步成立？换一个参数或条件，还成立吗？</span></li>
        </ol>
        <p class="scaffold-prompts"><b>可以借这两个问题开头：</b>“这一窗里，哪一处改变了你原来的想法？” “如果换一个参数或条件，结论还成立吗？”</p>
        <p class="scaffold-note">架子只是草稿纸：不会保存，也不替你评分。</p>
      </div>
    </details>`;
  }
  function selfCheckHtml(w, current) {
    const cur = selfCheckLevel(current) ? current : '';
    const levels = selfCheckLevels().map(l => `<label class="selfcheck-option"><input type="radio" name="selfcheck-${w.id}" value="${esc(l.id)}" data-selfcheck ${l.id === cur ? 'checked' : ''}><span><b>${esc(l.label)}</b><small>${esc(l.desc)}</small></span></label>`).join('');
    return `<div class="reflection-selfcheck" data-reflection-selfcheck>
      <fieldset class="selfcheck-fieldset" aria-describedby="selfcheck-note-${w.id}">
        <legend class="selfcheck-title">我现在能做到 <span>· 可选</span></legend>
        <p class="selfcheck-note" id="selfcheck-note-${w.id}">不算分，不计入掌握，只帮你看下一步。不选也可以写反思、继续主线。</p>
        <div class="selfcheck-options">${levels}</div>
      </fieldset>
      <div class="selfcheck-foot"><button type="button" class="selfcheck-clear" data-selfcheck-clear ${cur ? '' : 'disabled'}>清除选择</button><p class="selfcheck-status" data-selfcheck-status role="status" aria-live="polite" aria-atomic="true"></p></div>
    </div>`;
  }
  function workshopHtml(w, track, tasks) {
    const rec = S.get(), reflKey = `${track.id}:${w.id}:reflection`, reflVal = rec.reflections[reflKey] || '';
    const meta = C.LAB_META[w.id];
    return `<details class="story-workshop" data-workshop>
      <summary><span class="extra-tag">选做工坊</span><b>还想再动手？把幕后的实验与练习展开</b><span class="extra-note">实验 · 预测 · 分层任务 · 概念卡 · 反思</span><span class="extra-caret" aria-hidden="true">＋</span></summary>
      <div class="workshop-body">
        <p class="workshop-intro"><b>这一部分是选做的，不挡住故事继续。</b> 你可以只带着这一幕的画面与问题离开，也可以在这里拖动参数、做题、写下自己的解释。工坊里的作答单独保存在本机，不改变上面七幕的进度。</p>
        <section class="workshop-block" aria-labelledby="workshop-lab-${w.id}"><p class="marker-kicker">${esc(meta.kicker)}</p><h3 id="workshop-lab-${w.id}">${esc(meta.title)}</h3><p class="workshop-lead">${esc(meta.hint)}</p><div class="lab-shell" id="lab-mount"><div class="lab-loading">正在展开实验台…</div></div></section>
        <section class="workshop-block" aria-labelledby="workshop-pred-${w.id}"><p class="marker-kicker">入景预测 · 不计分</p><h3 id="workshop-pred-${w.id}">先想一想，再看实验</h3><div class="prediction-panel" data-prediction-panel>${predictionHtml(w, track, w.predictions[track.id])}</div></section>
        <section class="workshop-block" aria-labelledby="workshop-tasks-${w.id}"><p class="marker-kicker">检验 · 即时反馈</p><h3 id="workshop-tasks-${w.id}">分层练习：把理由说清楚</h3><p class="workshop-lead">共 ${tasks.length} 题。首次答对且未用提示记为「独立掌握」；订正或在提示支持下答对记为「支持下掌握」。答错可以重试，提示按需展开。</p><div class="task-list">${tasks.map(t => taskCardHtml(t, rec.responses[t.id])).join('')}</div></section>
        <section class="workshop-block" aria-labelledby="workshop-anchor-${w.id}"><p class="marker-kicker">概念锚点</p><h3 id="workshop-anchor-${w.id}">把看见的，变成想到的</h3><div class="concept-card"><div class="concept-label">${esc(track.name)} · 第 ${esc(w.num)} 幕概念卡</div><p>${esc(w.cards[track.id])}</p><ol class="chain-list" aria-label="概念关系链">${w.cardChain.map((c, i) => `<li><span>${esc(c)}</span>${i < w.cardChain.length - 1 ? '<i aria-hidden="true">→</i>' : ''}</li>`).join('')}</ol></div></section>
        <section class="workshop-block" aria-labelledby="workshop-reflect-${w.id}"><p class="marker-kicker">回望 · 用自己的话</p><h3 id="workshop-reflect-${w.id}">写下你的解释或仍困惑的问题</h3><div class="reflection-box"><label for="reflection-${w.id}">${esc(w.reflections[track.id])}</label>${reflectionScaffoldHtml()}<textarea id="reflection-${w.id}" data-reflection rows="5" maxlength="2000" placeholder="写下你的解释、一个仍困惑的问题，或一个生活中的例子…">${esc(reflVal)}</textarea>${selfCheckHtml(w, (rec.reflectionSelfChecks || {})[reflKey])}<div class="reflection-foot"><span><i class="local-dot" aria-hidden="true"></i> 只保存在这台设备上，可随时回来修改</span><span><span data-reflection-count>${reflVal.length}</span> / 2000 字</span></div></div></section>
      </div>
    </details>`;
  }
  function renderWindow(wid) {
    const w = WMAP[wid], track = trackNow(), idx = C.WINDOWS.findIndex(x => x.id === wid);
    const prev = idx > 0 ? C.WINDOWS[idx - 1] : null, next = idx < C.WINDOWS.length - 1 ? C.WINDOWS[idx + 1] : null;
    const tasks = C.TASKS[w.id][track.id];
    S.update(r => { r.currentWindowId = wid; r.started = true; });
    return topbar({ name: 'window' }) + `<main id="main-content" tabindex="-1" class="page story-page">
      <nav class="crumbs" aria-label="面包屑"><a href="#/">封面</a><span>/</span><span>${esc(track.name)}</span><span>/</span><span aria-current="page">第 ${esc(w.num)} 幕情景</span></nav>
      <div data-story-root><div class="lab-loading" role="status">正在布置这一幕的情景…</div></div>
      <section class="story-extras" aria-label="参考资料与选做工坊">
        <details class="story-archive">
          <summary><span class="extra-tag">参考资料</span><b>这一幕背后的史料与读史提醒</b><span class="extra-note">对白是教学改编；点击核对原文线索</span><span class="extra-caret" aria-hidden="true">＋</span></summary>
          <div class="archive-body">
            <div class="story-grid"><article class="story-prose"><p class="story-lead">${esc(w.lead)}</p>${w.paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}</article>
            <aside class="source-card"><div class="source-label">${esc(w.excerpt.label)}</div><blockquote>${esc(w.excerpt.text)}</blockquote><p class="source-note">${esc(w.excerpt.note)}</p><a class="source-link" href="${esc(w.excerpt.url)}" target="_blank" rel="noopener noreferrer">${esc(w.excerpt.source)} <span aria-hidden="true">↗</span></a></aside></div>
            <div class="history-caution"><span class="caution-mark" aria-hidden="true">!</span><div><b>读史提醒</b><p>${esc(w.caution)}</p></div></div>
          </div>
        </details>
        ${workshopHtml(w, track, tasks)}
      </section>
      <nav class="window-pager" aria-label="切换幕次"><a class="pager-link prev" href="${prev ? '#/window/' + prev.id : '#/'}"><span>${prev ? '上一幕 · ' + esc(prev.num) : '回到封面'}</span><b>${prev ? esc(prev.title) : '函数思想史稿'}</b></a><a class="pager-link next" href="${next ? '#/window/' + next.id : '#/report'}"><span>${next ? '下一幕 · ' + esc(next.num) : '七幕走完'}</span><b>${next ? esc(next.title) : '查看学习证据册'}</b></a></nav>
    </main>` + footer();
  }
  function mountLab(wid, el, trackId) {
    const parts = [window.__FMLabsPart1, window.__FMLabsPart2, window.__FMLabsPart3, window.__FMLabsPart4];
    const fn = { w1: parts[0] && parts[0].mountW1, w2: parts[0] && parts[0].mountW2, w3: parts[1] && parts[1].mountW3, w4: parts[1] && parts[1].mountW4, w5: parts[1] && parts[1].mountW5, w6: parts[2] && parts[2].mountW6, w7: parts[3] && parts[3].mountW7 }[wid];
    if (typeof fn !== 'function') { el.innerHTML = '<p class="lab-error">实验台脚本未能载入，请确认 js 目录完整。</p>'; return; }
    try {
      const ctx = { state: S.get().labs[wid] || {}, save(obj) { S.update(r => { r.labs[wid] = obj; }); } };
      labHandle = fn(el, trackId, ctx) || null;
      // 实验台切换模式或拖动会重绘控件；用 data 属性识别同一个控件，在事件完成后把键盘焦点接回来。
      let lastLabFocus = '';
      const identity = node => {
        const ctl = node && node.closest ? node.closest('button, input, select, textarea') : null;
        if (!ctl || !el.contains(ctl)) return '';
        const a = Array.from(ctl.attributes).find(x => /^data-w[1-7]-/.test(x.name));
        return a ? `${ctl.tagName.toLowerCase()}[${a.name}="${a.value.replace(/["\\]/g, '\\$&')}"]` : '';
      };
      const scheduleRestore = () => queueMicrotask(() => {
        if (!lastLabFocus || (document.activeElement && document.activeElement !== document.body && el.contains(document.activeElement))) return;
        const next = el.querySelector(lastLabFocus);
        if (next && !next.disabled) next.focus({ preventScroll: true });
      });
      ['focusin', 'click', 'input'].forEach(type => el.addEventListener(type, ev => {
        const k = identity(ev.target); if (k) lastLabFocus = k;
        if (type !== 'focusin') scheduleRestore();
      }, true));
    } catch (err) {
      el.innerHTML = '<p class="lab-error">实验台载入时出现错误：' + esc(err.message || err) + '。你仍然可以完成概念卡与任务。</p>';
      if (window.console && console.error) console.error(err);
    }
  }
  function bindWindowLegacy(wid) {
    const w = WMAP[wid], track = trackNow();
    const predPanel = root.querySelector('[data-prediction-panel]'); if (predPanel) bindPrediction(w, track, w.predictions[track.id], predPanel);
    root.querySelectorAll('.task-card').forEach(card => { const task = C.TASKS[wid][track.id].find(t => t.id === card.dataset.taskId); if (task) bindTaskCard(card, task); });
    const labEl = document.getElementById('lab-mount'); if (labEl) mountLab(wid, labEl, track.id);
    const ta = root.querySelector('[data-reflection]');
    if (ta) {
      ta.addEventListener('input', () => {
        const key = `${track.id}:${wid}:reflection`, val = ta.value.slice(0, 2000);
        S.update(r => { r.reflections[key] = val; });
        const c = root.querySelector('[data-reflection-count]'); if (c) c.textContent = String(ta.value.length);
      });
    }
    refreshProgressDisplays();
  }

  function bindWindow(wid) {
    const w = WMAP[wid], track = trackNow();
    const storyRoot = root.querySelector('[data-story-root]');
    if (window.FMStoryApp && window.FMStoryVisuals && window.FMStoryDemos) {
      storyHandle = window.FMStoryApp.mount(storyRoot, {
        wid, trackId: track.id, takeaway: w.focus[track.id],
        onProgress() { refreshProgressDisplays(); }
      });
    } else {
      storyRoot.innerHTML = '<p class="lab-error" role="alert">情景脚本未能载入，请确认 js 目录完整。</p>';
    }
    // 原来的实验台、预测、练习与反思都保留，但只在学生主动展开“选做工坊”时挂载。
    let workshopBound = false;
    function bindWorkshop() {
      if (workshopBound) return; workshopBound = true;
      const predPanel = root.querySelector('[data-prediction-panel]'); if (predPanel) bindPrediction(w, track, w.predictions[track.id], predPanel);
      root.querySelectorAll('.task-card').forEach(card => { const task = C.TASKS[wid][track.id].find(t => t.id === card.dataset.taskId); if (task) bindTaskCard(card, task); });
      const labEl = document.getElementById('lab-mount'); if (labEl) mountLab(wid, labEl, track.id);
      const ta = root.querySelector('[data-reflection]');
      if (ta) {
        ta.addEventListener('input', () => {
          const key = `${track.id}:${wid}:reflection`, val = ta.value.slice(0, 2000);
          S.update(r => { r.reflections[key] = val; });
          const c = root.querySelector('[data-reflection-count]'); if (c) c.textContent = String(ta.value.length);
        });
      }
      const selfBox = root.querySelector('[data-reflection-selfcheck]');
      if (selfBox) {
        const key = `${track.id}:${wid}:reflection`;
        const radios = Array.from(selfBox.querySelectorAll('[data-selfcheck]'));
        const clearBtn = selfBox.querySelector('[data-selfcheck-clear]');
        const status = selfBox.querySelector('[data-selfcheck-status]');
        const save = value => {
          S.update(r => {
            if (!r.reflectionSelfChecks || typeof r.reflectionSelfChecks !== 'object') r.reflectionSelfChecks = {};
            if (value) r.reflectionSelfChecks[key] = value; else delete r.reflectionSelfChecks[key];
          });
        };
        radios.forEach(radio => radio.addEventListener('change', () => {
          if (!radio.checked) return;
          const level = selfCheckLevel(radio.value); if (!level) return;
          save(level.id);
          if (clearBtn) clearBtn.disabled = false;
          if (status) status.textContent = `已记下：${level.label}。不算分，不计入掌握，只留给自己回看。`;
        }));
        if (clearBtn) clearBtn.addEventListener('click', () => {
          save('');
          const current = radios.find(r => r.checked); if (current) current.checked = false;
          clearBtn.disabled = true;
          if (status) status.textContent = '已清空自评，写下的反思仍在。';
          if (radios[0]) radios[0].focus({ preventScroll: true });
        });
      }
    }
    const workshop = root.querySelector('[data-workshop]');
    if (workshop) {
      workshop.addEventListener('toggle', () => { if (workshop.open) bindWorkshop(); });
      if (workshop.open) bindWorkshop();
    }
    refreshProgressDisplays();
  }

  /* ---------- 概念图谱 ---------- */
  function renderMap() {
    const track = trackNow(), rec = S.get(), st = calcStats(track.id);
    const sel = C.CONCEPTS.find(c => c.id === selectedConceptId) || C.CONCEPTS[0];
    const evidence = c => c.windows.reduce((n, wid) => n + C.TASKS[wid][track.id].filter(t => t.dimension !== 'observe' && (() => { const r = rec.responses[t.id]; return r && (r.mastery === 'independent' || r.mastery === 'supported'); })()).length, 0);
    let litEdges = 0;
    const lines = CONCEPT_EDGES.map(([a, b]) => { const A = C.CONCEPTS.find(c => c.id === a), B = C.CONCEPTS.find(c => c.id === b); if (!A || !B) return ''; const hist = a === 'history' || b === 'history'; const hot = a === sel.id || b === sel.id; const lit = evidence(A) > 0 && evidence(B) > 0; if (lit) litEdges++; return `<line x1="${A.x * 10}" y1="${A.y * 6.4}" x2="${B.x * 10}" y2="${B.y * 6.4}" class="map-edge ${hist ? 'is-history' : ''} ${hot ? 'is-hot' : ''} ${lit ? 'has-progress' : ''}"/>`; }).join('');
    const nodes = C.CONCEPTS.map(c => `<button type="button" class="map-node ${c.id === sel.id ? 'is-active' : ''} ${evidence(c) > 0 ? 'has-evidence' : ''}" data-concept="${c.id}" style="left:${c.x}%;top:${c.y}%" aria-pressed="${c.id === sel.id}"><span class="node-dot" style="--node-color:${c.color}" aria-hidden="true"></span><span class="node-label">${esc(c.label)}</span><span class="node-short">${esc(c.short)}${evidence(c) > 0 ? ' · 有证据' : ''}</span></button>`).join('');
    const dims = DIM_KEYS.map(k => {
      const d = C.DIMENSIONS[k], s = st.dims[k]; if (k === 'observe' && s.total === 0) return '';
      const ind = s.total ? s.independent / s.total * 100 : 0, sup = s.total ? s.supported / s.total * 100 : 0;
      return `<article class="dimension-card dim-${k}"><div class="dim-head"><div><span class="dim-label">${esc(d.label)}</span><h3>${k === 'observe' ? '观景直觉' : esc(d.label.split('与')[0])}</h3></div><div class="dim-count">${s.mastered}<small> / ${s.total}</small></div></div><p class="dim-desc">${esc(d.desc)}</p><div class="dim-bar" role="img" aria-label="已掌握 ${s.mastered} / ${s.total}，其中独立 ${s.independent}，支持下 ${s.supported}"><span class="bar-independent" style="width:${ind}%"></span><span class="bar-supported" style="width:${sup}%"></span></div><div class="dim-foot"><span><i class="legend-dot ind"></i>独立 ${s.independent}</span><span><i class="legend-dot sup"></i>支持下 ${s.supported}</span><span>${s.total ? '待掌握 ' + (s.total - s.mastered) : '本路径未单列任务，可结合前后测与观景窗'}</span></div>${k === 'observe' ? '<p class="dim-note">观景题只作直觉观察，不计入核心掌握率。</p>' : ''}</article>`;
    }).join('');
    return topbar({ name: 'map' }) + `<main id="main-content" tabindex="-1" class="page map-page">
      <header class="page-head map-head"><p class="eyebrow">CONCEPT ATLAS / 概念图谱</p><h1>函数概念不是一条直线，<br>而是一张彼此牵动的网。</h1><p class="page-lead">点选一个节点，看它在七幕情景剧场里的落点。带有「有证据」标记的节点，表示你在当前路径的关联工坊里已经掌握了至少一个任务（观景题不计入）。当一条联系两端的节点都留下了证据，它就会被点亮——但那不是终点，只是你走过的痕迹。</p><div class="map-legend"><span>当前路径：<b>${esc(track.name)}</b></span><span><i class="legend-ring"></i>有掌握证据</span><span><i class="legend-line"></i>已点亮 ${litEdges}/${CONCEPT_EDGES.length} 条联系</span><span class="legend-hint">七幕历史情景，串起关系、表示、性质、变化、累积与建模。</span></div></header>
      <section class="map-section"><div class="map-scroll"><div class="map-canvas"><svg class="map-edges" viewBox="0 0 1000 640" aria-hidden="true">${lines}</svg>${nodes}</div></div>
        <div class="map-detail"><div class="map-detail-main"><span class="detail-kicker">当前节点</span><h2>${esc(sel.label)}</h2><p>${esc(sel.text)}</p></div><div class="map-detail-side"><span class="detail-kicker">它出现的窗</span><div class="concept-window-links">${sel.windows.map(wid => { const w = WMAP[wid]; const c = masteryCounts(wid, track.id); return `<a href="#/window/${wid}">${esc(w.num)} · ${esc(w.title)}${c.mastered ? ` <small>${c.mastered}/${c.total}</small>` : ''}</a>`; }).join('')}</div><p class="detail-evidence">这组关联窗中，你已留下 <b>${evidence(sel)}</b> 个掌握证据。${evidence(sel) === 0 ? '还没有关系，挑一扇窗开始吧。' : '继续沿着它走向相邻的节点。'}</p></div></div>
      </section>
      <section class="dimension-section"><div class="section-head compact"><div><p class="eyebrow">掌握证据的五种颜色</p><h2>不只是“做了多少”，而是“在哪一种思维上留下了证据”</h2></div></div><div class="dimension-grid">${dims}</div><p class="small-note"><b>怎么读：</b>独立掌握＝首次提交即正确且未用提示；支持下掌握＝订正后或在提示、反馈的支持下答对。五项中的「观景直觉」不参与核心掌握率；其余四项共同构成函数主题的核心证据。</p></section>
    </main>` + footer();
  }
  function bindMap() {
    root.querySelectorAll('[data-concept]').forEach(b => b.addEventListener('click', () => { selectedConceptId = b.dataset.concept; const y = window.scrollY; root.innerHTML = renderMap(); bindMap(); window.scrollTo(0, y); const next = root.querySelector(`[data-concept="${selectedConceptId}"]`); if (next) next.focus({ preventScroll: true }); }));
  }

  /* ---------- 前后测 ---------- */
  const DIM_RETURN = { concept: ['w1', 'w5'], property: ['w2', 'w4'], change: ['w3', 'w6'], model: ['w7'] };
  function assessState(kind) {
    const track = trackNow(), qs = C.ASSESSMENTS[track.id][kind], a = S.get().assessments[kind];
    return { track, qs, a, complete: qs.every(q => !!a.answers[q.id]) };
  }
  function renderAssessment(kind) {
    const { track, qs, a, complete } = assessState(kind); const title = kind === 'pre' ? '前测' : '后测';
    if (!complete) {
      return topbar({ name: 'assess', nav: 'report' }) + `<main id="main-content" tabindex="-1" class="page assess-page">
        <nav class="crumbs" aria-label="面包屑"><a href="#/report">学习证据册</a><span>/</span><span aria-current="page">${title}</span></nav>
        <header class="page-head assess-head"><p class="eyebrow">${kind === 'pre' ? 'BEFORE THE JOURNEY' : 'AFTER THE JOURNEY'} / 可选前后测</p><h1>${title} · <span class="ink-red">${esc(track.name)}</span></h1><p class="page-lead">${kind === 'pre' ? '在走进七幕情景剧场之前，先给此刻的自己留一张“快照”。不需要复习，不计时、不计入平台评分；没有把握的题可以凭直觉选择。' : '走完（或走过一部分）七幕之后，再来看看这次的自己。前后测题目平行、各 4 题，分别指向对应、性质、变化与建模四个维度。'}</p><div class="assess-meta"><span>共 ${qs.length} 题 · 全部为单选</span><span>建议用时 5–8 分钟</span><span>提交后显示结果与回看建议</span></div></header>
        <form class="assess-form" data-assess-form novalidate>${qs.map((q, i) => `<article class="assess-q" data-aq="${q.id}"><div class="assess-qhead"><span class="q-num">Q${i + 1}</span><span class="dim-chip dim-${q.dimension}">${esc(C.DIMENSIONS[q.dimension].label)}</span></div><p class="assess-prompt">${esc(q.prompt)}</p><div class="task-options" role="radiogroup" aria-label="第 ${i + 1} 题选项">${q.options.map((o, j) => `<label class="option-item"><input type="radio" name="aq-${q.id}" value="${j}"><span class="option-mark" aria-hidden="true"></span><span class="option-text">${esc(o)}</span></label>`).join('')}</div></article>`).join('')}
          <div class="assess-footer"><p class="task-msg" data-assess-msg role="alert"></p><button type="submit" class="btn btn-primary" data-assess-submit>提交${title}，查看结果 <span aria-hidden="true">→</span></button><p class="small-note">提交后可以查看逐题结果。你的答案只保存在这台设备上。</p></div></form>
      </main>` + footer();
    }
    const correctCount = qs.filter(q => a.answers[q.id].correct).length;
    return topbar({ name: 'assess', nav: 'report' }) + `<main id="main-content" tabindex="-1" class="page assess-page">
      <nav class="crumbs" aria-label="面包屑"><a href="#/report">学习证据册</a><span>/</span><span aria-current="page">${title}结果</span></nav>
      <header class="page-head assess-head"><p class="eyebrow">${kind === 'pre' ? 'BEFORE THE JOURNEY' : 'AFTER THE JOURNEY'} / ${title}结果</p><h1>${kind === 'pre' ? '这是起点，不是标签。' : '和先前的自己比一比。'}</h1><div class="assess-score-card"><div class="assess-score-main"><span class="score-number">${correctCount}<small> / ${qs.length}</small></span><span class="score-label">${esc(track.name)} · ${title}答对</span></div><p>${kind === 'pre' ? '把这份快照先收好。完成学习后（或走过几窗后），到证据册完成「后测」，看看变化发生在哪些维度。' : '变化本身就是学习线索。请结合逐题回看、任务证据和你的反思一起读，而不是只盯着这一个数字。'}</p></div></header>
      <section class="assess-review">${qs.map((q, i) => { const ans = a.answers[q.id], sel = ans ? ans.answer : null, right = ans && ans.correct; const back = (q.returnTo && WMAP[q.returnTo]) ? q.returnTo : (DIM_RETURN[q.dimension] && DIM_RETURN[q.dimension][0]); return `<article class="review-item ${right ? 'is-right' : 'is-wrong'}"><div class="assess-qhead"><span class="q-num">Q${i + 1}</span><span class="dim-chip dim-${q.dimension}">${esc(C.DIMENSIONS[q.dimension].label)}</span><span class="review-mark">${right ? '✓ 正确' : '再看一眼'}</span></div><p class="assess-prompt">${esc(q.prompt)}</p><p class="review-answer"><b>你的选择：</b>${sel !== null && q.options[sel] !== undefined ? esc(q.options[sel]) : '未作答'}</p>${!right ? `<p class="review-correct"><b>参考答案：</b>${esc(q.options[q.answer])}</p>` : ''}${q.explain ? `<p class="review-explain"><b>思路：</b>${esc(q.explain)}</p>` : ''}<p class="review-suggestion">${right ? '这个判断与参考一致。' : '带着这个问题回看'} <a href="#/window/${back}">第 ${esc(WMAP[back].num)} 窗「${esc(WMAP[back].title)}」</a> 的实验，看看图象或概念卡怎样解释它。</p></article>`; }).join('')}</section>
      <div class="assess-actions"><a class="btn btn-primary" href="#/report">查看学习证据册 <span aria-hidden="true">→</span></a>${kind === 'pre' ? `<a class="btn" href="#/window/${S.get().currentWindowId}">走进第一幕 <span aria-hidden="true">→</span></a>` : `<a class="btn" href="#/map">回看概念图谱 <span aria-hidden="true">→</span></a>`}<button class="btn btn-text" type="button" data-assess-retry>重新作答本卷</button></div>
    </main>` + footer();
  }
  function bindAssessment(kind) {
    const { qs, complete } = assessState(kind);
    if (!complete) {
      const form = root.querySelector('[data-assess-form]'); if (!form) return;
      form.addEventListener('submit', ev => {
        ev.preventDefault(); const answers = {}, missing = [];
        qs.forEach(q => { const c = form.querySelector(`input[name="aq-${q.id}"]:checked`); const card = form.querySelector(`[data-aq="${q.id}"]`); if (card) card.classList.remove('is-missing'); if (!c) { missing.push(q.id); if (card) card.classList.add('is-missing'); } else answers[q.id] = Number(c.value); });
        const msg = form.querySelector('[data-assess-msg]');
        if (missing.length) { msg.textContent = `还有 ${missing.length} 题没有作答，请全部选择后再提交。`; const first = form.querySelector(`[data-aq="${missing[0]}"]`); if (first) { first.scrollIntoView({ behavior: S.get().prefs.reduceMotion ? 'auto' : 'smooth', block: 'center' }); const inp = first.querySelector('input'); if (inp) inp.focus({ preventScroll: true }); } return; }
        S.update(r => { qs.forEach(q => { const ans = answers[q.id]; r.assessments[kind].answers[q.id] = { answer: ans, correct: ans === q.answer, at: nowISO() }; }); r.assessments[kind].completedAt = nowISO(); });
        renderRoute();
      });
      form.querySelectorAll('.option-item input').forEach(inp => inp.addEventListener('change', () => { const card = inp.closest('[data-aq]'); if (card) card.classList.remove('is-missing'); card.querySelectorAll('.option-item').forEach(lab => lab.classList.toggle('is-selected', !!lab.querySelector('input:checked'))); const msg = form.querySelector('[data-assess-msg]'); if (msg) msg.textContent = ''; }));
    } else {
      const retry = root.querySelector('[data-assess-retry]'); if (retry) retry.addEventListener('click', () => { if (!window.confirm('重新作答会覆盖本卷当前的四道答案，确定吗？')) return; S.update(r => { qs.forEach(q => { delete r.assessments[kind].answers[q.id]; }); r.assessments[kind].completedAt = null; }); renderRoute(); });
    }
  }

  /* ---------- 学习证据册 ---------- */
  function assessmentSummary(trackId, kind) {
    const qs = C.ASSESSMENTS[trackId][kind], answers = S.get().assessments[kind].answers;
    const done = qs.every(q => !!answers[q.id]); const correct = qs.filter(q => answers[q.id] && answers[q.id].correct).length;
    return { kind, qs, answers, done, correct, total: qs.length };
  }
  function renderReport() {
    const track = trackNow(), rec = S.get(), st = calcStats(track.id), pre = assessmentSummary(track.id, 'pre'), post = assessmentSummary(track.id, 'post');
    const statusMeta = { independent: ['独立掌握', 'st-independent'], supported: ['支持下掌握', 'st-supported'], unsolved: ['待再试', 'st-retry'] };
    function statusOf(task) { const r = rec.responses[task.id]; if (!r) return ['未作答', 'st-pending']; if (r.mastery === 'independent' || r.mastery === 'supported') return statusMeta[r.mastery]; return r.attempts.length ? statusMeta.unsolved : ['未作答', 'st-pending']; }
    const storyDone = storyDoneCount(track.id);
    const episodeDone = w => !!(rec.story && rec.story[`${track.id}:${w.id}`] && rec.story[`${track.id}:${w.id}`].done);
    const selfChecks = rec.reflectionSelfChecks || {};
    const rows = C.WINDOWS.map(w => {
      const tasks = C.TASKS[w.id][track.id], c = masteryCounts(w.id, track.id);
      const chips = tasks.map(t => { const s = statusOf(t); return `<a class="evidence-chip ${s[1]}" href="#/window/${w.id}" title="第 ${esc(w.num)} 窗 · ${esc(C.DIMENSIONS[t.dimension].label)}${t.dimension === 'observe' ? '（观景，不计核心）' : ''}"><span>${esc(C.DIMENSIONS[t.dimension].short)}</span>${s[0]}</a>`; }).join('');
      const hasRefl = (rec.reflections[`${track.id}:${w.id}:reflection`] || '').trim().length > 0;
      const selfLevel = selfCheckLevel(selfChecks[`${track.id}:${w.id}:reflection`]);
      const ep = (window.FMStory && window.FMStory.EPISODES[w.id]) || {};
      return `<div class="evidence-row ${track.observe.includes(w.id) ? 'is-observe' : ''}"><div class="evidence-window"><a href="#/window/${w.id}"><span class="ev-num">${esc(w.num)}</span><span><b>${esc(ep.title || w.title)}</b><small>${esc(w.shortEra)}</small></span></a><span class="ev-progress">${episodeDone(w) ? '已落幕' : '未落幕'} · 工坊 ${c.mastered}/${c.total}${track.observe.includes(w.id) ? ' · 观景' : ''}</span></div><div class="evidence-chips">${chips}</div><div class="evidence-refl">${hasRefl ? '<span class="refl-dot" title="已写反思">已写</span>' : selfLevel ? `<span class="refl-dot is-self" title="只留下自评：${esc(selfLevel.label)}">自评</span>` : '<span class="refl-dash">—</span>'}</div></div>`;
    }).join('');
    const dimCards = DIM_KEYS.map(k => {
      const d = C.DIMENSIONS[k], s = st.dims[k]; if (k === 'observe' && s.total === 0) return '';
      const ind = s.total ? s.independent / s.total * 100 : 0, sup = s.total ? s.supported / s.total * 100 : 0;
      return `<div class="report-dim ${k === 'observe' ? 'is-observe' : ''}"><div class="report-dim-head"><span>${esc(d.short)}</span><b>${s.mastered}/${s.total}</b></div><div class="dim-bar" role="img" aria-label="已掌握 ${s.mastered} / ${s.total}，其中独立 ${s.independent}，支持下 ${s.supported}"><span class="bar-independent" style="width:${ind}%"></span><span class="bar-supported" style="width:${sup}%"></span></div><p>${s.total ? `独立 ${s.independent} · 支持下 ${s.supported} · 待掌握 ${s.total - s.mastered}` : '本路径无单独任务，见前后测与观景窗'}</p></div>`;
    }).join('');
    const remaining = C.WINDOWS.filter(w => !episodeDone(w));
    const nextSteps = remaining.slice(0, 3).map(w => {
      const ep = (window.FMStory && window.FMStory.EPISODES[w.id]) || {};
      return `<a class="next-task" href="#/window/${w.id}"><span class="next-window">第 ${esc(w.num)} 幕 · ${esc(ep.title || w.title)}</span><span class="next-prompt">${esc(ep.tagline || w.focus[track.id])}</span><span class="next-status st-pending">继续听这一幕 <i aria-hidden="true">→</i></span></a>`;
    }).join('');
    const reflections = C.WINDOWS.map(w => {
      const key = `${track.id}:${w.id}:reflection`;
      return { w, text: (rec.reflections[key] || '').trim(), level: selfCheckLevel(selfChecks[key]) };
    }).filter(x => x.text || x.level);
    const assessLine = pre.done && post.done ? `<b>${pre.correct}</b> → <b>${post.correct}</b><small> / ${pre.total} 题，变化 ${post.correct - pre.correct >= 0 ? '+' : ''}${post.correct - pre.correct}</small>` : !pre.done && !post.done ? '尚未完成 <small>（可选）</small>' : pre.done ? `<b>${pre.correct}</b> / ${pre.total} <small>· 后测未完成</small>` : `<small>前测未完成 · 后测 ${post.correct}/${post.total}</small>`;
    const formDate = (() => { try { const d = new Date(rec.updatedAt); return isNaN(d) ? '' : d.toLocaleString('zh-CN', { hour12: false }); } catch (e) { return ''; } })();
    return topbar({ name: 'report' }) + `<main id="main-content" tabindex="-1" class="page report-page">
      <header class="page-head report-head"><div><p class="eyebrow">LEARNING EVIDENCE / 学习证据册</p><h1>把走过的路，<br>变成看得见的证据。</h1><p class="page-lead">这里不给你排名，只把七幕的进度、选做工坊里的尝试与每一段反思如实摊开。先看故事走到了哪里，再看下一步想从哪一幕继续。</p></div><div class="report-actions no-print"><button class="btn btn-primary" type="button" data-print>打印 / 另存为 PDF</button><button class="btn" type="button" data-export>导出记录 JSON</button><button class="btn btn-ghost" type="button" data-import-trigger>导入记录</button><input type="file" data-import-file accept="application/json,.json" hidden></div></header>
      <div class="report-stamp-row"><span class="report-track t-${track.id}"><i class="chip-dot" aria-hidden="true"></i>${esc(track.name)} · ${esc(track.badge)}</span><span>记录最近更新：${esc(formDate || '尚未记录')}</span></div>
      ${S.isMemoryOnly() ? '<div class="browser-warning"><b>注意：</b>这个浏览器环境禁用了本地存储，记录只在当前打开期间有效。请用「导出记录 JSON」保存学习证据。</div>' : ''}
      <section class="report-summary"><div class="stat-card stat-main"><span class="stat-label">七幕情景进度</span><strong>${storyDone}<small> / 7 幕</small></strong><span class="stat-sub">已落幕 ${storyDone} 幕 · 选做工坊核心任务掌握 ${st.coreMastered}/${st.coreCount}${st.supported ? '，其中 ' + st.supported + ' 项在支持下完成' : ''}</span><div class="stat-meter"><span style="width:${storyDone / 7 * 100}%"></span></div></div>
        <div class="stat-card"><span class="stat-label">工坊 · 独立掌握</span><strong>${st.independent}<small> 项</small></strong><span class="stat-sub">首次提交即正确，且未展开提示</span></div>
        <div class="stat-card"><span class="stat-label">工坊 · 支持下掌握</span><strong>${st.supported}<small> 项</small></strong><span class="stat-sub">订正后或在提示、反馈支持下答对</span></div>
        <div class="stat-card"><span class="stat-label">工坊 · 尝试 / 提示</span><strong>${st.attempts}<small> 次</small></strong><span class="stat-sub">累计展开 ${st.hints} 条提示；尝试不是扣分项</span></div>
        <div class="stat-card"><span class="stat-label">前后测答对</span><strong class="stat-assess">${assessLine}</strong><span class="stat-sub"><a href="#/assess/pre">前测</a> · <a href="#/assess/post">后测</a> · 仅作对照参考</span></div>
      </section>
      ${window.FMGrowthCard ? window.FMGrowthCard.render(rec, track.id) : ''}
      <section class="report-section"><div class="section-head compact"><div><p class="eyebrow">A / 选做工坊 · 四个核心维度 + 观景</p><h2>工坊里的掌握证据</h2></div><div class="bar-legend"><span><i class="legend-dot ind"></i>独立掌握</span><span><i class="legend-dot sup"></i>支持下掌握</span></div></div><div class="report-dims">${dimCards}</div><p class="small-note">以下统计的是选做工坊中的分层任务，不计入上方七幕进度；未打开工坊、只听完故事，也完全可以。核心维度：对应与表示、性质与论证、变化与累积、建模与迁移。${track.observe.length ? '高一档的「观景直觉」来自第 3、6 幕的直觉题，不计入核心掌握率；愿你保留这份好奇。' : ''}</p></section>
      <section class="report-section"><div class="section-head compact"><div><p class="eyebrow">B / 七幕情景与工坊证据总览</p><h2>每一幕，留下了什么</h2></div><p class="section-head-note">点任意一个证据标签，可以回到对应一幕再听一次，或展开工坊继续。</p></div><div class="evidence-scroll" role="region" aria-label="七幕情景与工坊证据总览" tabindex="0"><div class="evidence-table"><div class="evidence-head"><span>幕</span><span>情景与工坊证据</span><span>反思</span></div>${rows}</div></div></section>
      <section class="report-section next-section"><div class="section-head compact"><div><p class="eyebrow">C / 下一步</p><h2>不用从头再来，<br>只去下一幕想听的戏</h2></div></div>${remaining.length ? `<div class="next-list">${nextSteps}</div><p class="small-note">还有 ${remaining.length} 幕尚未落幕。先挑一幕离你此刻最近的戏；带着问题继续走，是完全正常的。若想巩固，也可以随时展开任一幕的选做工坊。</p>` : `<div class="all-done"><span aria-hidden="true">✓</span><div><b>七幕都已经落幕。</b><p>不妨回到概念图谱，把七个画面连成一张网；也可以继续打开选做工坊留下掌握证据、完成后测对照，或者只是重看一句曾让你停顿的对白。</p></div></div>`}</section>
      <section class="report-section"><div class="section-head compact"><div><p class="eyebrow">D / 前后测</p><h2>和先前的自己比一比</h2></div><div class="report-assess-links"><a class="btn btn-small ${pre.done ? '' : 'btn-primary'}" href="#/assess/pre">${pre.done ? '查看前测结果' : '去完成前测'}</a><a class="btn btn-small ${post.done ? '' : 'btn-primary'}" href="#/assess/post">${post.done ? '查看后测结果' : '去完成后测'}</a></div></div>
        <div class="assess-pair"><div class="assess-pair-card ${pre.done ? 'is-done' : ''}"><span>前测</span><strong>${pre.done ? pre.correct + ' / ' + pre.total : '未完成'}</strong><p>开始时的快照</p></div><span class="pair-arrow" aria-hidden="true">→</span><div class="assess-pair-card ${post.done ? 'is-done' : ''}"><span>后测</span><strong>${post.done ? post.correct + ' / ' + post.total : '未完成'}</strong><p>走过一段之后的对照</p></div><div class="assess-pair-note"><p>若两次都已完成，答对题数变化为 <b>${pre.done && post.done ? post.correct - pre.correct >= 0 ? '+' : '' : ''}${pre.done && post.done ? post.correct - pre.correct : '—'}</b>。前后测各有 4 题，分别指向四个维度；它们彼此平行，但没有经过标准化等值检验，不能把差值当作因果效应或能力标签。</p><p>建议同时回看：哪些题从“不确定”变成了“能说明理由”？哪一题仍值得回到选做工坊或对应的一幕再听一遍？</p></div></div></section>
      <section class="report-section"><div class="section-head compact"><div><p class="eyebrow">E / 你的话</p><h2>反思原文</h2></div><p class="section-head-note">反思由你自愿写下，只保存在本机；自评只是给自己的路标，不算分、不计入掌握。不写也能完成全部任务。</p></div>${reflections.length ? `<div class="reflection-entries">${reflections.map(x => `<article class="reflection-entry" data-reflection-entry="${x.w.id}"><div class="refl-title"><a href="#/window/${x.w.id}">第 ${esc(x.w.num)} 窗 · ${esc(x.w.title)}</a><span>${x.text ? x.text.length + ' 字' : '仅自评'}</span></div>${x.level ? `<p class="refl-selfcheck"><span class="refl-selfcheck-tag">我的自评</span><span>我现在能做到 <b>${esc(x.level.label)}</b></span><small>${esc(x.level.desc)} · 不算分，不计入掌握</small></p>` : ''}${x.text ? `<blockquote>${esc(x.text)}</blockquote>` : '<p class="refl-only-note">还没有写下文字，只留下了此刻的自评。可以随时回到这一幕补写。</p>'}</article>`).join('')}</div>` : '<div class="empty-state"><b>还没有反思文字或自评。</b><p>回到任意一窗，在最后的「回望」里写下你的解释、一个问题，或者一个现实中的例子；也可以只选一个此刻的自评。哪怕只有两三句话，也是理解发生过的证据。</p><a class="btn btn-small" href="#/window/' + rec.currentWindowId + '">回到第 ' + esc(WMAP[rec.currentWindowId].num) + ' 窗写一写</a></div>'}
        <details class="notes-box"><summary>整段学习札记（可选）</summary><label class="sr-only" for="report-notes">整段学习札记</label><textarea id="report-notes" data-report-notes rows="4" maxlength="4000" placeholder="想把这条学习路上的发现、困惑或计划写在一起？">${esc(rec.notes || '')}</textarea><div class="reflection-foot"><span>自动保存在本机</span><span><span data-notes-count>${(rec.notes || '').length}</span> / 4000 字</span></div></details>
      </section>
      ${window.FMMotivation ? window.FMMotivation.render(rec) : ''}
      <section class="report-section manage-section no-print"><div class="section-head compact"><div><p class="eyebrow">G / 打开方式与数据</p><h2>阅读偏好与记录管理</h2></div></div><div class="manage-grid"><div class="pref-box"><h3>让页面更适合你</h3><p>偏好只影响这台设备上本页面的显示。</p><div class="pref-row"><div><b id="pref-reduce-title">减弱动态效果</b><small id="pref-reduce-note">减少过渡与闪烁；随讲演示会直接呈现结果，仍可拖动滑块或重播，工坊实验与答题不受影响。</small></div><button type="button" class="switch ${rec.prefs.reduceMotion ? 'is-on' : ''}" data-pref="reduceMotion" role="switch" aria-checked="${!!rec.prefs.reduceMotion}" aria-labelledby="pref-reduce-title pref-reduce-note"><span aria-hidden="true"></span></button></div><div class="pref-row"><div><b id="pref-space-title">更舒展的阅读字距</b><small id="pref-space-note">略微增大字距与行距，适合长时间读题。</small></div><button type="button" class="switch ${rec.prefs.dyslexic ? 'is-on' : ''}" data-pref="dyslexic" role="switch" aria-checked="${!!rec.prefs.dyslexic}" aria-labelledby="pref-space-title pref-space-note"><span aria-hidden="true"></span></button></div></div><div class="data-box"><h3>记录只在这台设备上</h3><p>不登录、不上传。换设备、清理浏览器或需要教师留档时，请先导出 JSON，再在新设备中导入。导入只接受本工具的记录格式，并会清除当前记录。</p><div class="data-actions"><button class="btn btn-small" type="button" data-export>导出记录 JSON</button><button class="btn btn-small btn-ghost danger" type="button" data-reset>清空并从封面重新开始</button></div></div></div></section>
      <footer class="report-signoff"><span class="brand-seal small" aria-hidden="true">函</span><p><b>《变化与对应》函数思想史稿</b><br>愿你不只记住“函数是什么”，也记得它是怎样被问出来的。</p></footer>
    </main>` + footer();
  }
  function bindReport() {
    root.querySelectorAll('[data-print]').forEach(b => b.addEventListener('click', () => window.print()));
    root.querySelectorAll('[data-export]').forEach(b => b.addEventListener('click', () => {
      try {
        const blob = new Blob([S.exportText()], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        const d = new Date(), ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        a.href = url; a.download = `函数思想史稿-学习记录-${ds}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast('已生成学习记录 JSON 文件，请查看浏览器的下载。', 'success');
      } catch (e) { toast('导出没有成功：' + (e.message || e), 'error'); }
    }));
    const file = root.querySelector('[data-import-file]');
    root.querySelectorAll('[data-import-trigger]').forEach(b => b.addEventListener('click', () => { if (file) file.click(); }));
    if (file) file.addEventListener('change', () => {
      const f = file.files && file.files[0]; if (!f) return;
      if (f.size > 2 * 1024 * 1024) { toast('文件太大，不像是本工具导出的学习记录。', 'error'); file.value = ''; return; }
      f.text().then(text => {
        try { S.importText(text); selectedConceptId = 'change'; toast('学习记录已导入。', 'success'); renderRoute(); }
        catch (e) { toast('导入失败：' + (e.message || e), 'error'); file.value = ''; }
      }).catch(() => { toast('读取文件失败，请再试一次。', 'error'); file.value = ''; });
    });
    root.querySelectorAll('[data-pref]').forEach(b => b.addEventListener('click', () => {
      const key = b.dataset.pref; S.update(r => { r.prefs[key] = !r.prefs[key]; }); applyPrefs();
      const y = window.scrollY; renderRoute(true); window.scrollTo(0, y);
      const next = root.querySelector(`[data-pref="${key}"]`); if (next) next.focus({ preventScroll: true });
      toast(key === 'reduceMotion' ? (S.get().prefs[key] ? '已减弱动态效果。' : '已恢复常规动态效果。') : (S.get().prefs[key] ? '已开启更舒展的阅读字距。' : '已关闭舒展字距。'), 'info');
    }));
    root.querySelectorAll('[data-reset]').forEach(b => b.addEventListener('click', resetLearningProgress));
    const notes = root.querySelector('[data-report-notes]');
    if (notes) notes.addEventListener('input', () => { const val = notes.value.slice(0, 4000); S.update(r => { r.notes = val; }); const c = root.querySelector('[data-notes-count]'); if (c) c.textContent = String(notes.value.length); });
    if (window.FMMotivation) window.FMMotivation.bind(root, S, { toast, onLearningDataChanged: refreshResetButton });
  }

  /* ---------- 教师指南 ---------- */
  function renderGuide() {
    const eps = (window.FMStory && window.FMStory.EPISODES) || {};
    const tracks = TRACK_IDS.map(id => {
      const t = C.TRACKS[id];
      const calc = { h1: '观景定位：第 3、6 幕只看切线、面积与“瞬时”的直觉；不涉及 ε–δ，也不以导数计算为考核要求。', review: '主线定位：第 3 幕由平均变化率走向瞬时变化率；导数是重点，极限、连续与定积分重意义衔接。', uni: '系统定位：第 6 幕从直觉走向严格，处理极限定义、连续与可导、中值定理、定积分与微积分基本定理。' }[id];
      const evaln = { h1: '对应唯一性、定义域/值域、式图互证、二次函数与简单建模；观景题不计核心掌握。', review: '定义域与性质、导数运算及解释、极值最值与优化、模型限度。', uni: '定义的量词与结构、严格表述、局部线性化、FTC 与模型评价。' }[id];
      return `<tr><td><span class="table-track t-${id}"><i class="chip-dot"></i><b>${esc(t.name)}</b></span><small>${esc(t.badge)} · ${esc(t.duration)}</small></td><td>${esc(t.tagline)}</td><td>${esc(calc)}</td><td>${esc(evaln)}</td></tr>`;
    }).join('');
    const winRows = C.WINDOWS.map(w => { const ep = eps[w.id] || {}; return `<tr><td><b>${esc(w.num)}</b></td><td>${esc(w.era)}</td><td><b>${esc(ep.title || w.title)}</b><small>${esc(ep.tagline || w.keyQuestion)}</small></td><td>${esc(C.LAB_META[w.id].title)}</td></tr>`; }).join('');
    return topbar({ name: 'guide' }) + `<main id="main-content" tabindex="-1" class="page guide-page">
      <header class="page-head guide-head"><p class="eyebrow">TEACHER’S NOTES / 教师指南</p><h1>设计一节课，<br>先设计学生怎样想。</h1><p class="page-lead">这不是七段互不相干的数学史故事，而是七幕有年代、有人物、有冲突的情景剧场：先入景、听对白；人物说到哪里，画境里的随讲动画就演示到哪里；遇到新概念，讲解卡把刚才看见的关系分三步说清，再用一道随堂小检试一次；在转折处做一次情境抉择，落幕时概括，想再练才走进选做工坊。主线之外还有五种可选的支撑：动画前「先猜再看」、幕旁的「今天的一问」、反思支架与四档自评、证据册里的「我的变化」，以及不露维度名的学习体验回声。以下说明怎样教、怎样看记录，以及哪些话不能由这些记录替学生说。</p><div class="guide-actions"><a class="btn btn-primary" href="#/report">打开学习证据册 <span aria-hidden="true">→</span></a><a class="btn" href="#/map">查看概念图谱</a><a class="btn btn-text" href="#/">回到封面选择路径</a></div></header>
      <section class="guide-section"><div class="section-marker"><span>01</span><div><p class="marker-kicker">一条共同的学习链</p><h2>七幕剧场里，学习怎样发生</h2></div></div><div class="flow-steps"><div class="flow-step"><span>1</span><b>入景</b><p>从时代、地点、人物处境与一句对白进入，先产生“这里有一个问题值得问”。幕旁的「今天的一问」可选读，把同一关系放回取件码、阶梯水价等日常情境。</p><small>先行组织者 · 情景认知</small></div><div class="flow-step"><span>2</span><b>随讲动画与讲解卡</b><p>动画前可以先用「先猜再看」选一个猜测，不计分，也可跳过。人物说到哪里，画境就演示到哪里：割线收拢、曲线平移、面积小条变细。关键处停在「讲解卡」，把关系分三步说清，再给一条可带走的结论；后面的随堂小检只试一次，不锁住故事。</p><small>预测激活 · 多重表征 · 精讲 · 小步反馈</small></div><div class="flow-step"><span>3</span><b>情境抉择</b><p>在转折处先说出自己的判断；故事内的回应解释“为什么”，答错不扣分，可改选或跳过。</p><small>激活旧知 · 低风险试错 · 即时反馈</small></div><div class="flow-step"><span>4</span><b>落幕</b><p>用一张卡收束结论、关系链与下一幕引线，并区分历史材料与今天的定义。</p><small>概括 · 精加工 · 元认知</small></div><div class="flow-step"><span>5</span><b>选做工坊</b><p>想再练时才展开实验台、旧日预测、分层任务、概念卡与反思。反思支架可展开，四档自评只作下一步的提示；它们和工坊练习都留下可回看的记录，但从不锁住故事。</p><small>按需练习 · 提示渐隐 · 自我调节</small></div></div><p class="small-note">可选旁支不占拍、不抢主线：「先猜再看」只存在当前页面；「今天的一问」是只读的日常延伸；「学习体验回声」在证据册里另存，不进入掌握率。</p></section>
      <section class="guide-section"><div class="section-marker"><span>02</span><div><p class="marker-kicker">教学取舍 · 把道理放进做法</p><h2>两件事一起做：步子走得动，知识留得下</h2></div></div><div class="theory-grid"><article class="theory-card behavior"><span class="theory-kicker">PRACTICE & FEEDBACK</span><h3>先让每一步走得动</h3><ul><li><b>小步子与积极反应：</b>一次只读一拍对白、一张讲解卡上的一步，或只动一个参数；动画前的「先猜再看」先唤起直觉，每一步都有清楚的下一步。</li><li><b>即时反馈与强化：</b>随堂小检与情境抉择马上给出回应和理由；工坊提交立即显示正误与解释，首次独立正确得到明确肯定，订正后答对同样被承认。</li><li><b>提示渐隐与掌握学习：</b>工坊每题有两条可按需展开的递进提示，允许多次尝试；小预测不计分，错后可以改选或在故事里继续听，跳过也不会锁住进度。</li></ul><p class="theory-note">注意：本工具不把学习者训练成只会点选项的“反应器”。故事中的回应要回到对白、画境与概念卡；建议教师追问“你为什么这样选、哪一句让你改主意”，并把理由写进反思。</p></article><article class="theory-card cognition"><span class="theory-kicker">MEANING & CONNECTION</span><h3>再让新知识挂得上、带得走</h3><ul><li><b>先行组织者与情景：</b>历史情景让人物把问题“问出来”，提供意义框架，再让对白间的随讲动画带出与直觉相冲突的证据；幕旁的「今天的一问」把取件码、阶梯水价等日常情境接进来，帮助学生挂上已有经验。</li><li><b>多重表征与双编码：</b>同一主题借助情境画面、角色对白、参数动态、解析式与表格往返转译，避免“只有一条公式”的孤岛式记忆。</li><li><b>有意义学习与元认知：</b>落幕卡与关系链帮助组织知识；反思三步支架、「我现在能做到」四档自评、前后测与「我的变化」让学生看见自己的来路；学习体验回声只帮助教师调整课堂，不评价学生。</li></ul><p class="theory-note">注意：动画与好故事本身都不等于理解。请把“你看到了什么？为什么？换成别的参数还成立吗？”作为课堂追问。学习体验回声的四维是注意力、关联、信心、满意的主观线索，不是能力分数，也不能单独证明教学有效。</p></article></div></section>
      <section class="guide-section"><div class="section-marker"><span>03</span><div><p class="marker-kicker">三档路径 · 同一张概念网</p><h2>按学习经验选择入口，而不是降低目标</h2></div></div><div class="table-scroll"><table class="guide-table track-table"><thead><tr><th>路径与对象</th><th>学习主线</th><th>微积分如何出现</th><th>证据关注点</th></tr></thead><tbody>${tracks}</tbody></table></div><p class="small-note">三档共享七幕历史情景与核心概念图，但任务的深度、数学要求与微积分定位不同。这里的“大学衔接”是高三到大学一年级的衔接入口，而不是完整微积分课程。</p></section>
      <section class="guide-section"><div class="section-marker"><span>04</span><div><p class="marker-kicker">七幕一览</p><h2>历史情境、驱动问题与可选工坊</h2></div></div><div class="table-scroll"><table class="guide-table window-table"><thead><tr><th>幕</th><th>时代</th><th>情境与驱动问题</th><th>可选工坊</th></tr></thead><tbody>${winRows}</tbody></table></div><p class="small-note">每一幕还配一条可选的「今天的一问」，关键动画前各有一道可跳过的「先猜再看」；它们与路径无关，不写学习记录，也不占拍。</p></section>
      <section class="guide-section"><div class="section-marker"><span>05</span><div><p class="marker-kicker">课堂节奏建议</p><h2>一幕可以这样展开</h2></div></div><div class="lesson-timeline"><div><span>3–5′</span><b>入景与对白</b><p>先请学生读出人物、时间、地点和第一句冲突，也可从幕旁的「今天的一问」选一个入口；不急着写定义或公式。</p></div><div><span>8–12′</span><b>对白、随讲动画与讲解卡</b><p>若动画前有先猜再看，让学生先选一个猜测，也可直接跳过；动画出现时停一停，问“你看到了什么变化？哪一句话解释了它？”遇到讲解卡就放慢：先读标题、猜一猜，再逐条读三步；随堂小检先独立选，答错允许改选并说出为什么。</p></div><div><span>3–5′</span><b>落幕概括</b><p>回到落幕卡，请学生用自己的话复述一个关系，再指出历史材料与今日定义的边界。可顺手选一个「我现在能做到」：只是下一步提示，不计分。</p></div><div><span>10–15′</span><b>选做工坊（选做）</b><p>只挑与当前课时目标相关的一题或一个实验；先独立提交，答错再读反馈、按需展开提示并订正。</p></div><div><span>2–3′</span><b>反思与出口条</b><p>写一句“今天哪一幕改变了我的想法”；可展开三步反思支架。约 2–3 分钟完成学习体验回声；它只记此刻感受，不当成绩。</p></div></div><p class="small-note">只走主线对白、随讲动画、讲解卡与两类选择，约需 10–15 分钟一幕；加做全部选做工坊会更长，不建议在一节课内赶完七幕。可按路径说明用 3–4 课时做“全览 + 重点幕精学”，其余幕留作课后。前测与后测可放在第一课时前与最后一课时后，各 5–8 分钟；「我的变化」与学习体验回声都只作参考，不排名，也不作能力判决。</p></section>
      <section class="guide-section"><div class="section-marker"><span>06</span><div><p class="marker-kicker">评价即学习证据</p><h2>怎样读证据册，而不是给它“排名”</h2></div></div><div class="evidence-rules"><div><b>七幕进度</b><p>只有走到一幕的落幕页，该幕才算完成。顶栏与证据册的“/7”只跟随当前路径；可重看、可跳过回应，不会因为一次选错或没有拖动动画而卡住。</p></div><div><b>工坊 · 独立掌握</b><p>在选做工坊中首次提交即正确，且此前没有展开提示。</p></div><div><b>工坊 · 支持下掌握</b><p>先在提示下或订正后答对；同样是有价值的学习进步。工坊统计不改变七幕进度。</p></div><div><b>尝试 / 提示次数</b><p>原始作答历史保存在导出记录中；证据册显示累计尝试和提示展开次数，不作为扣分。</p></div><div><b>观景直觉</b><p>仅高一档第 3、6 幕工坊出现，不参与核心掌握率；记入尝试但不等同于导数掌握。</p></div><div><b>前后测与「我的变化」</b><p>前后测每档 4 题、四个维度各 1 题，前后平行但未做等值/信效度检验。「我的变化」把同一位学生的前后作答并排看：分数可升可降，不是排名或能力判决。</p></div><div><b>反思与四档自评</b><p>反思原文与「我现在能做到」均为自愿，不计分，也不进入掌握率。自评随学习记录导出，只用来提醒下一步可以回到哪一拍、哪里再看一眼。</p></div><div><b>学习体验回声</b><p>12 句关于学习体验的陈述打散混排，注意、关联、信心、满意各 3 句；可只答一部分，也可整份跳过。四个维度的均分只按已答题算，不合成「动机总分」。</p></div><div><b>教师摘要</b><p>学生保存后主动下载一份可本地打印的摘要：四维已答题数、均分、原话与可追问的问题。未答题显示「未答」而不是 0 分；它仅作教学改进的参考，不是能力评价、诊断或前后测成绩。</p></div></div></section>
      <section class="guide-section"><div class="section-marker"><span>07</span><div><p class="marker-kicker">数学史的严谨边界</p><h2>把历史讲活，但不把现代概念倒灌给古人</h2></div></div><div class="prose-box"><ul><li><b>戏剧改编不是史料原文：</b>角色对白、内心活动与拟想情节是为教学理解而写的现代改编；每幕的「参考资料」会标明史实依据，并把历史人物与虚构角色同台说清楚。</li><li><b>不把“前身”说成“发明”：</b>巴比伦的平方、倒数表与奥雷姆的图形化讨论，并不是现代函数定义；它们是用今日眼光回读的“工作前史”，落幕与史料提醒会明确这一点。</li><li><b>记号不等于概念：</b>笛卡尔用方程考察曲线，并不等于发明了今日的 f(x) 记号；欧拉、狄利克雷等关于函数定义的讨论，也不宜简化成“某一天某人发明了函数”。请和学生一起看：问题变了，定义为什么也要变？</li><li><b>历史是教学情景，不是编年考试范围：</b>不考查人名、年份的机械记忆。课堂评价应回到函数概念与数学思维本身。</li></ul></div></section>
      <section class="guide-section"><div class="section-marker"><span>08</span><div><p class="marker-kicker">学习体验 · 可选，不是考卷</p><h2>感受是线索，不是分数</h2></div></div><div class="evidence-rules"><div><b>先猜再看 · 动画前的小预测</b><p>每段关键动画前有 2–3 个中性选项。选完只记自己的猜测，不判对错、不写进学习记录；也可以直接跳过看动画。</p></div><div><b>今天的一问 · 接到日常经验</b><p>每幕旁有一个可选的取件码、阶梯水价、导航等日常情境。先想一小问，卡住时展开提示，再回到本幕的关系；只读，不写记录。</p></div><div><b>我现在能做到 · 四档自评</b><p>反思旁可自愿选择「还卡着 / 能跟下来 / 能自己解释 / 能教别人」。它只是下一步的提示，不算分，也不进入掌握率。</p></div><div><b>我的变化 · 前后测并排看</b><p>证据册把前后测的四维快照并排放，并给出温和的下一步。分数可升可降；不排名，不把差值解释为因果，更不是能力判决。</p></div><div><b>学习体验回声 · 不露维度名</b><p>12 句自然陈述打散混排，1–5 分表示“有多像我”。按 ARCS 四维整理：注意、关联、信心、满意各 3 句；可只答一部分或整份跳过。</p></div><div><b>教师摘要 · 四维的用法</b><p>学生保存后主动下载本地可打印的 HTML 摘要：已答题数、仅按已答题算的均分、逐题原话与追问建议。未答显示「未答」，不是 0 分；不合成总分，不能当作能力评价或诊断。</p></div></div><p class="small-note">建议把回声当教学改进的线索，而不是给个人评分：可以追问“哪一段容易走神、哪里想再试一次”，再决定回看哪一幕或调整课堂节奏。若用于研究或公开报告，须说明样本量、自愿性并另行取得知情同意。</p></section>
      <section class="guide-section"><div class="section-marker"><span>09</span><div><p class="marker-kicker">运行与隐私</p><h2>无账号、无网络依赖、可带走的记录</h2></div></div><div class="tech-grid"><div><h3>运行</h3><p>双击本目录的 <code>index.html</code> 即可离线使用；不需要安装、构建或启动服务器。所有动画由原生 SVG 与 JavaScript 生成，字体采用系统字体。</p></div><div><h3>数据与重置</h3><p>学习记录存在此浏览器的 <code>localStorage</code> 中，不上传。换设备、清理浏览器数据前请在证据册导出 JSON；导入会覆盖当前记录。顶部「重置进度」会先确认，再清空进度、作答、前后测、反思、笔记与回声，保留减弱动态效果、舒展字距两项偏好。若浏览器禁用本地存储，页面会提示且记录仅在本次打开有效。</p></div><div><h3>给研究者的说明</h3><p>本工具是教学原型，不采集后台分析数据。教师摘要由学生主动在本机导出，不上传。若要做教学研究，请另行取得知情同意，并说明可自愿选择是否导出记录；不要把“访问时长”“点击次数”或学习感受自评当作学习效果的替代指标。</p></div></div></section>
      <div class="guide-end"><p class="eyebrow">最后一句</p><p>函数思想的历史，是“问题—表示—定义—严格要求”不断往返的历史。愿学生走完这七幕，带走的不只是七条知识，更是一种遇到变化时想问“谁跟着谁变、怎样变、为什么能说清楚”的习惯。</p><a class="btn btn-primary" href="#/">选择一条路径，开始入幕 <span aria-hidden="true">→</span></a></div>
    </main>` + footer();
  }

  /* ---------- 指南小窗口 ---------- */
  function guideWindowKind(kind) {
    return kind === 'learn'
      ? { title: '学习指南', sub: 'FIELD GUIDE · 学生与自学者', glyph: '学' }
      : { title: '教师指南', sub: "TEACHER'S NOTES · 排演手记", glyph: '师' };
  }
  function ensureGuideDialog() {
    if (guideDialog) return guideDialog;
    const d = document.createElement('dialog');
    d.className = 'guide-window';
    d.id = 'guide-window';
    d.setAttribute('aria-labelledby', 'guide-window-title');
    d.innerHTML = `<div class="guide-window-frame">
        <header class="guide-window-chrome">
          <span class="gw-glyph" aria-hidden="true" data-guide-glyph>师</span>
          <div class="gw-heading"><strong class="gw-title" id="guide-window-title">指南</strong><span class="gw-sub" data-guide-sub></span></div>
          <button type="button" class="gw-close" data-guide-close aria-label="关闭指南小窗"><span class="gw-close-word">关闭</span><span class="gw-key" aria-hidden="true">Esc</span><span class="gw-close-x" aria-hidden="true">×</span></button>
        </header>
        <div class="guide-window-scroll" tabindex="0" aria-label="指南正文">
          <div class="guide-window-content" data-guide-content></div>
        </div>
      </div>`;
    d.addEventListener('close', finishGuideClose);
    d.addEventListener('click', ev => {
      if (ev.target === d) { closeGuideWindow(true); return; }
      const hit = ev.target instanceof Element ? ev.target.closest('[data-guide-close],[data-guide-jump]') : null;
      if (!hit) return;
      if (hit.hasAttribute('data-guide-close')) { ev.preventDefault(); closeGuideWindow(true); return; }
      const dest = d.querySelector('#' + hit.dataset.guideJump);
      if (dest) dest.scrollIntoView({ behavior: document.body.classList.contains('reduce-motion') ? 'auto' : 'smooth', block: 'start' });
    });
    document.body.appendChild(d);
    guideDialog = d;
    return d;
  }
  function finishGuideClose() {
    if (!guideKind || !guideDialog) return;
    const restore = guideLastFocus;
    if (currentRoute && currentRoute.name === 'guide') {
      // 兼容旧的 #/guide 书签：关闭窗口后回到首页，而不是再渲染一层普通指南页。
      currentRoute = { name: 'home' };
      try { history.replaceState(null, '', location.pathname + location.search + '#/'); } catch (e) { /* ignore */ }
    }
    guideKind = '';
    if (guideDialog) guideDialog.removeAttribute('data-guide-kind');
    document.documentElement.classList.remove('guide-window-locked');
    document.body.style.paddingRight = '';
    if (currentRoute && currentRoute.name === 'home') {
      document.body.classList.remove('route-inner');
      document.body.classList.add('route-home');
    }
    guideLastFocus = null;
    if (restore && document.contains(restore) && typeof restore.focus === 'function') {
      restore.focus({ preventScroll: true });
    }
  }
  function closeGuideWindow(restoreFocus) {
    if (!guideDialog || !guideDialog.open) return;
    if (!restoreFocus) guideLastFocus = null;
    guideDialog.close();
    finishGuideClose();
  }
  function openGuideWindow(kind, opener) {
    const d = ensureGuideDialog();
    if (d.open) return;
    kind = kind === 'learn' ? 'learn' : 'teacher';
    const meta = guideWindowKind(kind);
    guideKind = kind;
    guideLastFocus = opener || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    d.dataset.guideKind = kind;
    d.querySelector('#guide-window-title').textContent = meta.title;
    d.querySelector('[data-guide-sub]').textContent = meta.sub;
    d.querySelector('[data-guide-glyph]').textContent = meta.glyph;
    const content = d.querySelector('[data-guide-content]');
    content.className = 'guide-window-content' + (kind === 'teacher' ? ' guide-page' : '');
    if (kind === 'learn') {
      content.innerHTML = typeof window.FMLearnGuideHTML === 'function'
        ? window.FMLearnGuideHTML()
        : '<div class="learn-guide"><div class="lg-hero"><p class="lg-kicker">FIELD GUIDE</p><h1>学习指南</h1><p class="lg-lead">学习指南暂时没有加载。请刷新页面，或稍后再试。</p></div></div>';
    } else {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderGuide();
      const main = tmp.querySelector('#main-content');
      content.innerHTML = main ? main.innerHTML : '<p>教师指南暂时没有加载，请刷新页面重试。</p>';
    }
    const scroller = d.querySelector('.guide-window-scroll');
    scroller.setAttribute('aria-label', meta.title + '正文');
    scroller.scrollTop = 0;
    document.body.classList.remove('route-home');
    document.body.classList.add('route-inner');
    document.documentElement.classList.add('guide-window-locked');
    const gap = window.innerWidth - document.documentElement.clientWidth;
    if (gap > 0) document.body.style.paddingRight = gap + 'px';
    d.showModal();
    // 复用同一扇 dialog 时，关闭状态下的 scrollTop 赋值会被忽略；显示后须再归零。
    scroller.scrollTop = 0;
    const close = d.querySelector('.gw-close');
    if (close) close.focus({ preventScroll: true });
  }
  document.addEventListener('click', ev => {
    const opener = ev.target instanceof Element ? ev.target.closest('[data-guide-open]') : null;
    if (!opener) return;
    ev.preventDefault();
    openGuideWindow(opener.dataset.guideOpen, opener);
  });
  document.addEventListener('click', ev => {
    const link = ev.target instanceof Element ? ev.target.closest('.guide-window a[href^="#"]') : null;
    if (!link) return;
    const dest = new URL(link.getAttribute('href'), location.href);
    if (dest.href === location.href) { ev.preventDefault(); closeGuideWindow(true); }
  });

  /* ---------- 路由 ---------- */
  function parseHash() {
    let raw = location.hash.replace(/^#\/?/, '');
    try { raw = decodeURIComponent(raw); } catch (e) { /* ignore malformed hash */ }
    const p = raw.split('/').filter(Boolean);
    if (!p.length) return { name: 'home' };
    if (p[0] === 'window' && WMAP[p[1]]) return { name: 'window', id: p[1] };
    if (p[0] === 'map') return { name: 'map' };
    if (p[0] === 'report') return { name: 'report' };
    if (p[0] === 'guide') return { name: 'guide' };
    if (p[0] === 'assess' && (p[1] === 'pre' || p[1] === 'post')) return { name: 'assess', kind: p[1], nav: 'report' };
    return { name: 'home' };
  }
  function titleFor(route) {
    if (route.name === 'home') return '函数思想史稿 · 变化与对应';
    if (route.name === 'window') return `第 ${WMAP[route.id].num} 幕 · ${WMAP[route.id].title} · 函数思想史稿`;
    if (route.name === 'map') return '概念图谱 · 函数思想史稿';
    if (route.name === 'report') return '学习证据册 · 函数思想史稿';
    if (route.name === 'guide') return '教师指南 · 函数思想史稿';
    if (route.name === 'assess') return (route.kind === 'pre' ? '前测' : '后测') + ' · 函数思想史稿';
    return '函数思想史稿';
  }
  function destroyLab() { if (labHandle) { try { if (typeof labHandle.destroy === 'function') labHandle.destroy(); } catch (e) { /* noop */ } labHandle = null; } }
  function destroyStory() { if (storyHandle) { try { if (typeof storyHandle.destroy === 'function') storyHandle.destroy(); } catch (e) { /* noop */ } storyHandle = null; } }
  function renderRoute(keepScroll, moveFocus) {
    destroyStory(); destroyLab(); applyPrefs();
    const route = parseHash(); currentRoute = route;
    // 旧 #/guide 书签被接成首页上的教师指南小窗，关闭后留下首页。
    const surface = route.name === 'guide' ? 'home' : route.name;
    document.body.classList.toggle('route-home', surface === 'home');
    document.body.classList.toggle('route-inner', surface !== 'home');
    document.body.dataset.view = route.name;
    const themeMeta = document.querySelector('meta[name="theme-color"]'); if (themeMeta) themeMeta.setAttribute('content', '#061411');
    if (surface === 'home') { root.innerHTML = renderHome(); bindHome(); }
    else if (route.name === 'window') { root.innerHTML = renderWindow(route.id); bindWindow(route.id); }
    else if (route.name === 'map') { root.innerHTML = renderMap(); bindMap(); }
    else if (route.name === 'report') { root.innerHTML = renderReport(); bindReport(); }
    else if (route.name === 'assess') { root.innerHTML = renderAssessment(route.kind); bindAssessment(route.kind); }
    document.title = titleFor(route);
    if (!keepScroll) window.scrollTo(0, 0);
    if (route.name === 'guide') { openGuideWindow('teacher', null); return; }
    if (moveFocus) { const main = document.getElementById('main-content'); if (main) main.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', () => {
    if (guideDialog && guideDialog.open) {
      // 让窗口的关闭恢复逻辑看到“即将去往”的页面，避免旧 #/guide 的清理逻辑覆盖新地址。
      currentRoute = parseHash();
      closeGuideWindow(false);
    }
    renderRoute(false, true);
  });
  root.addEventListener('click', ev => {
    const btn = ev.target.closest ? ev.target.closest('[data-reset-progress]') : null;
    if (btn && !btn.disabled) resetLearningProgress();
  });
  // 「跳到正文」只移动键盘焦点，不改变 hash；否则 SPA 会把 #main-content 当成未知路由。
  document.querySelectorAll('.skip-link').forEach(a => a.addEventListener('click', ev => {
    ev.preventDefault();
    const main = document.getElementById('main-content');
    if (main) main.focus();
  }));
  renderRoute();
})();
