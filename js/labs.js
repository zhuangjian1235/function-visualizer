/* 七窗互动实验。全部为手写 SVG / Canvas-free 动画，无外部库。 */
(function () {
  'use strict';

  /* 可访问偏好“减弱动态效果”：把定时播放降为单步推进，不启动持续自动运动。 */
  window.__fmTimer = function (fn, ms) {
    const reduced = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || document.body.classList.contains('reduce-motion');
    if (reduced) { setTimeout(fn, 0); return 0; }
    return setInterval(fn, ms);
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function rnd(n, d) { return Number(Number(n).toFixed(d === undefined ? 2 : d)); }
  function fnum(n, d) {
    if (!isFinite(n)) return '—';
    const s = Number(n).toFixed(d === undefined ? 2 : d);
    return s.replace(/\.?0+$/, '').replace('-', '−');
  }
  function signed(n, d) {
    const s = fnum(n, d);
    return n < 0 ? s : '+' + s;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* 通用坐标系：返回 SVG 片段与坐标映射函数。 */
  function frame(o) {
    const w = o.w || 560, h = o.h || 390;
    const L = o.L === undefined ? 44 : o.L, R = o.R === undefined ? 18 : o.R;
    const T = o.T === undefined ? 16 : o.T, B = o.B === undefined ? 34 : o.B;
    const xmin = o.xmin, xmax = o.xmax, ymin = o.ymin, ymax = o.ymax;
    const px = x => L + (x - xmin) / (xmax - xmin) * (w - L - R);
    const py = y => T + (ymax - y) / (ymax - ymin) * (h - T - B);
    let s = `<rect x="0" y="0" width="${w}" height="${h}" rx="9" fill="#fffaf0"/>`;
    const xticks = o.xticks || [];
    const yticks = o.yticks || [];
    xticks.forEach(t => {
      const x = px(t.x);
      if (x < L - 1 || x > w - R + 1) return;
      s += `<line x1="${x.toFixed(1)}" y1="${T}" x2="${x.toFixed(1)}" y2="${h - B}" stroke="#d8cdb9" stroke-width="${t.x === 0 || t.zero ? 1.4 : 0.8}" stroke-dasharray="${t.x === 0 || t.zero ? '' : '2 4'}"/>`;
      s += `<text x="${x.toFixed(1)}" y="${h - B + 16}" text-anchor="middle" font-size="11" fill="#776956">${esc(t.label)}</text>`;
    });
    yticks.forEach(t => {
      const y = py(t.y);
      if (y < T - 1 || y > h - B + 1) return;
      s += `<line x1="${L}" y1="${y.toFixed(1)}" x2="${w - R}" y2="${y.toFixed(1)}" stroke="#d8cdb9" stroke-width="${t.y === 0 || t.zero ? 1.4 : 0.8}" stroke-dasharray="${t.y === 0 || t.zero ? '' : '2 4'}"/>`;
      s += `<text x="${L - 7}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#776956">${esc(t.label)}</text>`;
    });
    if (o.xlabel) s += `<text x="${w - R}" y="${h - 8}" text-anchor="end" font-size="12" fill="#5e5140" font-style="italic">${esc(o.xlabel)}</text>`;
    if (o.ylabel) s += `<text x="${L}" y="${T - 1}" font-size="12" fill="#5e5140" font-style="italic">${esc(o.ylabel)}</text>`;
    return { s, px, py, w, h, L, R, T, B, xmin, xmax, ymin, ymax };
  }

  function line(f, slope, x0, y0, color, dash, width) {
    const ya = y0 + slope * (f.xmin - x0), yb = y0 + slope * (f.xmax - x0);
    return `<line x1="${f.px(f.xmin)}" y1="${f.py(ya)}" x2="${f.px(f.xmax)}" y2="${f.py(yb)}" stroke="${color || '#9a3f32'}" stroke-width="${width || 2}" stroke-dasharray="${dash || ''}" stroke-linecap="round"/>`;
  }
  function dot(f, x, y, color, r, extra) {
    return `<circle cx="${f.px(x)}" cy="${f.py(y)}" r="${r || 5}" fill="${color || '#9a3f32'}" stroke="#fffaf0" stroke-width="2" ${extra || ''}/>`;
  }
  function polyPath(f, fn, xa, xb, n) {
    let d = '';
    for (let i = 0; i <= n; i++) {
      const x = xa + (xb - xa) * i / n;
      const y = fn(x);
      d += (i ? ' L' : 'M') + f.px(x).toFixed(2) + ' ' + f.py(y).toFixed(2);
    }
    return d;
  }
  function ticks(a, b, step) {
    const out = [];
    for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + 1e-9; v += step) out.push({ x: rnd(v, 6), label: fnum(v, 2) });
    return out;
  }
  function yticks(a, b, step) {
    return ticks(a, b, step).map(t => ({ y: t.x, label: t.label }));
  }

  /* =============================== W1 对应表 =============================== */
  function mountW1(el, track, ctx) {
    const state = Object.assign({ mode: 'square', scanned: [], current: -1 }, ctx.state);
    let timer = null;
    const tables = {
      square: { label: '平方表', rows: [[1, '1'], [2, '4'], [3, '9'], [4, '16'], [5, '25']], note: '输入 n，输出 n²。' },
      reciprocal: { label: '倒数表', rows: [[1, '1'], [2, '1/2'], [4, '1/4'], [5, '1/5'], [10, '1/10']], note: '输入 n，输出 1/n。表是古人实际使用的计算工具。' },
      faulty: { label: '损坏的表', rows: [[1, '1'], [2, '4'], [2, '9'], [3, '16'], [4, '25']], note: '这张表在抄写时出了错：请一格一格地检查。' }
    };
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function sameX(tab, x) { return tab.rows.map((r, i) => r[0] === x ? i : -1).filter(i => i >= 0); }
    function outcome(i) {
      const t = tables[state.mode];
      const x = t.rows[i][0];
      const group = sameX(t, x);
      const ys = group.map(j => t.rows[j][1]);
      const unique = Array.from(new Set(ys));
      if (group.length > 1) {
        return `<div class="verdict verdict-bad"><span class="verdict-icon">一对多</span><strong>x = ${x} 同时得到 y = ${unique.join(' 与 ')}</strong><p>同一个输入发出了 ${group.length} 个不同输出。它破坏了“每个输入恰有一个输出”，所以这张表不对应一个函数。</p></div>`;
      }
      return `<div class="verdict verdict-good"><span class="verdict-icon">唯一输出</span><strong>x = ${x} → y = ${ys[0]} ✓</strong><p>这一次查询只得到唯一的结果。逐行检验完后，如果每个输入都如此，表就表示一个函数。</p></div>`;
    }
    function refreshScanned() {
      const t = tables[state.mode];
      el.querySelectorAll('.map-row').forEach((row, i) => row.classList.toggle('is-scanned', state.scanned.includes(i)));
      const groupScanned = new Set(state.scanned.map(i => t.rows[i][0])).size;
      const total = new Set(t.rows.map(r => r[0])).size;
      const counter = el.querySelector('[data-w1-count]');
      if (counter) counter.textContent = '已检验 ' + groupScanned + ' / ' + total + ' 个不同的输入';
      const bar = el.querySelector('[data-w1-progress]');
      if (bar) bar.style.width = Math.round(groupScanned / total * 100) + '%';
    }
    function render() {
      stop();
      const t = tables[state.mode];
      el.innerHTML = `
        <div class="lab-top">
          <div><div class="lab-kicker">操作台</div><h4>${esc(t.label)}</h4><p class="lab-note">${esc(t.note)}</p></div>
          <div class="lab-buttons" role="group" aria-label="选择数据表">
            ${Object.keys(tables).map(k => `<button class="pill ${state.mode === k ? 'is-on' : ''}" data-w1-mode="${k}" aria-pressed="${state.mode === k}">${tables[k].label}</button>`).join('')}
          </div>
        </div>
        <div class="w1-grid">
          <div class="w1-table-wrap"><div class="table-caption">历史数表 · 点击一行，把 x 送入检测口</div><div class="w1-rows">${t.rows.map((r, i) => `<button class="map-row ${state.scanned.includes(i) ? 'is-scanned' : ''}" data-w1-row="${i}" aria-label="检查输入 ${r[0]}，表上对应输出 ${r[1]}"><span class="map-x">x = ${r[0]}</span><span class="map-arrow" aria-hidden="true">⟶</span><span class="map-y">y = ${r[1]}</span><span class="map-tick" aria-hidden="true">✓</span></button>`).join('')}</div></div>
          <div class="w1-detector"><div class="detector-hatch"></div><div class="detector-title">对应检定口</div><div data-w1-out class="w1-out" role="status" aria-live="polite" aria-atomic="true">还没有输入。点击左边任意一行，看看这个 x 会得到几个 y。</div><div class="w1-meter"><div class="meter-track"><div class="meter-fill" data-w1-progress style="width:0%"></div></div><div class="counter" data-w1-count></div></div></div>
        </div>
        <div class="lab-controls"><button class="btn btn-ghost" data-w1-auto>▶ 自动逐行检验</button><button class="btn btn-ghost" data-w1-reset>↺ 重置检测</button><span class="lab-tip">“唯一输出”约束的是同一个输入，不是不同的输入不能有相同输出。</span></div>`;
      el.querySelectorAll('[data-w1-mode]').forEach(b => b.addEventListener('click', () => { state.mode = b.dataset.w1Mode; state.scanned = []; state.current = -1; ctx.save(state); render(); }));
      el.querySelectorAll('[data-w1-row]').forEach(b => b.addEventListener('click', () => { stop(); scan(Number(b.dataset.w1Row)); }));
      el.querySelector('[data-w1-auto]').addEventListener('click', auto);
      el.querySelector('[data-w1-reset]').addEventListener('click', () => { stop(); state.scanned = []; ctx.save(state); render(); });
      refreshScanned();
    }
    function scan(i) {
      if (!state.scanned.includes(i)) state.scanned.push(i);
      state.current = i;
      ctx.save(state);
      refreshScanned();
      const t = tables[state.mode];
      const matches = sameX(t, t.rows[i][0]);
      el.querySelectorAll('.map-row').forEach((row, j) => {
        const hit = matches.includes(j); row.classList.toggle('is-match', hit);
        if (hit) { row.classList.remove('pulse'); void row.offsetWidth; row.classList.add('pulse'); }
      });
      el.querySelector('[data-w1-out]').innerHTML = outcome(i);
    }
    function auto() {
      if (timer) { stop(); el.querySelector('[data-w1-auto]').textContent = '▶ 重新自动检验'; return; }
      let i = 0;
      state.scanned = [];
      refreshScanned();
      const step = () => {
        if (i >= 5) { stop(); const b = el.querySelector('[data-w1-auto]'); if (b) b.textContent = '▶ 再检验一次'; return; }
        scan(i++);
      };
      el.querySelector('[data-w1-auto]').textContent = '⏸ 暂停自动检验';
      step();
      timer = window.__fmTimer(step, 720);
    }
    render();
    return { destroy: stop };
  }

  /* =============================== W2 描迹仪 =============================== */
  function mountW2(el, track, ctx) {
    const state = Object.assign({ family: 'quadratic', a: 1, h: 0, k: 0, probe: 1, ghost: 0, ghostA: 0, ghostH: 0, ghostK: 0 }, ctx.state);
    let timer = null;
    const xmin = -4.4, xmax = 4.4, ymin = -7, ymax = 7;
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    const f = (x, a, h, k, fam) => fam === 'absolute' ? a * Math.abs(x - h) + k : a * Math.pow(x - h, 2) + k;
    function formula(a, h, k, fam) {
      if (a === 0) return 'y = ' + fnum(k);
      let coeff = a === 1 ? '' : a === -1 ? '−' : fnum(a);
      const inner = h === 0 ? 'x' : h > 0 ? `(x − ${fnum(h)})` : `(x + ${fnum(-h)})`;
      const tail = k === 0 ? '' : k > 0 ? ` + ${fnum(k)}` : ` − ${fnum(-k)}`;
      return fam === 'absolute' ? `y = ${coeff}|${inner}|${tail}` : `y = ${coeff}${inner}²${tail}`;
    }
    function buildFrame() {
      return frame({ xmin, xmax, ymin, ymax, xticks: ticks(-4, 4, 1), yticks: yticks(-6, 6, 2), xlabel: 'x', ylabel: 'y' });
    }
    function render() {
      stop();
      const g = buildFrame();
      const clipId = 'clip-w2';
      el.innerHTML = `
        <div class="lab-top"><div><div class="lab-kicker">操作台</div><h4>${esc(formula(state.a, state.h, state.k, state.family))}</h4><p class="lab-note">拖动参数看曲线变形；拖动横坐标，让探针沿曲线行走。</p></div>
          <div class="lab-buttons" role="group" aria-label="选择函数族"><button class="pill ${state.family === 'quadratic' ? 'is-on' : ''}" data-w2-family="quadratic" aria-pressed="${state.family === 'quadratic'}">抛物线</button><button class="pill ${state.family === 'absolute' ? 'is-on' : ''}" data-w2-family="absolute" aria-pressed="${state.family === 'absolute'}">绝对值</button></div>
        </div>
        <div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${g.w} ${g.h}" role="img" aria-label="参数方程对应的图象"><defs><clipPath id="${clipId}"><rect x="${g.L}" y="${g.T}" width="${g.w - g.L - g.R}" height="${g.h - g.T - g.B}"/></clipPath></defs>${g.s}<g clip-path="url(#${clipId})"><path data-w2-ghost fill="none" stroke="#88735c" stroke-width="2" stroke-dasharray="6 5" opacity=".55"/><path data-w2-curve fill="none" stroke="#9a3f32" stroke-width="3" stroke-linecap="round"/></g><circle data-w2-vertex r="5" fill="#2d6173" stroke="#fffaf0" stroke-width="2"/><circle data-w2-probe r="6" fill="#fffaf0" stroke="#9a3f32" stroke-width="3"/></svg></div>
        <div class="slider-grid">
          <label class="slider-row"><span>a</span><input type="range" data-w2-a min="-2" max="2" step="0.25" value="${state.a}"><output data-w2-aval>${fnum(state.a)}</output></label>
          <label class="slider-row"><span>h</span><input type="range" data-w2-h min="-3" max="3" step="0.5" value="${state.h}"><output data-w2-hval>${fnum(state.h)}</output></label>
          <label class="slider-row"><span>k</span><input type="range" data-w2-k min="-2" max="3" step="0.5" value="${state.k}"><output data-w2-kval>${fnum(state.k)}</output></label>
          <label class="slider-row"><span>探针 x</span><input type="range" data-w2-probe min="-4" max="4" step="0.05" value="${state.probe}"><output data-w2-probeval>${fnum(state.probe)}</output></label>
        </div>
        <div class="readout-row" data-w2-props></div>
        <div class="lab-controls"><button class="btn btn-ghost" data-w2-flip>↕ 翻转 a 并保留虚线对照</button><button class="btn btn-ghost" data-w2-play>▶ 沿曲线扫描</button><button class="btn btn-ghost" data-w2-reset>↺ 重置参数</button><span class="lab-tip">想一想：只改变 a，哪些性质变了，哪些没变？</span></div>`;
      bind();
      update();
    }
    function bind() {
      const ids = ['a', 'h', 'k', 'probe'];
      ids.forEach(key => {
        // 探针的 SVG 圆点与 range 滑块共用 data-w2-probe；必须明确选 input，
        // 否则监听器会挂在圆点上，真实拖动滑块反而没有反应。
        const inp = el.querySelector('input[data-w2-' + key + ']');
        inp.addEventListener('input', () => { state[key] = Number(inp.value); stop(); ctx.save(state); update(); });
      });
      el.querySelectorAll('[data-w2-family]').forEach(b => b.addEventListener('click', () => { state.family = b.dataset.w2Family; state.ghost = 0; ctx.save(state); render(); }));
      el.querySelector('[data-w2-flip]').addEventListener('click', () => {
        stop();
        if (state.ghost && state.ghostA === -state.a && state.ghostH === state.h && state.ghostK === state.k) {
          state.a = state.ghostA; state.ghost = 0;
        } else {
          state.ghostA = state.a; state.ghostH = state.h; state.ghostK = state.k; state.ghost = 1; state.a = -state.a;
          el.querySelector('[data-w2-a]').value = state.a;
        }
        ctx.save(state); update(); updatePlayLabel(false);
      });
      el.querySelector('[data-w2-play]').addEventListener('click', togglePlay);
      el.querySelector('[data-w2-reset]').addEventListener('click', () => { stop(); Object.assign(state, { a: 1, h: 0, k: 0, probe: 1, ghost: 0 }); el.querySelector('[data-w2-a]').value = 1; el.querySelector('[data-w2-h]').value = 0; el.querySelector('[data-w2-k]').value = 0; el.querySelector('input[data-w2-probe]').value = 1; ctx.save(state); update(); updatePlayLabel(false); });
    }
    function update() {
      const g = buildFrame();
      const st = state;
      const curve = el.querySelector('[data-w2-curve]');
      curve.setAttribute('d', polyPath(g, x => f(x, st.a, st.h, st.k, st.family), xmin, xmax, 320));
      const ghost = el.querySelector('[data-w2-ghost]');
      if (st.ghost) ghost.setAttribute('d', polyPath(g, x => f(x, st.ghostA, st.ghostH, st.ghostK, st.family), xmin, xmax, 260)); else ghost.setAttribute('d', '');
      const vx = st.h, vy = st.k;
      const vEl = el.querySelector('[data-w2-vertex]');
      vEl.setAttribute('cx', g.px(vx)); vEl.setAttribute('cy', g.py(vy));
      const py = f(st.probe, st.a, st.h, st.k, st.family);
      const p = el.querySelector('svg [data-w2-probe]');
      p.setAttribute('cx', g.px(st.probe));
      const inView = py >= ymin - .4 && py <= ymax + .4;
      p.setAttribute('cy', inView ? g.py(py) : g.py(ymax + 2));
      p.style.opacity = inView ? 1 : 0;
      ['a', 'h', 'k', 'probe'].forEach(k => { const o = el.querySelector('[data-w2-' + k + 'val]'); if (o) o.textContent = fnum(st[k]); });
      const title = el.querySelector('.lab-top h4'); if (title) title.textContent = formula(st.a, st.h, st.k, st.family);
      let range, monotone, ext;
      if (st.a > 0) { range = `[${fnum(st.k)}, +∞)`; monotone = `在 (−∞, ${fnum(st.h)}] 上递减，在 [${fnum(st.h)}, +∞) 上递增`; ext = `最小值 ${fnum(st.k)}（x = ${fnum(st.h)}）`; }
      else if (st.a < 0) { range = `(−∞, ${fnum(st.k)}]`; monotone = `在 (−∞, ${fnum(st.h)}] 上递增，在 [${fnum(st.h)}, +∞) 上递减`; ext = `最大值 ${fnum(st.k)}（x = ${fnum(st.h)}）`; }
      else { range = `{${fnum(st.k)}}`; monotone = '常数函数，没有严格的增减区间'; ext = `每一点的函数值都是 ${fnum(st.k)}`; }
      const props = el.querySelector('[data-w2-props]');
      props.innerHTML = `<span><b>顶点 / 对称中心</b> (${fnum(st.h)}, ${fnum(st.k)})</span><span><b>${st.a < 0 ? '最大值' : st.a > 0 ? '最小值' : '函数值'}</b> ${ext.replace(/^(最小值|最大值) /, '')}</span><span><b>值域</b> ${range}</span><span><b>单调性</b> ${monotone}</span><span><b>探针</b> x = ${fnum(st.probe, 2)} → y = ${fnum(py, 2)}</span>`;
    }
    function updatePlayLabel(playing) { const b = el.querySelector('[data-w2-play]'); if (b) b.textContent = playing ? '⏸ 暂停扫描' : '▶ 沿曲线扫描'; }
    function togglePlay() {
      if (timer) { stop(); updatePlayLabel(false); return; }
      updatePlayLabel(true);
      timer = window.__fmTimer(() => {
        state.probe += 0.08;
        if (state.probe > 4) state.probe = -4;
        const inp = el.querySelector('input[data-w2-probe]'); if (inp) inp.value = state.probe;
        update();
      }, 55);
    }
    render();
    return { destroy: stop };
  }

  window.__FMLabsPart1 = { mountW1, mountW2, esc, rnd, fnum, signed, clamp, frame, line, dot, polyPath, ticks, yticks, stopNone: function () {} };
})();
