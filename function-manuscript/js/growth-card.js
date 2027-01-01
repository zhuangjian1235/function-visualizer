/* 《变化与对应》· 证据册「我的变化」成长叙事卡
   只读派生自现有学习记录与前后测结果：不新增存储字段，不改导入/导出/重置结构。
   可单独移除本文件、对应样式和 app.js 中的一行调用，不影响证据册其他模块。 */
(function () {
  'use strict';
  const CORE_DIMS = ['concept', 'property', 'change', 'model'];
  const FALLBACK_LABELS = { concept: '对应与表示', property: '性质与论证', change: '变化与累积', model: '建模与迁移' };
  const TAGS = { up: '这次答对', down: '这次没答对', 'keep-right': '保持答对', 'keep-miss': '仍有疑问', none: '还待对照' };
  const MARKS = { right: '✓', wrong: '×', partial: '◐', none: '—' };
  const MARKS_WORD = { right: '答对', wrong: '没答对', partial: '部分答对', none: '暂无' };
  const BOUNDARY_TEXT = '前测 4 题 + 后测 4 题，都是可选的自检，不是等值或信效度检验，也不能证明本工具造成了提分；不显示排名，也不与同学比较。分数只是四道题的快照，不是能力判决。';

  function isObj(v) { return !!(v && typeof v === 'object' && !Array.isArray(v)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* 单卷摘要：done 的口径与证据册统计卡一致——四道题的答案条目都存在才算完成。 */
  function summarize(kind, assessment, questions) {
    const qs = Array.isArray(questions) ? questions : [];
    const answers = isObj(assessment) && isObj(assessment.answers) ? assessment.answers : {};
    const byDimension = {};
    CORE_DIMS.forEach(key => { byDimension[key] = { key, total: 0, answered: 0, correct: 0 }; });
    let answered = 0, correct = 0, done = qs.length > 0;
    qs.forEach(q => {
      if (!q || !q.id) { done = false; return; }
      const key = CORE_DIMS.includes(q.dimension) ? q.dimension : null;
      if (key) byDimension[key].total += 1;
      const a = answers[q.id];
      if (!a) { done = false; return; }
      answered += 1;
      const right = a.correct === true;
      if (right) correct += 1;
      if (key) { byDimension[key].answered += 1; if (right) byDimension[key].correct += 1; }
    });
    return { kind, done: done && qs.length > 0, answered, correct, total: qs.length, byDimension };
  }

  function markOf(dim, sideDone) {
    if (!sideDone || !dim || !dim.total || dim.answered < dim.total) return null;
    if (dim.correct === dim.total) return 'right';
    if (dim.correct === 0) return 'wrong';
    return 'partial';
  }

  /* 只数当前路径：核心任务里的独立掌握项，以及本路径的已写反思。 */
  function countContext(record, trackId, C) {
    const out = { independent: 0, reflections: 0 };
    if (!isObj(record)) return out;
    const responses = isObj(record.responses) ? record.responses : {};
    const tasksByWindow = isObj(C.TASKS) ? C.TASKS : {};
    Object.keys(tasksByWindow).forEach(wid => {
      const perTrack = tasksByWindow[wid] && tasksByWindow[wid][trackId];
      if (!Array.isArray(perTrack)) return;
      perTrack.forEach(task => {
        if (!task || task.dimension === 'observe') return;
        const r = responses[task.id];
        if (r && r.mastery === 'independent') out.independent += 1;
      });
    });
    const reflections = isObj(record.reflections) ? record.reflections : {};
    Object.keys(reflections).forEach(key => {
      if (!key.startsWith(trackId + ':') || !/:w[1-7]:reflection$/.test(key)) return;
      if (String(reflections[key] || '').trim()) out.reflections += 1;
    });
    return out;
  }

  /* 纯函数：根据记录与当前路线生成本次快照，不写回任何字段。 */
  function derive(record, trackId, content) {
    const C = content || window.FMContent || {};
    const assessments = isObj(C.ASSESSMENTS) ? C.ASSESSMENTS : {};
    const id = assessments[trackId] ? trackId : (assessments.h1 ? 'h1' : trackId);
    const questions = assessments[id] || { pre: [], post: [] };
    const recAssess = isObj(record) && isObj(record.assessments) ? record.assessments : {};
    const pre = summarize('pre', recAssess.pre, questions.pre);
    const post = summarize('post', recAssess.post, questions.post);
    const status = pre.done && post.done ? 'both' : pre.done ? 'pre-only' : post.done ? 'post-only' : 'empty';
    const delta = status === 'both' ? post.correct - pre.correct : null;
    const direction = status !== 'both' ? 'none' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'same';
    const dimsDef = isObj(C.DIMENSIONS) ? C.DIMENSIONS : {};
    const dimensions = CORE_DIMS.map(key => {
      const pd = pre.byDimension[key], qd = post.byDimension[key];
      const preMark = markOf(pd, pre.done), postMark = markOf(qd, post.done);
      let change = 'none';
      if (preMark && postMark && pd.total === qd.total) {
        if (qd.correct === pd.correct) change = pd.correct === pd.total ? 'keep-right' : 'keep-miss';
        else change = qd.correct > pd.correct ? 'up' : 'down';
      }
      const label = (dimsDef[key] && dimsDef[key].label) || FALLBACK_LABELS[key];
      return { key, label, preMark, postMark, change, tag: TAGS[change], preCorrect: pd.correct, postCorrect: qd.correct, total: pd.total };
    });
    return { trackId: id, status, direction, pre, post, delta, dimensions, context: countContext(record, id, C), boundary: BOUNDARY_TEXT };
  }

  function cta(href, label) {
    return `<a class="growth-link-btn" href="${href}">${label} <span aria-hidden="true">→</span></a>`;
  }

  function narrative(d) {
    const { pre, post, status, delta } = d;
    if (status === 'both') {
      let lead, sub;
      if (delta > 0) {
        lead = `前测 ${pre.correct}/${pre.total} → 后测 ${post.correct}/${post.total}，这次多答对 ${delta} 题。`;
        sub = '把两次回答并排放在一起，你会更清楚哪一处已经想通、哪一处还值得再看一眼。';
      } else if (delta < 0) {
        lead = `前测 ${pre.correct}/${pre.total} → 后测 ${post.correct}/${post.total}，这次少答对 ${Math.abs(delta)} 题。`;
        sub = '一次作答有起伏很常见。这只是四道题的快照，不是能力判决；回到报告 D/E 段看理由与反思，把还没站稳的地方当作下一步的线索。';
      } else {
        lead = `前测 ${pre.correct}/${pre.total} → 后测 ${post.correct}/${post.total}，两次答对的一样多。`;
        sub = '分数持平，不说明你原地踏步。回到报告 D/E 段，对照逐题回看与反思，看看哪些地方已经更清楚、哪些还想再确认。';
      }
      return { lead, sub, links: `<a href="#/assess/pre">回看前测逐题</a><a href="#/assess/post">回看后测逐题</a><span class="growth-links-note">完整说明见报告 D 段</span>` };
    }
    if (status === 'pre-only') {
      const partial = post.answered > 0 ? `后测已写下 ${post.answered}/${post.total} 题，还差 ${post.total - post.answered} 题；` : '';
      return { lead: `前测 ${pre.correct}/${pre.total} 已留下。`, sub: `${partial}完成后测后，这里会并排展示两次的变化。`, links: cta('#/assess/post', '去完成后测') };
    }
    if (status === 'post-only') {
      const partial = pre.answered > 0 ? `前测已写下 ${pre.answered}/${pre.total} 题，还差 ${pre.total - pre.answered} 题；` : '';
      return { lead: `后测 ${post.correct}/${post.total} 已留下。`, sub: `${partial}完成前测后，这里会并排展示两次的变化。`, links: cta('#/assess/pre', '去完成前测') };
    }
    const partialAny = pre.answered > 0 || post.answered > 0;
    if (partialAny) {
      const preTxt = pre.answered > 0 ? `前测已写下 ${pre.answered}/${pre.total} 题` : '前测尚未开始';
      const postTxt = post.answered > 0 ? `后测已写下 ${post.answered}/${post.total} 题` : '后测尚未开始';
      return { lead: '自检还在路上。', sub: `${preTxt}，${postTxt}。两卷都完成后，这里会并排展示你的变化。`, links: cta('#/assess/pre', '去完成前测') + cta('#/assess/post', '去完成后测') };
    }
    return { lead: '还没有前后测记录。', sub: '自检是可选的四道题。完成前测和后测后，这里会并排展示你的变化；不排名，也不比较同学。', links: cta('#/assess/pre', '去完成前测') + cta('#/assess/post', '去完成后测') };
  }

  function scoreSide(label, correct, total, waiting) {
    return `<div class="growth-score-side ${waiting ? 'is-waiting' : ''}"><span class="growth-score-label">${label}</span>${waiting ? '<strong class="growth-score-pending">待完成</strong>' : `<strong>${correct}<small> / ${total}</small></strong>`}</div>`;
  }

  function renderScore(d) {
    if (d.status === 'both') {
      const deltaText = d.delta > 0 ? `+${d.delta} 题` : d.delta < 0 ? `${d.delta} 题` : '持平';
      const deltaWord = d.delta > 0 ? `多答对 ${d.delta} 题` : d.delta < 0 ? `少答对 ${Math.abs(d.delta)} 题` : '两次答对的一样多';
      return `<div class="growth-score" role="group" aria-label="前测 ${d.pre.correct} / ${d.pre.total}，后测 ${d.post.correct} / ${d.post.total}，${deltaWord}">${scoreSide('前测', d.pre.correct, d.pre.total)}<span class="growth-arrow" aria-hidden="true">→</span>${scoreSide('后测', d.post.correct, d.post.total)}<span class="growth-delta is-${d.direction}" data-growth-delta="${d.delta}">${deltaText}</span></div>`;
    }
    if (d.status === 'pre-only') {
      return `<div class="growth-score is-single" role="group" aria-label="前测 ${d.pre.correct} / ${d.pre.total}，后测待完成">${scoreSide('前测', d.pre.correct, d.pre.total)}<span class="growth-arrow" aria-hidden="true">→</span>${scoreSide('后测', 0, 0, true)}</div>`;
    }
    if (d.status === 'post-only') {
      return `<div class="growth-score is-single" role="group" aria-label="前测待完成，后测 ${d.post.correct} / ${d.post.total}">${scoreSide('前测', 0, 0, true)}<span class="growth-arrow" aria-hidden="true">→</span>${scoreSide('后测', d.post.correct, d.post.total)}</div>`;
    }
    return `<div class="growth-score is-empty" aria-hidden="true">${scoreSide('前测', 0, 0, true)}<span class="growth-arrow">→</span>${scoreSide('后测', 0, 0, true)}</div>`;
  }

  function renderDims(d) {
    if (d.status !== 'both') return '';
    const items = d.dimensions.map(dim => {
      const preMark = dim.preMark || 'none', postMark = dim.postMark || 'none';
      return `<li class="growth-dim dim-${dim.key} is-${dim.change}" data-growth-dim="${dim.key}" data-change="${dim.change}">
          <span class="growth-dim-label">${esc(dim.label)}</span>
          <span class="growth-dim-marks" role="img" aria-label="${esc(dim.label)}：前测${MARKS_WORD[preMark]}，后测${MARKS_WORD[postMark]}">
            <span class="growth-mark is-${preMark}" aria-hidden="true"><i>前</i><b>${MARKS[preMark]}</b></span>
            <span class="growth-dim-arrow" aria-hidden="true">→</span>
            <span class="growth-mark is-${postMark}" aria-hidden="true"><i>后</i><b>${MARKS[postMark]}</b></span>
          </span>
          <span class="growth-dim-tag">${esc(dim.tag)}</span>
        </li>`;
    }).join('');
    return `<div class="growth-dims-wrap"><span class="growth-dims-title">四个维度 · 每题前后对照</span><ul class="growth-dims" aria-label="四个维度的前后对错变化">${items}</ul></div>`;
  }

  function renderContext(ctx) {
    const parts = [];
    if (ctx.independent > 0) parts.push(`在选做工坊里，你已经独立掌握 ${ctx.independent} 项`);
    if (ctx.reflections > 0) parts.push(`${ctx.independent > 0 ? '也' : '你已经'}写下 ${ctx.reflections} 段反思`);
    if (!parts.length) return '';
    return `<p class="growth-context"><span class="growth-context-mark" aria-hidden="true">✎</span><span>${parts.join('，')}。这些也是这次学习留下的真实痕迹。</span></p>`;
  }

  function render(record, trackId, options) {
    const opts = options || {};
    const d = derive(record, trackId, opts.content || window.FMContent);
    const copy = narrative(d);
    return `<section class="report-section growth-section" data-growth-section aria-labelledby="growth-title">
      <article class="growth-card" data-growth-card data-growth-status="${d.status}" data-growth-direction="${d.direction}" data-growth-track="${esc(d.trackId)}" aria-labelledby="growth-title">
        <header class="growth-head">
          <div class="growth-heading"><p class="eyebrow">GROWTH NOTE / 成长叙事卡</p><h2 id="growth-title">我的变化</h2></div>
          <span class="growth-badge">不排名 · 只和自己比</span>
        </header>
        <div class="growth-body">
          ${renderScore(d)}
          <div class="growth-narrative">
            <p class="growth-lead">${esc(copy.lead)}</p>
            <p class="growth-sub">${esc(copy.sub)}</p>
            <div class="growth-links">${copy.links}</div>
          </div>
        </div>
        ${renderDims(d)}
        ${renderContext(d.context)}
        <p class="growth-boundary"><b>边界说明：</b>${esc(d.boundary)}</p>
      </article>
    </section>`;
  }

  window.FMGrowthCard = { CORE_DIMS, BOUNDARY_TEXT, summarize, derive, render };
})();
