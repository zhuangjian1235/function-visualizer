/* 实验台 3–5：变化与累积、弦与周期、任意对应 */
(function () {
  'use strict';
  const P = window.__FMLabsPart1;
  const { esc, rnd, fnum, signed, clamp, frame, line, dot, polyPath, ticks, yticks } = P;

  /* =============================== W3 切线 / 面积 =============================== */
  function mountW3(el, track, ctx) {
    const state = Object.assign({ mode: 'tangent', h: 1.2, n: 8, probe: 2 }, ctx.state);
    let timer = null, timerKind = null, direction = 1, reveal = state.n;
    const f = x => 0.25 * x * x * x - 0.5 * x * x - 0.75 * x + 2;
    const df = x => 0.75 * x * x - x - 0.75;
    const x0 = 0.5;
    const g = x => 0.25 * x * x + 1;
    const G = x => x * x * x / 12 + x;
    const exactArea = 28 / 3;
    function stop() { if (timer) { clearInterval(timer); timer = null; } timerKind = null; }
    function topBar(sub, extra) {
      return `<div class="lab-top"><div><div class="lab-kicker">操作台</div><h4>${sub}</h4><p class="lab-note">${extra}</p></div><div class="lab-buttons" role="group" aria-label="切换实验"><button class="pill ${state.mode === 'tangent' ? 'is-on' : ''}" data-w3-mode="tangent" aria-pressed="${state.mode === 'tangent'}">切线实验室</button><button class="pill ${state.mode === 'area' ? 'is-on' : ''}" data-w3-mode="area" aria-pressed="${state.mode === 'area'}">面积实验室</button></div></div>`;
    }
    function bindModeButtons() {
      el.querySelectorAll('[data-w3-mode]').forEach(b => b.addEventListener('click', () => { stop(); state.mode = b.dataset.w3Mode; ctx.save(state); render(); }));
    }
    function render() { stop(); if (state.mode === 'area') renderArea(); else renderTangent(); bindModeButtons(); }

    /* ---- 切线实验室 ---- */
    function renderTangent() {
      const fr = frame({ xmin: -1.5, xmax: 3.2, ymin: -0.8, ymax: 3.2, w: 560, h: 350, xticks: ticks(-1, 3, 1), yticks: yticks(0, 3, 1), xlabel: 'x', ylabel: 'y' });
      el.innerHTML = topBar('割线怎样收拢成切线？', 'P 点固定，拖动或播放 h，让 Q 点沿曲线靠近 P。红线是割线 PQ，蓝虚线是 P 点处的切线。') + `
        <div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="割线逼近切线的动态图象"><defs><clipPath id="clip-w3t"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g clip-path="url(#clip-w3t)">
          <path d="${polyPath(fr, f, -1.5, 3.2, 260)}" fill="none" stroke="#534a3e" stroke-width="3" stroke-linecap="round"/>
          <line data-w3-secant stroke="#9a3f32" stroke-width="2.5"/><line data-w3-tangent stroke="#2d6173" stroke-width="2.2" stroke-dasharray="8 5"/>
          <circle data-w3-p r="6" fill="#2d6173" stroke="#fffaf0" stroke-width="2"/><circle data-w3-q r="6.5" fill="#c14e36" stroke="#fffaf0" stroke-width="2"/>
        </g>
        <text data-w3-plabel x="${fr.px(x0) + 10}" y="${fr.py(f(x0)) - 13}" font-size="13" font-weight="700" fill="#2d6173">P</text><text data-w3-qLabel font-size="13" font-weight="700" fill="#9a3f32">Q</text>
        <text x="${fr.px(x0)}" y="${fr.py(f(x0)) + 23}" text-anchor="middle" font-size="11" fill="#5f5344">x₀ = 0.5</text></svg></div>
        <div class="slider-grid"><label class="slider-row"><span>h（Q 相对 P 的横坐标差）</span><input type="range" data-w3-h min="-1.8" max="1.8" step="0.05" value="${state.h}"><output data-w3-hval>${signed(state.h, 2)}</output></label></div>
        <div class="readout-row"><span><b>Q 的坐标</b> <span data-w3-qval></span></span><span><b>割线斜率 Δy/Δx</b> <span data-w3-sec></span></span><span><b>切线斜率 f′(0.5)</b> <span data-w3-tan></span></span><span><b>两者之差</b> <span data-w3-gap></span></span></div>
        <div class="lab-controls"><button class="btn btn-primary" data-w3-play>▶ 收拢割线</button><button class="btn btn-ghost" data-w3-step>⏭ 单步</button><button class="btn btn-ghost" data-w3-dir>↩ 倒带（远离）</button><button class="btn btn-ghost" data-w3-side>⇆ 换到另一侧</button><button class="btn btn-ghost" data-w3-reset>↺ 重置</button><span class="lab-tip" data-w3-msg></span></div>`;
      const frIn = fr;
      function update() {
        const h = state.h;
        const qx = x0 + h, qy = f(qx), py = f(x0);
        frIn.px = fr.px; frIn.py = fr.py;
        const msec = (qy - py) / h;
        el.querySelector('[data-w3-secant]').setAttribute('x1', fr.px(-1.5)); el.querySelector('[data-w3-secant]').setAttribute('y1', fr.py(py + msec * (-1.5 - x0)));
        el.querySelector('[data-w3-secant]').setAttribute('x2', fr.px(3.2)); el.querySelector('[data-w3-secant]').setAttribute('y2', fr.py(py + msec * (3.2 - x0)));
        const d = df(x0);
        el.querySelector('[data-w3-tangent]').setAttribute('x1', fr.px(-1.5)); el.querySelector('[data-w3-tangent]').setAttribute('y1', fr.py(py + d * (-1.5 - x0)));
        el.querySelector('[data-w3-tangent]').setAttribute('x2', fr.px(3.2)); el.querySelector('[data-w3-tangent]').setAttribute('y2', fr.py(py + d * (3.2 - x0)));
        const pp = el.querySelector('[data-w3-p]'); pp.setAttribute('cx', fr.px(x0)); pp.setAttribute('cy', fr.py(py));
        const q = el.querySelector('[data-w3-q]'); q.setAttribute('cx', fr.px(qx)); q.setAttribute('cy', fr.py(qy));
        const ql = el.querySelector('[data-w3-qLabel]'); ql.setAttribute('x', fr.px(qx) + 10); ql.setAttribute('y', fr.py(qy) - 11);
        el.querySelector('[data-w3-hval]').textContent = signed(h, 2);
        el.querySelector('[data-w3-qval]').textContent = `Q(${fnum(qx, 2)}, ${fnum(qy, 2)})`;
        el.querySelector('[data-w3-sec]').textContent = fnum(msec, 3);
        el.querySelector('[data-w3-tan]').textContent = fnum(d, 3);
        el.querySelector('[data-w3-gap]').textContent = fnum(Math.abs(msec - d), 3);
        const msg = el.querySelector('[data-w3-msg]');
        if (Math.abs(h) <= 0.061) msg.textContent = '现在 |h| 很小：割线与切线几乎重合，但 h ≠ 0。这一点点的方向就是“瞬时”。';
        else if (h > 0) msg.textContent = 'Q 在 P 的右侧，h > 0。';
        else msg.textContent = 'Q 在 P 的左侧，h < 0。';
      }
      function label() {
        const b = el.querySelector('[data-w3-play]');
        if (b) b.textContent = timer ? '⏸ 暂停' : '▶ 收拢割线';
        const d = el.querySelector('[data-w3-dir]'); if (d) d.textContent = direction === 1 ? '↩ 倒带（远离）' : '▶ 反向（靠近）';
      }
      function advance(stepCount) {
        const sign = state.h >= 0 ? 1 : -1;
        let mag = Math.abs(state.h);
        // 倒带只切换逼近方向，不应先走一步；显式传入 0 时必须原地不动。
        for (let i = 0; i < (stepCount === undefined ? 1 : stepCount); i++) {
          mag += direction === 1 ? -0.06 : 0.06;
          if (mag <= 0.05) { mag = 0.05; break; }
          if (mag >= 1.8) { mag = 1.8; break; }
        }
        state.h = rnd(sign * mag, 2);
        el.querySelector('[data-w3-h]').value = state.h;
        ctx.save(state);
        update(); label();
        return !((direction === 1 && mag <= 0.0501) || (direction === -1 && mag >= 1.799));
      }
      el.querySelector('[data-w3-h]').addEventListener('input', e => {
        stop(); let v = Number(e.target.value); if (Math.abs(v) < 0.05) v = 0.05; state.h = v; e.target.value = state.h; ctx.save(state); update(); label();
      });
      el.querySelector('[data-w3-play]').addEventListener('click', () => {
        if (timer) { stop(); label(); return; }
        if (direction === 1 && Math.abs(state.h) <= 0.051) { state.h = 1.2; el.querySelector('[data-w3-h]').value = state.h; update(); }
        if (direction === -1 && Math.abs(state.h) >= 1.799) { state.h = 0.05; el.querySelector('[data-w3-h]').value = state.h; update(); }
        timer = window.__fmTimer(() => { if (!advance(1)) { stop(); label(); } }, 75);
        label();
      });
      el.querySelector('[data-w3-step]').addEventListener('click', () => { stop(); advance(1); label(); });
      el.querySelector('[data-w3-dir]').addEventListener('click', () => { stop(); direction = direction === 1 ? -1 : 1; label(); advance(0); });
      el.querySelector('[data-w3-side]').addEventListener('click', () => { stop(); state.h = Math.abs(state.h) * -1; el.querySelector('[data-w3-h]').value = state.h; ctx.save(state); update(); label(); });
      el.querySelector('[data-w3-reset]').addEventListener('click', () => { stop(); state.h = 1.2; direction = 1; ctx.save(state); el.querySelector('[data-w3-h]').value = state.h; update(); label(); });
      update(); label();
    }

    /* ---- 面积实验室 ---- */
    function renderArea() {
      const fr = frame({ xmin: 0, xmax: 4, ymin: 0, ymax: 6, w: 285, h: 255, L: 34, R: 12, T: 14, B: 30, xticks: ticks(0, 4, 1), yticks: yticks(0, 4, 2), xlabel: 't', ylabel: 'g(t)' });
      const fr2 = frame({ xmin: 0, xmax: 4, ymin: 0, ymax: 10, w: 285, h: 255, L: 34, R: 12, T: 14, B: 30, xticks: ticks(0, 4, 1), yticks: yticks(0, 10, 5), xlabel: 'x', ylabel: 'F(x)' });
      el.innerHTML = topBar('矩形和怎样铺出定积分？', 'g(t)=¼t²+1 在 [0,4] 上递增。左图把区间 n 等分，用右端点高做上矩形；右图 F(x)=∫₀ˣg(t)dt 是累积曲线。') + `
        <div class="dual-chart"><div class="mini-chart"><div class="mini-title">g(t) 的右端点矩形（上矩形和）</div><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="右端点矩形逼近面积"><defs><clipPath id="clip-w3a"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g data-w3-bars clip-path="url(#clip-w3a)"></g><g clip-path="url(#clip-w3a)"><path d="${polyPath(fr, g, 0, 4, 120)}" fill="none" stroke="#534a3e" stroke-width="2.6"/><line data-w3-probe-line x1="0" y1="0" x2="0" y2="0" stroke="#9a3f32" stroke-width="1.6" stroke-dasharray="3 4"/><circle data-w3-gdot r="4.5" fill="#9a3f32" stroke="#fffaf0" stroke-width="2"/></g></svg></div>
        <div class="mini-chart"><div class="mini-title">累积：F(x)=∫₀ˣg(t)dt</div><svg class="lab-svg" viewBox="0 0 ${fr2.w} ${fr2.h}" role="img" aria-label="累积函数曲线"><defs><clipPath id="clip-w3a2"><rect x="${fr2.L}" y="${fr2.T}" width="${fr2.w - fr2.L - fr2.R}" height="${fr2.h - fr2.T - fr2.B}"/></clipPath></defs>${fr2.s}<g clip-path="url(#clip-w3a2)"><path d="${polyPath(fr2, G, 0, 4, 120)}" fill="none" stroke="#6f4a70" stroke-width="3" stroke-linecap="round"/><line data-w3-fprobe-line x1="0" y1="0" x2="0" y2="0" stroke="#9a3f32" stroke-width="1.5" stroke-dasharray="3 4"/><circle data-w3-fdot r="5" fill="#9a3f32" stroke="#fffaf0" stroke-width="2"/></g></svg></div></div>
        <div class="slider-grid two"><label class="slider-row"><span>分割数 n</span><input type="range" data-w3-n min="2" max="60" step="1" value="${state.n}"><output data-w3-nval>${state.n}</output></label><label class="slider-row"><span>探针 x</span><input type="range" data-w3-probe min="0" max="4" step="0.05" value="${state.probe}"><output data-w3-probeval>${fnum(state.probe, 2)}</output></label></div>
        <div class="readout-row"><span><b>已铺矩形</b> <span data-w3-reveal></span></span><span><b>当前矩形面积和</b> <span data-w3-partial></span></span><span><b>完整上矩形和 Rₙ</b> <span data-w3-upper></span></span><span><b>精确面积 28/3</b> ${fnum(exactArea, 4)}</span><span><b>误差</b> <span data-w3-error></span></span></div>
        <div class="readout-row"><span><b>探针 x</b> ${fnum(state.probe, 2)}</span><span><b>被累积的高度 g(x)</b> <span data-w3-gval></span></span><span><b>累积量 F(x)</b> <span data-w3-fval></span></span><span><b>F′(x)</b> <span data-w3-fprime></span></span></div>
        <div class="lab-controls"><button class="btn btn-primary" data-w3-reveal-btn>▶ 逐条铺开矩形</button><button class="btn btn-ghost" data-w3-scan>▶ 扫描累积曲线</button><button class="btn btn-ghost" data-w3-reset>↺ 重置图层</button><span class="lab-tip">F 的切线斜率，恰好回到被累积的 g(x)。</span></div>`;
      reveal = state.n;
      function upperSum(count) {
        let su = 0; const ww = 4 / state.n;
        for (let i = 0; i < count; i++) { const xr = (i + 1) * ww; su += g(xr) * ww; }
        return su;
      }
      function drawBars() {
        const bars = el.querySelector('[data-w3-bars]');
        let s = '';
        const w = 4 / state.n;
        for (let i = 0; i < reveal; i++) {
          const xl = i * w, xr = (i + 1) * w, y = g(xr);
          const x = fr.px(xl) + 0.5, yp = fr.py(y), hh = fr.py(0) - yp, ww = Math.max(1, fr.px(xr) - fr.px(xl) - 1);
          s += `<rect x="${x.toFixed(2)}" y="${yp.toFixed(2)}" width="${ww.toFixed(2)}" height="${hh.toFixed(2)}" fill="#c78f62" fill-opacity=".42" stroke="#9a6a40" stroke-width="1"/>`;
        }
        bars.innerHTML = s;
        const partial = upperSum(reveal), full = upperSum(state.n);
        el.querySelector('[data-w3-reveal]').textContent = reveal + ' / ' + state.n + ' 条';
        el.querySelector('[data-w3-partial]').textContent = fnum(partial, 4);
        el.querySelector('[data-w3-upper]').textContent = fnum(full, 4);
        el.querySelector('[data-w3-error]').textContent = fnum(full - exactArea, 4);
      }
      function updateProbe() {
        const x = state.probe, y = g(x), fy = G(x);
        el.querySelector('[data-w3-gdot]').setAttribute('cx', fr.px(x)); el.querySelector('[data-w3-gdot]').setAttribute('cy', fr.py(y));
        el.querySelector('[data-w3-fdot]').setAttribute('cx', fr2.px(x)); el.querySelector('[data-w3-fdot]').setAttribute('cy', fr2.py(fy));
        const l1 = el.querySelector('[data-w3-probe-line]'); l1.setAttribute('x1', fr.px(x)); l1.setAttribute('y1', fr.py(0)); l1.setAttribute('x2', fr.px(x)); l1.setAttribute('y2', fr.py(y));
        const l2 = el.querySelector('[data-w3-fprobe-line]'); l2.setAttribute('x1', fr2.px(x)); l2.setAttribute('y1', fr2.py(0)); l2.setAttribute('x2', fr2.px(x)); l2.setAttribute('y2', fr2.py(fy));
        el.querySelector('[data-w3-probeval]').textContent = fnum(x, 2);
        el.querySelector('[data-w3-gval]').textContent = fnum(y, 3);
        el.querySelector('[data-w3-fval]').textContent = fnum(fy, 3);
        el.querySelector('[data-w3-fprime]').textContent = fnum(y, 3) + ' = g(x) ✓';
      }
      function labels() {
        const b1 = el.querySelector('[data-w3-reveal-btn]'), b2 = el.querySelector('[data-w3-scan]');
        if (b1) b1.textContent = timerKind === 'reveal' ? '⏸ 暂停铺开' : '▶ 逐条铺开矩形';
        if (b2) b2.textContent = timerKind === 'scan' ? '⏸ 暂停扫描' : '▶ 扫描累积曲线';
      }
      function startReveal() {
        if (timerKind === 'reveal') { stop(); labels(); return; }
        stop(); if (reveal >= state.n) { reveal = 0; drawBars(); }
        timer = window.__fmTimer(() => {
          reveal++; drawBars(); labels(); ctx.save(state);
          if (reveal >= state.n) { stop(); labels(); }
        }, 95); timerKind = 'reveal'; labels();
      }
      function startScan() {
        if (timerKind === 'scan') { stop(); labels(); return; }
        stop(); if (state.probe >= 3.99) { state.probe = 0; el.querySelector('[data-w3-probe]').value = 0; updateProbe(); }
        timer = window.__fmTimer(() => {
          state.probe = clamp(state.probe + 0.06, 0, 4); el.querySelector('[data-w3-probe]').value = state.probe; updateProbe(); ctx.save(state);
          if (state.probe >= 3.99) { stop(); labels(); }
        }, 55); timerKind = 'scan'; labels();
      }
      el.querySelector('[data-w3-n]').addEventListener('input', e => { stop(); state.n = Number(e.target.value); reveal = state.n; el.querySelector('[data-w3-nval]').textContent = state.n; ctx.save(state); drawBars(); labels(); });
      el.querySelector('[data-w3-probe]').addEventListener('input', e => { stop(); state.probe = Number(e.target.value); ctx.save(state); updateProbe(); labels(); });
      el.querySelector('[data-w3-reveal-btn]').addEventListener('click', startReveal);
      el.querySelector('[data-w3-scan]').addEventListener('click', startScan);
      el.querySelector('[data-w3-reset]').addEventListener('click', () => { stop(); state.n = 8; state.probe = 2; reveal = 8; el.querySelector('[data-w3-n]').value = 8; el.querySelector('[data-w3-nval]').textContent = 8; el.querySelector('[data-w3-probe]').value = 2; drawBars(); updateProbe(); labels(); ctx.save(state); });
      drawBars(); updateProbe(); labels();
    }
    render();
    return { destroy: stop };
  }

  /* =============================== W4 弦振动与正弦 =============================== */
  function mountW4(el, track, ctx) {
    const state = Object.assign({ tab: 'pluck', pluck: 0.5, probe: 0.35, A: 1.5, omega: 2, phi: 0.25 }, ctx.state);
    let timer = null;
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function topBar() {
      return `<div class="lab-top"><div><div class="lab-kicker">操作台</div><h4>一个“形状”，一个“式子”</h4><p class="lab-note">在 [0,1] 上，三角形拨弦是分段函数；正弦波用 A、ω、φ 把周期与对称写进式子。</p></div><div class="lab-buttons" role="group" aria-label="切换弦模型"><button class="pill ${state.tab === 'pluck' ? 'is-on' : ''}" data-w4-tab="pluck" aria-pressed="${state.tab === 'pluck'}">三角形拨弦</button><button class="pill ${state.tab === 'sine' ? 'is-on' : ''}" data-w4-tab="sine" aria-pressed="${state.tab === 'sine'}">欧拉的正弦式</button></div></div>`;
    }
    function render() { stop(); if (state.tab === 'sine') renderSine(); else renderPluck(); el.querySelectorAll('[data-w4-tab]').forEach(b => b.addEventListener('click', () => { stop(); state.tab = b.dataset.w4Tab; ctx.save(state); render(); })); }

    function renderPluck() {
      state.probe = clamp(state.probe, 0.05, 0.95);
      const fr = frame({ xmin: -0.05, xmax: 1.05, ymin: -0.25, ymax: 1.28, w: 560, h: 345, xticks: [{ x: 0, label: '0' }, { x: .25, label: '.25' }, { x: .5, label: '.5' }, { x: .75, label: '.75' }, { x: 1, label: '1' }], yticks: yticks(0, 1, .5), xlabel: '弦上位置 x', ylabel: '位移 y' });
      el.innerHTML = topBar() + `<div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="三角形拨弦的图象"><defs><clipPath id="clip-w4p"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g clip-path="url(#clip-w4p)"><line x1="${fr.px(0)}" y1="${fr.py(0)}" x2="${fr.px(1)}" y2="${fr.py(0)}" stroke="#cbbdaa" stroke-width="2"/><path data-w4-curve fill="none" stroke="#9a3f32" stroke-width="3.5" stroke-linejoin="round"/><line data-w4-vline x1="0" y1="${fr.py(-.25)}" x2="0" y2="${fr.py(1.25)}" stroke="#2d6173" stroke-width="1.8" stroke-dasharray="4 5"/><circle data-w4-probe r="6" fill="#2d6173" stroke="#fffaf0" stroke-width="2"/></g></svg></div>
        <div class="slider-grid two"><label class="slider-row"><span>拨弦位置 p（弦峰）</span><input type="range" data-w4-pluck min="0.15" max="0.85" step="0.05" value="${state.pluck}"><output data-w4-pluckval>${fnum(state.pluck, 2)}</output></label><label class="slider-row"><span>取一个横坐标 x</span><input type="range" data-w4-probe min="0.05" max="0.95" step="0.05" value="${state.probe}"><output data-w4-probeval>${fnum(state.probe, 2)}</output></label></div>
        <div class="readout-row"><span><b>左支 y=x/p</b></span><span><b>右支 y=(1−x)/(1−p)</b></span><span><b>当前 x</b> <span data-w4-xval></span></span><span><b>唯一输出 f(x)</b> <span data-w4-yval></span></span></div>
        <div class="lab-controls"><button class="btn btn-ghost" data-w4-play>▶ 扫描横坐标</button><button class="btn btn-ghost" data-w4-reset>↺ 重置</button><span class="lab-tip">尖点没有破坏“函数”的资格：每个 x 仍然只有一个位移 y。</span></div>`;
      const x0 = state.probe;
      function yAt(p, x) { return x <= p ? x / p : (1 - x) / (1 - p); }
      function update() {
        const p = state.pluck;
        const d = `M ${fr.px(0)} ${fr.py(0)} L ${fr.px(p)} ${fr.py(1)} L ${fr.px(1)} ${fr.py(0)}`;
        el.querySelector('[data-w4-curve]').setAttribute('d', d);
        const x = state.probe, y = yAt(p, x);
        const ln = el.querySelector('[data-w4-vline]'); ln.setAttribute('x1', fr.px(x)); ln.setAttribute('x2', fr.px(x));
        const dEl = el.querySelector('svg [data-w4-probe]'); dEl.setAttribute('cx', fr.px(x)); dEl.setAttribute('cy', fr.py(y));
        el.querySelector('[data-w4-pluckval]').textContent = fnum(p, 2); el.querySelector('[data-w4-probeval]').textContent = fnum(x, 2); el.querySelector('[data-w4-xval]').textContent = fnum(x, 2);
        el.querySelector('[data-w4-yval]').textContent = fnum(y, 3) + (x <= p ? '（左支）' : '（右支）');
      }
      function lab() { const b = el.querySelector('[data-w4-play]'); if (b) b.textContent = timer ? '⏸ 暂停扫描' : '▶ 扫描横坐标'; }
      el.querySelector('[data-w4-pluck]').addEventListener('input', e => { stop(); state.pluck = Number(e.target.value); ctx.save(state); update(); lab(); });
      el.querySelector('input[data-w4-probe]').addEventListener('input', e => { stop(); state.probe = Number(e.target.value); ctx.save(state); update(); lab(); });
      el.querySelector('[data-w4-play]').addEventListener('click', () => {
        if (timer) { stop(); lab(); return; }
        if (state.probe >= 0.949) { state.probe = 0.05; el.querySelector('input[data-w4-probe]').value = state.probe; }
        timer = window.__fmTimer(() => { state.probe = rnd(clamp(state.probe + 0.05, 0.05, 0.95), 2); el.querySelector('input[data-w4-probe]').value = state.probe; update(); ctx.save(state); if (state.probe >= 0.95) { stop(); lab(); } }, 140); lab();
      });
      el.querySelector('[data-w4-reset]').addEventListener('click', () => { stop(); Object.assign(state, { pluck: .5, probe: .35 }); el.querySelector('[data-w4-pluck]').value = .5; el.querySelector('input[data-w4-probe]').value = .35; ctx.save(state); update(); lab(); });
      update(); lab();
    }

    function renderSine() {
      const pi = Math.PI, xmax = 4 * pi;
      state.probe = clamp(state.probe, 0, xmax);
      const fr = frame({ xmin: 0, xmax, ymin: -2.5, ymax: 2.5, w: 560, h: 345, xticks: [{ x: 0, label: '0' }, { x: pi, label: 'π' }, { x: 2 * pi, label: '2π' }, { x: 3 * pi, label: '3π' }, { x: 4 * pi, label: '4π' }], yticks: yticks(-2, 2, 1), xlabel: 't', ylabel: 'y' });
      el.innerHTML = topBar() + `<div class="chart-title" data-w4-formula></div><div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="调节振幅和角频率的正弦曲线"><defs><clipPath id="clip-w4s"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g clip-path="url(#clip-w4s)"><path data-w4-curve fill="none" stroke="#9a3f32" stroke-width="3" stroke-linecap="round"/><line data-w4-vline x1="0" y1="${fr.py(-2.5)}" x2="0" y2="${fr.py(2.5)}" stroke="#2d6173" stroke-width="1.6" stroke-dasharray="4 5"/><circle data-w4-probe r="6" fill="#2d6173" stroke="#fffaf0" stroke-width="2"/></g></svg></div>
        <div class="slider-grid three"><label class="slider-row"><span>振幅 A</span><input type="range" data-w4-A min="0.5" max="2" step="0.1" value="${state.A}"><output data-w4-Aval>${fnum(state.A, 1)}</output></label><label class="slider-row"><span>角频率 ω</span><input type="range" data-w4-omega min="1" max="3" step="0.5" value="${state.omega}"><output data-w4-omegaval>${fnum(state.omega, 1)}</output></label><label class="slider-row"><span>相位 φ / π</span><input type="range" data-w4-phi min="0" max="1" step="0.25" value="${state.phi}"><output data-w4-phival>${fnum(state.phi, 2)}π</output></label></div>
        <div class="slider-grid"><label class="slider-row"><span>探针 t（0 到 4π）</span><input type="range" data-w4-probe min="0" max="${rnd(4 * pi, 3)}" step="0.05" value="${state.probe}"><output data-w4-probeval>${fnum(state.probe, 2)}</output></label></div>
        <div class="readout-row"><span><b>周期 T=2π/ω</b> <span data-w4-period></span></span><span><b>振幅 A</b> ${fnum(state.A, 1)}</span><span><b>值域</b> [−${fnum(state.A, 1)}, ${fnum(state.A, 1)}]</span><span><b>当前 y(t)</b> <span data-w4-yval></span></span></div>
        <div class="lab-controls"><button class="btn btn-ghost" data-w4-play>▶ 沿波扫描</button><button class="btn btn-ghost" data-w4-reset>↺ 重置</button><span class="lab-tip">A 改变上下幅度；ω 改变周期的疏密；φ 只让波形左右平移。</span></div>`;
      function yAt(t) { return state.A * Math.sin(state.omega * t + state.phi * pi); }
      function update() {
        const d = polyPath(fr, yAt, 0, xmax, 360);
        el.querySelector('[data-w4-curve]').setAttribute('d', d);
        el.querySelector('[data-w4-formula]').textContent = `y = ${fnum(state.A, 1)} · sin(${fnum(state.omega, 1)}t + ${fnum(state.phi, 2)}π)`;
        const x = clamp(state.probe, 0, xmax), y = yAt(x);
        const l = el.querySelector('[data-w4-vline]'); l.setAttribute('x1', fr.px(x)); l.setAttribute('x2', fr.px(x));
        const c = el.querySelector('svg [data-w4-probe]'); c.setAttribute('cx', fr.px(x)); c.setAttribute('cy', fr.py(y));
        ['A', 'omega', 'phi'].forEach(k => { const o = el.querySelector('[data-w4-' + k + 'val]'); if (o) { const v = state[k]; o.textContent = k === 'phi' ? fnum(v, 2) + 'π' : fnum(v, 1); } });
        const pr = el.querySelector('[data-w4-probeval]'); if (pr) pr.textContent = fnum(x, 2);
        el.querySelector('[data-w4-period]').textContent = fnum(2 * Math.PI / state.omega, 3) + ' ≈ ' + fnum(2 * Math.PI / state.omega / Math.PI, 2) + 'π';
        el.querySelector('[data-w4-yval]').textContent = fnum(y, 3);
      }
      function lab() { const b = el.querySelector('[data-w4-play]'); if (b) b.textContent = timer ? '⏸ 暂停扫描' : '▶ 沿波扫描'; }
      ['A', 'omega', 'phi'].forEach(key => el.querySelector('[data-w4-' + key + ']').addEventListener('input', e => { stop(); state[key] = Number(e.target.value); ctx.save(state); update(); lab(); }));
      el.querySelector('input[data-w4-probe]').addEventListener('input', e => { stop(); state.probe = Number(e.target.value); ctx.save(state); update(); lab(); });
      el.querySelector('[data-w4-play]').addEventListener('click', () => {
        if (timer) { stop(); lab(); return; }
        if (state.probe >= xmax - 0.05) { state.probe = 0; el.querySelector('input[data-w4-probe]').value = 0; }
        timer = window.__fmTimer(() => { state.probe = rnd(clamp(state.probe + 0.1, 0, xmax), 2); el.querySelector('input[data-w4-probe]').value = state.probe; update(); ctx.save(state); if (state.probe >= xmax - 0.05) { stop(); lab(); } }, 55); lab();
      });
      el.querySelector('[data-w4-reset]').addEventListener('click', () => { stop(); Object.assign(state, { A: 1.5, omega: 2, phi: 0.25, probe: 1 }); el.querySelector('[data-w4-A]').value = state.A; el.querySelector('[data-w4-omega]').value = state.omega; el.querySelector('[data-w4-phi]').value = state.phi; el.querySelector('input[data-w4-probe]').value = state.probe; ctx.save(state); update(); lab(); });
      update(); lab();
    }
    render();
    return { destroy: stop };
  }

  /* =============================== W5 竖直检验 =============================== */
  function mountW5(el, track, ctx) {
    const state = Object.assign({ relation: 'parabola', scanX: 0.5 }, ctx.state);
    let timer = null;
    const rels = {
      parabola: { name: '抛物线', subtitle: 'y = x²', verdict: '是函数：每条竖直线至多 1 个交点。', ranges: { xmin: -2.7, xmax: 2.7, ymin: -2, ymax: 6.6 } },
      circle: { name: '整圆', subtitle: 'x² + y² = 4', verdict: '不是函数：竖线 x = 0 穿过两个点 (0,2) 与 (0,−2)。', ranges: { xmin: -2.7, xmax: 2.7, ymin: -2.7, ymax: 2.7 } },
      scatter: { name: '散点记录', subtitle: '一组输入—输出数据', verdict: '不是函数：x = −2 与 x = 1 各对应两个输出。', ranges: { xmin: -2.7, xmax: 2.7, ymin: -2.7, ymax: 2.7 } }
    };
    const scatter = [[-2, 1], [-2, -1], [-1.5, 2], [-1, -0.5], [-0.5, 1], [0, 0], [0.5, 1.5], [1, 1], [1, -1], [1.5, 0.2], [2, 1.2], [2.5, -0.4]];
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function hits(rel, x) {
      if (rel === 'parabola') return [[x, x * x]];
      if (rel === 'circle') { const r2 = 4 - x * x; if (r2 < -1e-9) return []; const y = Math.sqrt(Math.max(0, r2)); return Math.abs(y) < 1e-9 ? [[x, 0]] : [[x, y], [x, -y]]; }
      return scatter.filter(p => Math.abs(p[0] - x) < 0.02);
    }
    function msg(rel, count) {
      if (count === 1) return { kind: 'good', text: '这条竖线只有 1 个交点：在这个 x 上，输出是唯一的。' };
      if (count === 0) return { kind: 'neutral', text: rel === 'scatter' ? '这条竖线没有经过已记录的点。继续移动，找一找有没有一个 x 对应两个点的地方。' : '这条竖线没有交点：这个 x 不在关系的定义域里。' };
      return { kind: 'bad', text: '这条竖线有 ' + count + ' 个交点：同一个 x 对应了多个 y，违反“唯一输出”。' };
    }
    function render() {
      stop();
      const rel = state.relation, info = rels[rel], rg = info.ranges;
      const fr = frame(Object.assign({ w: 430, h: 385, L: 78, R: 17, T: 16, B: 34, xticks: ticks(-2, 2, 1), yticks: yticks(-2, rel === 'parabola' ? 6 : 2, 1), xlabel: 'x', ylabel: 'y' }, rg));
      let shape = '';
      if (rel === 'parabola') shape = `<path d="${polyPath(fr, x => x * x, -2.5, 2.5, 160)}" fill="none" stroke="#534a3e" stroke-width="3" stroke-linecap="round"/>`;
      if (rel === 'circle') shape = `<circle cx="${fr.px(0)}" cy="${fr.py(0)}" r="${Math.abs(fr.px(2) - fr.px(0))}" fill="none" stroke="#534a3e" stroke-width="3"/>`;
      if (rel === 'scatter') shape = scatter.map(p => `<circle cx="${fr.px(p[0])}" cy="${fr.py(p[1])}" r="5" fill="#534a3e"/>`).join('');
      el.innerHTML = `<div class="lab-top"><div><div class="lab-kicker">操作台</div><h4>${esc(info.name)} <span class="mono-sub">${esc(info.subtitle)}</span></h4><p class="lab-note">拖动竖直扫描线（橙色虚线），数一数它与关系的交点。竖线检验只关心：同一个 x，能不能得到多于一个 y？</p></div><div class="lab-buttons" role="group" aria-label="选择对应关系">${Object.keys(rels).map(k => `<button class="pill ${rel === k ? 'is-on' : ''}" data-w5-rel="${k}" aria-pressed="${rel === k}">${rels[k].name}</button>`).join('')}</div></div>
        <div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="竖直扫描线检验对应关系">${fr.s}${shape}<line data-w5-scan x1="${fr.px(state.scanX)}" y1="${fr.T}" x2="${fr.px(state.scanX)}" y2="${fr.h - fr.B}" stroke="#d07a27" stroke-width="2.3" stroke-dasharray="8 5"/><g data-w5-hits></g><text data-w5-scantext font-size="12" font-weight="700" fill="#b25e17"></text></svg></div>
        <div class="slider-grid"><label class="slider-row"><span>扫描位置 x</span><input type="range" data-w5-x min="-2.5" max="2.5" step="0.05" value="${state.scanX}"><output data-w5-xval>${fnum(state.scanX, 2)}</output></label></div>
        <div class="count-row"><div class="count-badge" data-w5-count>0</div><div><div class="count-caption">这条竖线上的交点数</div><div class="verdict-line" data-w5-msg></div></div></div>
        <div class="relation-verdict"><b>整个关系呢？</b> <span>${esc(info.verdict)}</span></div>
        <div class="lab-controls"><button class="btn btn-primary" data-w5-play>▶ 自动扫描</button><button class="btn btn-ghost" data-w5-jump-bad>${rel === 'parabola' ? '↺ 回到顶点 x = 0' : '跳到“一对多”的位置'}</button><span class="lab-tip">函数允许“多对一”，不允许“一对多”。</span></div>`;
      bind(fr);
      update(fr);
    }
    function bind(fr) {
      el.querySelectorAll('[data-w5-rel]').forEach(b => b.addEventListener('click', () => { stop(); state.relation = b.dataset.w5Rel; ctx.save(state); render(); }));
      el.querySelector('[data-w5-x]').addEventListener('input', e => { stop(); state.scanX = Number(e.target.value); ctx.save(state); update(fr); label(); });
      el.querySelector('[data-w5-play]').addEventListener('click', togglePlay);
      el.querySelector('[data-w5-jump-bad]').addEventListener('click', () => { stop(); state.scanX = state.relation === 'circle' ? 0 : state.relation === 'scatter' ? 1 : 0; el.querySelector('[data-w5-x]').value = state.scanX; ctx.save(state); update(fr); label(); });
    }
    function update(fr) {
      const x = state.scanX, hh = hits(state.relation, x);
      const scan = el.querySelector('[data-w5-scan]'); scan.setAttribute('x1', fr.px(x)); scan.setAttribute('x2', fr.px(x));
      el.querySelector('[data-w5-hits]').innerHTML = hh.map(p => `<circle cx="${fr.px(p[0])}" cy="${fr.py(p[1])}" r="7" fill="#d07a27" stroke="#fffaf0" stroke-width="2.4"/>`).join('');
      const st = el.querySelector('[data-w5-scantext]'); st.setAttribute('x', fr.px(x) + 7); st.setAttribute('y', fr.T + 15); st.textContent = 'x = ' + fnum(x, 2);
      el.querySelector('[data-w5-xval]').textContent = fnum(x, 2);
      const countEl = el.querySelector('[data-w5-count]'); countEl.textContent = hh.length; countEl.dataset.kind = hh.length >= 2 ? 'bad' : hh.length === 1 ? 'good' : 'neutral';
      const m = msg(state.relation, hh.length);
      const mEl = el.querySelector('[data-w5-msg]'); mEl.textContent = m.text; mEl.dataset.kind = m.kind;
    }
    function label() { const b = el.querySelector('[data-w5-play]'); if (b) b.textContent = timer ? '⏸ 暂停扫描' : '▶ 自动扫描'; }
    function togglePlay() {
      if (timer) { stop(); label(); return; }
      timer = window.__fmTimer(() => {
        state.scanX = rnd(state.scanX + 0.05, 2);
        if (state.scanX > 2.5001) state.scanX = -2.5;
        const inp = el.querySelector('[data-w5-x]'); if (inp) inp.value = state.scanX;
        // 只使用 px/py：用相同坐标范围重新计算映射（不会改 SVG）。
        const full = frame(Object.assign({ w: 430, h: 385, L: 78, R: 17, T: 16, B: 34 }, rels[state.relation].ranges));
        update(full);
        ctx.save(state);
      }, 70);
      label();
    }
    render();
    return { destroy: stop };
  }

  window.__FMLabsPart2 = { mountW3, mountW4, mountW5 };
})();
