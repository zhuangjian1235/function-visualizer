/* 《变化与对应》第三版 · 七幕视觉小说引擎。
   讲解发生在对白里：人物说到哪里，旁边的画境就自动演示到哪里。
   动画属于这一句对白，不单独占一拍，不设“做完才能继续”的门槛。 */
(function () {
  'use strict';
  const S = window.FMStore, C = window.FMContent, E = window.FMStory, V = window.FMStoryVisuals, D = window.FMStoryDemos, P = window.FMStoryPredict;
  const TRACK_IDS = ['h1', 'review', 'uni'];
  const FLOW_VERSION = 4;
  const DEMO_MAPS = new WeakMap();
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function storeKey(wid, trackId) { return trackId + ':' + wid; }
  function blank() { return { flowVersion: FLOW_VERSION, step: 0, done: false, choices: {}, demos: {}, completedAt: null }; }
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return blank();
    const s = Object.assign(blank(), raw);
    if (raw.flowVersion !== FLOW_VERSION) { s.flowVersion = FLOW_VERSION; s.step = 0; s.done = false; s.completedAt = null; }
    if (!s.choices || typeof s.choices !== 'object') s.choices = {};
    if (!s.demos || typeof s.demos !== 'object') s.demos = {};
    return s;
  }
  function stateOf(wid, trackId) {
    const rec = S.get();
    const key = storeKey(wid, trackId), raw = rec.story && rec.story[key];
    if (raw && raw.flowVersion !== FLOW_VERSION) {
      // 讲解流程升级后，旧拍号不再指代同一个位置：立刻把归零后的状态写回，
      // 否则存储里残留的 done:true 会让顶栏 / 证据册把旧进度误算成新课已完成。
      const migrated = normalize(raw);
      S.update(r => { r.story = r.story || {}; r.story[key] = migrated; });
      return migrated;
    }
    return normalize(raw);
  }
  function saveState(wid, trackId, mutate) {
    S.update(r => {
      r.story = r.story || {};
      const key = storeKey(wid, trackId);
      const cur = normalize(r.story[key]);
      mutate(cur);
      cur.flowVersion = FLOW_VERSION;
      r.story[key] = cur;
    });
  }
  function doneCount(trackId) {
    const rec = S.get();
    return C.WINDOWS.filter(w => normalize(rec.story && rec.story[storeKey(w.id, trackId)]).done).length;
  }
  function allowed(b, trackId) { return !b.only || (Array.isArray(b.only) ? b.only : [b.only]).includes(trackId); }

  /* 把旧版独立的 demo 拍，改挂到它紧邻的上一句对白；不再单独出现在时间线里。
     这样 v1/v2 的数学讲解数据完整保留，界面却只推进“对白/选择”两种拍。 */
  function demoMapFor(ep) {
    if (DEMO_MAPS.has(ep)) return DEMO_MAPS.get(ep);
    const map = new Map(); let lastLine = null;
    (ep.beats || []).forEach(b => {
      if (b.type === 'line') lastLine = b;
      else if (b.type === 'demo' && lastLine) map.set(lastLine, b);
    });
    DEMO_MAPS.set(ep, map);
    return map;
  }
  function demoFor(ep, beat, trackId) {
    const found = beat ? demoMapFor(ep).get(beat) : null;
    return found && allowed(found, trackId) ? found : null;
  }
  function beatsOf(ep, trackId) {
    return ep.beats.filter(b => b.type !== 'demo' && allowed(b, trackId));
  }
  function castOf(ep, id) { return (ep.cast || []).find(c => c.id === id) || { name: '旁白', role: '画外音', seal: '幕', tone: 'ink' }; }
  function shuffledIndices(n, seed) {
    const a = Array.from({ length: n }, (_, i) => i);
    let x = 2166136261;
    for (let i = 0; i < seed.length; i++) { x ^= seed.charCodeAt(i); x = Math.imul(x, 16777619); }
    for (let i = n - 1; i > 0; i--) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function journey(wid, trackId) {
    const rec = S.get();
    return `<nav class="story-journey vn-journey" aria-label="七幕进度">${C.WINDOWS.map(w => {
      const done = rec.story && rec.story[storeKey(w.id, trackId)] && rec.story[storeKey(w.id, trackId)].done;
      return `<a class="story-step ${w.id === wid ? 'is-current' : ''} ${done ? 'is-done' : ''}" href="#/window/${w.id}" ${w.id === wid ? 'aria-current="page"' : ''} title="${esc(w.num)} · ${esc(w.title)}" aria-label="第 ${esc(w.num)} 幕「${esc(w.title)}」${done ? '，已完成' : ''}"><span>${esc(w.num)}</span><i aria-hidden="true">${done ? '✓' : ''}</i></a>`;
    }).join('')}</nav>`;
  }
  function lastSpeakers(beats, step) {
    const out = [];
    for (let i = Math.min(step, beats.length) - 1; i >= 0 && out.length < 2; i--) {
      const b = beats[i];
      if (b.type === 'line' && b.who !== 'narrator' && !out.includes(b.who)) out.push(b.who);
    }
    return out;
  }
  function portrait(id, label, cls) {
    if (!id) return '';
    const inline = window.FMInlineAssets && window.FMInlineAssets.characters && window.FMInlineAssets.characters[id];
    const src = inline || `art/characters/${esc(id)}.svg`;
    return `<figure class="vn-portrait ${cls || ''}" data-character="${esc(id)}"><img src="${esc(src)}" alt="${esc(label || '')}" draggable="false"></figure>`;
  }
  function speakerBar(ep, who) {
    const c = castOf(ep, who);
    return `<div class="vn-speaker-bar is-${esc(c.tone || 'ink')}">
      <span class="vn-seal" aria-hidden="true">${esc(c.seal)}</span>
      <div><b class="vn-speaker-name">${esc(c.name)}</b><span class="vn-speaker-role">${esc(c.role)}</span></div>
    </div>`;
  }
  function visualCaption(key) {
    return ({ 'w1-tablet': '泥板上的平方与立方', 'w1-oresme': '强度随延展展开', 'w2-parabola': '一条抛物线', 'w2-abs': 'V 形的绝对值函数', 'w2-review': '两种形状，都是函数', 'w2-circle': '一个 x，两个 y', 'w3-secant': '割线向切线靠拢', 'w3-area': '面积和小条', 'w4-string': '拨弦的波形', 'w4-wave': '振动模式的叠加', 'w4-domain': '先申明定义域', 'w5-heat': '一根杆的温度分布', 'w5-arrows': '平方对应的箭头图', 'w5-piecewise': '分段给出的对应', 'w5-dirichlet': '处处不连续的 D(x)', 'w6-hole': '空心点与极限', 'w6-epsilon': '误差带与邻域', 'w6-corner': '尖角处没有唯一切线', 'w6-area': '黎曼和与面积', 'w7-garden': '靠墙苗圃的模型', 'w7-tea': '热茶冷却曲线', 'w7-drug': '血药浓度曲线' })[key] || '函数思想的一页';
  }
  function predictGateHtml(pred) {
    return `<section class="vn-predict" data-predict-gate aria-labelledby="story-predict-title">
      <p class="vn-predict-kicker"><span>先猜再看</span><i aria-hidden="true">·</i>不计分，不记入证据册</p>
      <h2 class="vn-predict-prompt" id="story-predict-title">${esc(pred.prompt)}</h2>
      <div class="vn-predict-options" role="group" aria-label="选一个最接近你想法的猜测">
        ${pred.options.map((text, i) => `<button type="button" class="vn-predict-option" data-predict-option="${i}"><span class="opt-letter" aria-hidden="true">${'ABC'[i]}</span><span>${esc(text)}</span></button>`).join('')}
      </div>
      <div class="vn-predict-foot">
        <p class="vn-predict-note" id="story-predict-note">猜得不一样也没关系。不想猜，可以直接看动画。</p>
        <button type="button" class="vn-predict-skip" data-predict-skip>直接看动画 <span aria-hidden="true">→</span></button>
      </div>
    </section>`;
  }
  function predictDoneHtml(pred, rec) {
    const chosen = rec && Number.isInteger(rec.choice) ? pred.options[rec.choice] : null;
    return `<div class="vn-predict-done" data-predict-feedback tabindex="-1">
      <span class="vn-predict-done-mark" aria-hidden="true">${chosen ? '猜' : '看'}</span>
      <div><p class="vn-predict-done-title">${chosen ? '你的猜测 · 不计分' : '这次先不猜'}</p><p class="vn-predict-done-text">${chosen ? esc(chosen) : esc(P.SKIP_REPLY)}</p></div>
    </div>`;
  }

  function mount(root, options) {
    options = options || {};
    const wid = options.wid, trackId = options.trackId;
    const ep = E.EPISODES[wid];
    const beats = beatsOf(ep, trackId);
    let demoHandle = null;
    let lastPortraitVoice = null;
    let destroyed = false;

    function stopDemo() { if (demoHandle) { try { demoHandle.destroy(); } catch (e) { /* noop */ } demoHandle = null; } }
    function stepNow() { return Math.max(0, Math.min(beats.length, Number(stateOf(wid, trackId).step) || 0)); }
    function advancesTo(step, focusSelector) {
      stopDemo();
      saveState(wid, trackId, s => {
        s.step = step;
        if (step >= beats.length) {
          s.done = true;
          if (!s.completedAt) s.completedAt = new Date().toISOString();
        }
      });
      if (typeof options.onProgress === 'function') options.onProgress();
      render(focusSelector || '#story-beat-heading');
    }
    function next() { const step = stepNow(); if (step < beats.length) advancesTo(step + 1); }
    function prev() { const step = stepNow(); if (step > 0) advancesTo(step - 1); }
    function predictionDemo() {
      const step = stepNow(), beat = beats[step];
      return beat ? demoFor(ep, beat, trackId) : null;
    }

    function bindStory() {
      const nextBtn = root.querySelector('[data-story-next]');
      const prevBtn = root.querySelector('[data-story-prev]');
      const replay = root.querySelector('[data-story-replay]');
      if (nextBtn) nextBtn.addEventListener('click', next);
      if (prevBtn) prevBtn.addEventListener('click', prev);
      if (replay) replay.addEventListener('click', () => advancesTo(0, '#story-beat-heading'));
      root.querySelectorAll('[data-story-option]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.storyOption);
        const step = stepNow(), beat = beats[step]; if (!beat || beat.type !== 'choice') return;
        saveState(wid, trackId, s => { s.choices = s.choices || {}; s.choices[beat.id] = idx; });
        if (typeof options.onProgress === 'function') options.onProgress();
        render('[data-choice-feedback]');
      }));
      root.querySelectorAll('[data-predict-option]').forEach(btn => btn.addEventListener('click', () => {
        const demo = predictionDemo(); if (!demo || !P) return;
        const picked = Number(btn.dataset.predictOption);
        if (!Number.isInteger(picked)) return;
        P.resolve(wid, demo.id, trackId, picked);
        render('[data-predict-feedback]');
        const live = root.querySelector('[data-story-live]');
        if (live) live.textContent = P.NEUTRAL;
      }));
      const skipPredict = root.querySelector('[data-predict-skip]');
      if (skipPredict) skipPredict.addEventListener('click', () => {
        const demo = predictionDemo(); if (!demo || !P) return;
        P.resolve(wid, demo.id, trackId, null);
        render('[data-story-demo-play]');
        const live = root.querySelector('[data-story-live]');
        if (live) live.textContent = P.SKIP_REPLY;
      });
    }

    function render(focusSelector) {
      if (destroyed) return;
      stopDemo();
      const state = stateOf(wid, trackId);
      const step = stepNow(), n = beats.length;
      const isFinale = step >= n;
      const beat = isFinale ? null : beats[step];
      const demoBeat = beat ? demoFor(ep, beat, trackId) : null;
      const prediction = demoBeat && P ? P.forDemo(wid, demoBeat.id, trackId) : null;
      const predictionState = prediction ? P.getState(wid, demoBeat.id, trackId) : null;
      const awaitingPrediction = !!prediction && !predictionState;
      const prevBeat = step > 0 ? beats[step - 1] : null;
      const visualKey = (beat && beat.visual) || (prevBeat && prevBeat.visual) || (beats[beats.length - 1] || {}).visual || 'w1-tablet';
      const allDone = !!state.done;
      const num = WMAPnum(wid), nextWid = nextWindowId(wid);
      let board = '', dialogue = '', speakerId = null, listening = false;

      if (isFinale) {
        dialogue = `<section class="vn-finale" aria-labelledby="story-beat-heading">
          <div class="vn-finale-head"><span class="vn-seal finale-seal" aria-hidden="true">终</span><div><p class="vn-kicker">第 ${esc(num)} 幕 · 落幕</p><h2 id="story-beat-heading" tabindex="-1">${esc(ep.debrief.title)}</h2></div></div>
          <p class="vn-lead">${esc(ep.debrief.closing)}</p>
          <ul class="vn-points">${ep.debrief.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
          <div class="vn-bridge"><span>下一幕的引线</span><p>${esc(ep.debrief.bridge)}</p></div>
          <div class="vn-finale-actions">
            ${nextWid ? `<a class="btn btn-primary" href="#/window/${nextWid}">下一幕 <span aria-hidden="true">→</span></a>` : `<a class="btn btn-primary" href="#/report">回看学习证据册 <span aria-hidden="true">→</span></a>`}
            <button class="btn btn-ghost" type="button" data-story-replay>重看这一幕</button>
            <a class="vn-text-link" href="#/report">回看学习证据册</a>
          </div>
          <p class="vn-finale-note">场景与人物对白为教学改编 · 阅读、选择与工坊记录只保存在你的设备上</p>
        </section>`;
      } else if (beat.type === 'line') {
        const c = castOf(ep, beat.who);
        const isNarr = beat.who === 'narrator';
        if (!isNarr) speakerId = beat.who; else { const seen = lastSpeakers(beats, step); speakerId = seen[0] || null; listening = true; }
        dialogue = `${speakerBar(ep, beat.who)}
          <h2 class="sr-only" id="story-beat-heading" tabindex="-1">${esc(c.name)}的对白</h2>
          <p class="vn-prose ${isNarr ? 'is-narration' : ''}">${esc(beat.text)}</p>`;
      } else if (beat.type === 'teach') {
        const seen = lastSpeakers(beats, step); speakerId = seen[0] || null; listening = true;
        const steps = Array.isArray(beat.steps) ? beat.steps : [];
        const formulas = Array.isArray(beat.formula) ? beat.formula : (beat.formula ? [beat.formula] : []);
        dialogue = `<div class="vn-teach" data-story-teach>
          <div class="vn-teach-head"><span class="vn-teach-mark" aria-hidden="true">讲</span><div>
            <p class="vn-teach-kicker">${esc(beat.kicker || '讲解卡 · 把这一步讲清楚')}</p>
            <h2 id="story-beat-heading" tabindex="-1">${esc(beat.title)}</h2>
          </div></div>
          ${beat.lead ? `<p class="vn-teach-lead">${esc(beat.lead)}</p>` : ''}
          ${steps.length ? `<ol class="vn-teach-steps">${steps.map((s, i) => `<li><span class="vn-teach-num" aria-hidden="true">${i + 1}</span><div><b>${esc(s.label)}</b><p>${esc(s.text)}</p></div></li>`).join('')}</ol>` : ''}
          ${formulas.length ? `<div class="vn-teach-formula">${formulas.map(f => `<span>${esc(f)}</span>`).join('')}</div>` : ''}
          ${beat.note ? `<p class="vn-teach-note">${esc(beat.note)}</p>` : ''}
          ${beat.takeaway ? `<p class="vn-teach-takeaway"><span>这一步，先收住</span><b>${esc(beat.takeaway)}</b></p>` : ''}
        </div>`;
      } else if (beat.type === 'choice') {
        const chosen = state.choices ? state.choices[beat.id] : undefined;
        const chosenIdx = Number.isInteger(chosen) ? chosen : -1;
        const correctIdx = beat.options.findIndex(o => o.correct);
        const solved = chosenIdx === correctIdx;
        const chosenOk = chosenIdx >= 0 && chosenIdx < beat.options.length ? beat.options[chosenIdx] : null;
        const order = shuffledIndices(beat.options.length, wid + '|' + trackId + '|' + beat.id);
        const letters = 'ABCDEFGH';
        const seen = lastSpeakers(beats, step); speakerId = seen[0] || null; listening = true;
        dialogue = `<div class="vn-choice-head"><span class="vn-turn-label">${beat.kind === 'branch' ? '情境抉择' : '随堂一问'} · 轮到你的回应</span><h2 id="story-beat-heading" tabindex="-1">${esc(beat.title)}</h2></div>
          <p class="vn-prose vn-choice-prompt">${esc(beat.prompt)}</p>
          <div class="vn-options" role="group" aria-label="${esc(beat.title)}">
            ${order.map((idx, pos) => { const o = beat.options[idx]; const isChosen = chosenIdx === idx; const cls = isChosen ? (o.correct ? 'is-correct' : 'is-wrong') : ''; return `<button type="button" class="vn-option ${cls}" data-story-option="${idx}" ${solved ? 'disabled' : ''}><span class="opt-letter">${letters[pos]}</span><span>${esc(o.text)}</span></button>`; }).join('')}
          </div>
          ${chosenOk ? `<div class="vn-reply ${chosenOk.correct ? 'is-right' : 'is-wrong'}" data-choice-feedback tabindex="-1">
            <span class="reply-mark" aria-hidden="true">${chosenOk.correct ? '✓' : '↻'}</span><div><b>${chosenOk.correct ? '对话里的回声 · 你说到了关键' : '故事里的回声 · 再想一步'}</b><p>${esc(chosenOk.reply)}</p></div></div>` : ''}
          <p class="vn-choice-note">选一句最贴近你想法的回应，看看人物怎么接话。不记分；也可以直接继续听讲。</p>`;
      }

      const predictHtml = prediction ? (predictionState ? predictDoneHtml(prediction, predictionState) : predictGateHtml(prediction)) : '';
      const boardHtml = isFinale ? '' : `<aside class="vn-board ${demoBeat ? 'is-demo' : 'is-note'} ${awaitingPrediction ? 'is-predicting' : ''}" aria-label="${demoBeat ? (awaitingPrediction ? '先猜再看' : '随讲动画') : (beat.type === 'teach' ? '图解旁注' : '画境旁注')}">
        <div class="vn-board-label"><span>${demoBeat ? (awaitingPrediction ? '先猜再看 · 不计分的小预测' : '随讲动画 · 随对白自动播放') : (beat.type === 'teach' ? '图解旁注 · 配合讲解卡' : '画境旁注')}</span><i aria-hidden="true"></i></div>
        <div class="vn-board-body">${demoBeat ? `${predictHtml}${awaitingPrediction ? '' : '<div data-demo-mount class="vn-demo-mount"></div>'}` : `<div class="vn-static-art">${V.render(visualKey)}</div><p class="vn-board-caption">${esc(visualCaption(visualKey))}</p>`}</div>
      </aside>`;
      const seen = lastSpeakers(beats, step);
      let mainSpeaker = speakerId, secondSpeaker = null;
      if (beat && beat.type === 'line' && beat.who !== 'narrator') mainSpeaker = beat.who;
      const previousOther = seen.find(id => id !== mainSpeaker) || null;
      if (previousOther) secondSpeaker = previousOther;
      const activeIsLine = beat && beat.type === 'line' && beat.who !== 'narrator';
      // 只为“真正的换人”安排一次轻入场；同一人连续说十句也只亮一次。
      const portraitEnter = activeIsLine && mainSpeaker && mainSpeaker !== lastPortraitVoice;
      const portraits = isFinale ? '' : `${portrait(mainSpeaker, castOf(ep, mainSpeaker || 'narrator').name, `is-main ${portraitEnter ? 'is-entering' : ''} ${activeIsLine && mainSpeaker === beat.who ? 'is-speaking' : 'is-listening'}`)}${portrait(secondSpeaker, castOf(ep, secondSpeaker).name, 'is-second')}`;

      const progressRatio = isFinale ? 1 : Math.round(((step + 1) / n) * 10000) / 10000;
      const dots = beats.map((b, i) => `<span class="vn-dot ${i === step ? 'is-current' : i < step ? 'is-past' : ''}" aria-hidden="true"></span>`).join('');
      const tail = isFinale ? '' : `<footer class="vn-controls">
        <button class="vn-prev" type="button" data-story-prev ${step <= 0 ? 'disabled' : ''}><span aria-hidden="true">←</span> 上一句</button>
        <div class="vn-meter"><div class="vn-dots">${dots}</div><div class="vn-progress"><span style="transform:scaleX(${progressRatio})"></span></div><span class="vn-count">第 ${step + 1} / ${n} 拍</span></div>
        <button class="btn vn-next" type="button" data-story-next>${isFinale ? '让这一幕落幕' : step === n - 1 ? (beat && beat.type === 'choice' ? '带着你的回应，让这一幕落幕 →' : '继续 →') : '继续 →'}</button>
      </footer>`;

      root.innerHTML = `<div class="vn-shell ${isFinale ? 'is-finale' : ''}" data-story-window="${esc(wid)}" data-story-track="${esc(trackId)}" data-story-step="${step}">
        <section class="vn-stage scene-${esc(wid)} ${isFinale ? 'has-finale' : ''} ${demoBeat ? 'has-live-demo' : ''} ${beat && beat.type === 'teach' ? 'has-lesson' : ''}" aria-label="第 ${esc(num)} 幕「${esc(ep.title)}」">
          <div class="vn-backdrop" aria-hidden="true"></div><div class="vn-shade" aria-hidden="true"></div>
          <header class="vn-scene-head">
            <div class="vn-scene-title"><p class="vn-kicker">数学史情景剧场 <span>·</span> 第 ${esc(num)} 幕</p><h1>${esc(ep.title)}</h1><p class="vn-tagline">${esc(ep.tagline)}</p></div>
            <div class="vn-scene-right"><div class="vn-meta"><span>${esc(ep.time)}</span><i aria-hidden="true">·</i><span>${esc(ep.place)}</span></div>${journey(wid, trackId)}</div>
          </header>
          <div class="vn-actors" aria-hidden="true">${portraits}</div>
          <div class="vn-deck ${isFinale ? 'is-solo' : ''}">
            ${boardHtml}
            <div class="vn-dialogue-wrap">
              ${options.takeaway && !isFinale && beat && beat.type !== 'teach' ? `<p class="vn-takeaway"><span>本路径的凝视点</span>${esc(options.takeaway)}</p>` : ''}
              <section class="vn-dialogue ${isFinale ? 'is-finale' : ''} ${beat && beat.type === 'teach' ? 'is-teach' : ''}" aria-label="${isFinale ? '本幕小结' : (beat && beat.type === 'teach' ? '知识讲解' : '情景对白')}">
                ${dialogue}
              </section>
              ${allDone && !isFinale ? `<p class="vn-revisit">这一幕已落幕。你正在重看其中的一个片段。</p>` : ''}
            </div>
          </div>
          ${tail}
          <span class="sr-only" aria-live="polite" data-story-live></span>
        </section>
        <div class="vn-footnote"><span>对白为教学改编 · 历史人物与虚构角色同台</span><span>学习记录只保存在你的这台设备</span></div>
      </div>`;

      lastPortraitVoice = isFinale ? null : (mainSpeaker || null);
      bindStory();
      const live = root.querySelector('[data-story-live]');
      if (live) {
        if (isFinale) live.textContent = `第 ${num} 幕落幕：${ep.debrief.title}`;
        else if (beat.type === 'line') live.textContent = `${castOf(ep, beat.who).name}：${beat.text}`;
        else if (beat.type === 'teach') live.textContent = `讲解：${beat.title}。${beat.lead || ''} ${beat.takeaway || ''}`;
        else {
          const chosen = state.choices && state.choices[beat.id];
          const ok = Number.isInteger(chosen) ? beat.options[chosen] : null;
          live.textContent = ok ? `${ok.correct ? '你说到了关键。' : '故事里的回声：再想一步。'}${ok.reply}` : `轮到你的回应：${beat.title}。${beat.prompt}`;
        }
      }
      if (live && awaitingPrediction) live.textContent += ` 先猜再看：${prediction.prompt} 选一个猜测，或直接看动画。`;

      if (demoBeat && !awaitingPrediction) {
        const mountEl = root.querySelector('[data-demo-mount]');
        const saved = (state.demos && state.demos[demoBeat.id]) || {};
        demoHandle = D.mount(mountEl, demoBeat.demo, {
          value: saved.v, completed: !!saved.done, autoplay: true,
          onState(v, done) {
            saveState(wid, trackId, s => { s.demos = s.demos || {}; s.demos[demoBeat.id] = { v: Number.isFinite(v) ? Number(v) : 0, done: !!done }; });
          }
        });
      }
      if (focusSelector) {
        requestAnimationFrame(() => { const target = root.querySelector(focusSelector); if (target && !target.disabled) target.focus({ preventScroll: true }); });
      }
    }
    function nextWindowId(w) { const i = C.WINDOWS.findIndex(x => x.id === w); return i >= 0 && i < C.WINDOWS.length - 1 ? C.WINDOWS[i + 1].id : null; }
    function WMAPnum(w) { const x = C.WINDOWS.find(y => y.id === w); return x ? x.num : w; }

    render();
    return {
      destroy() { destroyed = true; stopDemo(); },
      refresh() { if (!destroyed) render(); }
    };
  }

  window.FMStoryApp = { mount, doneCount, beatsOf, storeKey, demoFor, version: FLOW_VERSION };
})();
