/* 学习感受速记（ARCS 自评）：可选、非成绩、只写 record.motivation。
   独立于评分、前后测、工坊掌握、七幕进度与阅读偏好。 */
(function () {
  'use strict';

  const ITEMS = [
    {
      key: 'attention', letter: 'A', name: '注意力',
      statement: '这七幕里，我有几次真的想知道“接下来呢？”',
      hint: '如果注意力还不太集中：可以跳过一段较长的讲解，或先挑最想知道的一幕；也可以换一条更合自己节奏的路径。'
    },
    {
      key: 'relevance', letter: 'R', name: '相关性',
      statement: '我能把这套内容和我自己的生活或兴趣联系起来。',
      hint: '如果暂时没连上自己的生活：可以挑一幕找一个身边的例子，比如第 7 幕的建模，再回来看看。'
    },
    {
      key: 'confidence', letter: 'C', name: '信心',
      statement: '遇到看不懂或答错的地方，我知道可以从哪一步再试。',
      hint: '如果信心还不稳：可以回看答题提示、讲解卡，或先做一次前测，把“卡在哪一步”说出来，再试一次。'
    },
    {
      key: 'satisfaction', letter: 'S', name: '满意',
      statement: '走完或走过这一幕幕，我能说出一点自己真实的收获。',
      hint: '如果还没感到收获：可以挑一段有触动的对白写下反思，或完成后测与起点对照，看看自己的变化。'
    }
  ];
  const SCALE = [1, 2, 3, 4, 5];

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* 容错读取：旧记录没有 motivation，或外部数据异常时，一律按“未填”显示。 */
  function readSnapshot(rec) {
    const src = rec && rec.motivation && typeof rec.motivation === 'object' ? rec.motivation : {};
    const values = {};
    let filled = 0;
    ITEMS.forEach(item => {
      const v = src[item.key];
      if (Number.isInteger(v) && v >= 1 && v <= 5) { values[item.key] = v; filled++; }
      else values[item.key] = null;
    });
    const savedAt = filled && typeof src.savedAt === 'string' ? src.savedAt : null;
    return { values, filled, savedAt, saved: filled > 0 };
  }

  function formatTime(iso) {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('zh-CN', { hour12: false });
    } catch (e) { return ''; }
  }

  function readDraft(box) {
    const values = {};
    let filled = 0;
    ITEMS.forEach(item => {
      const checked = box.querySelector('input[data-motivation-key="' + item.key + '"]:checked');
      const v = checked ? Number(checked.value) : null;
      values[item.key] = v;
      if (v) filled++;
    });
    return { values, filled };
  }

  function sameValues(a, b) {
    return ITEMS.every(item => a[item.key] === b[item.key]);
  }

  function optionHtml(item, n, checked) {
    const end = n === 1 ? '，完全不像我' : n === 5 ? '，非常像我' : '';
    return `<label class="motivation-option${checked ? ' is-selected' : ''}"><input type="radio" name="fm-motivation-${item.key}" value="${n}" data-motivation-key="${item.key}" aria-label="${esc(item.name)}：${n}${end}"${checked ? ' checked' : ''}><span class="motivation-digit" aria-hidden="true">${n}</span></label>`;
  }

  function itemHtml(item, value) {
    return `<fieldset class="motivation-item" data-motivation-item="${item.key}"><legend class="sr-only">${item.letter} · ${esc(item.name)}：${esc(item.statement)}（1 = 完全不像我，5 = 非常像我）</legend><div class="motivation-head" aria-hidden="true"><span class="motivation-key"><span class="motivation-letter">${item.letter}</span>${esc(item.name)}</span><p class="motivation-statement">${esc(item.statement)}</p></div><div class="motivation-scale">${SCALE.map(n => optionHtml(item, n, value === n)).join('')}</div></fieldset>`;
  }

  /* 仅作下一步的选项提示，不做诊断，不改变任何成绩或证据。 */
  function hintsHtml(snap) {
    const low = ITEMS.filter(item => snap.values[item.key] !== null && snap.values[item.key] <= 2);
    const body = low.length
      ? `<ul>${low.map(item => `<li>${esc(item.hint)}</li>`).join('')}</ul>`
      : '<p class="motivation-hint-none">这次没有需要特别提示的项。想继续时，挑一幕还让你好奇的戏就好。</p>';
    return `<h3>下一步的小提示（可选）</h3>${body}<p class="motivation-hint-note">这些只是下一步可以选的入口，不是心理测评或诊断，也不会改变成绩、掌握证据或排名。</p>`;
  }

  function printHtml(snap) {
    if (!snap.saved) return '学习感受速记：尚未填写（可选，不计成绩）。';
    const parts = ITEMS.map(item => {
      const v = snap.values[item.key];
      return `${esc(item.name)} ${v === null ? '未填' : v + ' / 5'}`;
    }).join('；');
    const time = formatTime(snap.savedAt);
    return `<b>学习感受速记（自评，不计成绩）：</b>${parts}${time ? `（保存于 ${esc(time)}）` : ''}`;
  }

  function statusLine(snap, draftFilled, dirty) {
    const time = formatTime(snap.savedAt);
    if (snap.saved && !dirty) {
      return {
        text: `已保存 · 只在本机 · 已填 ${snap.filled} / ${ITEMS.length} 项${snap.filled < ITEMS.length ? '（其余留空）' : ''}${time ? ' · ' + time : ''}`,
        saved: true
      };
    }
    if (draftFilled > 0) {
      return {
        text: snap.saved ? '有修改尚未保存 · 只在本机' : `尚未保存 · 只在本机 · 已选 ${draftFilled} / ${ITEMS.length} 项`,
        saved: false
      };
    }
    return { text: '尚未保存 · 只在本机', saved: false };
  }

  function render(rec) {
    const snap = readSnapshot(rec);
    const items = ITEMS.map(item => itemHtml(item, snap.values[item.key])).join('');
    return `<section class="report-section motivation-section" id="motivation" aria-labelledby="motivation-title">
      <div class="section-head compact"><div><p class="eyebrow">F / 学习感受速记 · ARCS</p><h2 id="motivation-title">这一趟，我觉得……</h2></div><p class="section-head-note">不是测验，也不用等七幕走完。只挑此刻真实的感受，四项可以只填一部分，也可以整个跳过。</p></div>
      <div class="motivation-box" data-motivation>
        <p class="motivation-disclaimer"><b>这是学习感受自评，不是成绩，也不作为掌握证据/排名；可以跳过。</b>四项彼此独立，1–5 只是“有多像我”的标记。结果只保存在本机；不会写入前后测、工坊掌握或七幕进度。</p>
        <div class="motivation-form">
          <p class="motivation-scale-guide" aria-hidden="true"><span>1 = 完全不像我</span><span>5 = 非常像我</span></p>
          <div class="motivation-items">${items}</div>
          <div class="motivation-actions no-print">
            <button class="btn btn-primary btn-small" type="button" data-motivation-save disabled>保存这条速记</button>
            <button class="btn btn-small btn-ghost" type="button" data-motivation-clear disabled>清空速记</button>
            <span class="motivation-status" role="status" aria-live="polite" data-motivation-status>尚未保存 · 只在本机</span>
          </div>
          <p class="motivation-foot">没有“标准答案”，也不会按 0 分或扣分处理空白项：未选的项会保持“未填”。之后想改，随时可以重新选择并保存。</p>
          <div class="motivation-hints" data-motivation-hints hidden></div>
        </div>
        <div class="motivation-print" data-motivation-print></div>
      </div>
    </section>`;
  }

  function bind(root, S, opts) {
    const box = root.querySelector('[data-motivation]');
    if (!box) return;
    const saveBtn = box.querySelector('[data-motivation-save]');
    const clearBtn = box.querySelector('[data-motivation-clear]');
    const statusEl = box.querySelector('[data-motivation-status]');
    const hintsEl = box.querySelector('[data-motivation-hints]');
    const printEl = box.querySelector('[data-motivation-print]');
    if (!saveBtn || !clearBtn || !statusEl || !hintsEl || !printEl) return;
    const toast = opts && typeof opts.toast === 'function' ? opts.toast : function () {};
    const changed = opts && typeof opts.onLearningDataChanged === 'function' ? opts.onLearningDataChanged : function () {};

    function sync() {
      const snap = readSnapshot(S.get());
      const draft = readDraft(box);
      const dirty = !sameValues(draft.values, snap.values);
      box.querySelectorAll('.motivation-option').forEach(label => {
        const input = label.querySelector('input[data-motivation-key]');
        label.classList.toggle('is-selected', !!(input && input.checked));
      });
      saveBtn.disabled = draft.filled === 0;
      clearBtn.disabled = draft.filled === 0 && !snap.saved;
      const line = statusLine(snap, draft.filled, dirty);
      statusEl.textContent = line.text;
      statusEl.classList.toggle('is-saved', line.saved);
      hintsEl.innerHTML = snap.saved ? hintsHtml(snap) : '';
      hintsEl.hidden = !snap.saved;
      printEl.innerHTML = printHtml(snap);
    }

    box.addEventListener('change', ev => {
      const target = ev.target;
      if (target && target.matches && target.matches('input[data-motivation-key]')) sync();
    });

    saveBtn.addEventListener('click', () => {
      const draft = readDraft(box);
      if (!draft.filled) return;
      const savedAt = new Date().toISOString();
      S.update(rec => {
        rec.motivation = { attention: null, relevance: null, confidence: null, satisfaction: null, savedAt: null };
        ITEMS.forEach(item => { rec.motivation[item.key] = draft.values[item.key]; });
        rec.motivation.savedAt = savedAt;
      });
      sync();
      changed();
      toast('学习感受速记已保存在本机。', 'success');
    });

    clearBtn.addEventListener('click', () => {
      const snap = readSnapshot(S.get());
      if (snap.saved && !window.confirm('确定清空这条学习感受速记吗？只会清除四项学习感受，不影响七幕进度、作答、前后测或掌握证据。')) return;
      S.update(rec => { rec.motivation = { attention: null, relevance: null, confidence: null, satisfaction: null, savedAt: null }; });
      box.querySelectorAll('input[data-motivation-key]').forEach(input => { input.checked = false; });
      sync();
      changed();
      toast('学习感受速记已清空。', 'info');
      const first = box.querySelector('input[data-motivation-key]');
      if (first) first.focus({ preventScroll: true });
    });

    sync();
  }

  window.FMMotivation = { ITEMS, render, bind };
})();
