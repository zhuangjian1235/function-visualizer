/* 实验台 6：无限接近显微镜（极限 / 可导 / ε–δ） */
(function () {
  'use strict';
  const P = window.__FMLabsPart1;
  const { esc, rnd, fnum, clamp, frame, polyPath, ticks, yticks } = P;

  function mountW6(el, track, ctx) {
    const state = Object.assign({ tab: 'limit', closeIdx: 2, smoothFn: 'abs', probe: 0, eps: 0.4, delta: 0.1 }, ctx.state);
    let timer = null;
    const hs = [1, 0.8, 0.5, 0.25, 0.1, 0.05, 0.02, 0.01];
    if (track !== 'uni' && state.tab === 'eps') state.tab = 'limit';
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function tabs() {
      const note = track === 'h1' ? '观景窗：只观察趋势，不用背 ε–δ。看到函数靠近哪个值，就是一种收获。' : track === 'review' ? '靠近一点时输出趋向什么？连续与可导差在哪里？先观察，再用自己的话说清楚。' : '靠近一点时输出趋向什么？连续与可导差在哪里？大学衔接：还可以亲手挑战 ε 与 δ。';
      return `<div class="lab-top"><div><div class="lab-kicker">操作台</div><h4>把“无限接近”放到显微镜下</h4><p class="lab-note">${note}</p></div><div class="lab-buttons" role="group" aria-label="切换显微镜模式"><button class="pill ${state.tab === 'limit' ? 'is-on' : ''}" data-w6-tab="limit" aria-pressed="${state.tab === 'limit'}">靠近与空心点</button><button class="pill ${state.tab === 'smooth' ? 'is-on' : ''}" data-w6-tab="smooth" aria-pressed="${state.tab === 'smooth'}">连续与可导</button>${track === 'uni' ? `<button class="pill ${state.tab === 'eps' ? 'is-on' : ''}" data-w6-tab="eps" aria-pressed="${state.tab === 'eps'}">ε–δ 挑战</button>` : ''}</div></div>`;
    }
    function bindTabs() { el.querySelectorAll('[data-w6-tab]').forEach(b => b.addEventListener('click', () => { stop(); state.tab = b.dataset.w6Tab; ctx.save(state); render(); })); }
    function render() { stop(); if (state.tab === 'smooth') renderSmooth(); else if (state.tab === 'eps' && track === 'uni') renderEps(); else renderLimit(); bindTabs(); }

    function renderLimit() {
      const fr = frame({ xmin: -0.25, xmax: 3.25, ymin: 0.5, ymax: 4.25, w: 560, h: 345, xticks: ticks(0, 3, 1), yticks: yticks(1, 4, 1), xlabel: 'x', ylabel: 'y' });
      el.innerHTML = tabs() + `<div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="函数在 x 等于 1 处有空心点的图象"><defs><clipPath id="clip-w6l"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g clip-path="url(#clip-w6l)"><path d="${polyPath(fr, x => x + 1, -0.25, 3.25, 40)}" fill="none" stroke="#534a3e" stroke-width="3" stroke-linecap="round"/></g>
        <circle cx="${fr.px(1)}" cy="${fr.py(2)}" r="7" fill="#fffaf0" stroke="#9a3f32" stroke-width="3"/><text x="${fr.w - fr.R - 8}" y="${fr.T + 22}" text-anchor="end" font-size="12" fill="#9a3f32" font-weight="700">空心：f(1) 没有定义</text>
        <circle data-w6-left r="6" fill="#2d6173" stroke="#fffaf0" stroke-width="2"/><circle data-w6-right r="6" fill="#c1702d" stroke="#fffaf0" stroke-width="2"/>
        <text data-w6-ltag font-size="12" fill="#2d6173" font-weight="700">左探针</text><text data-w6-rtag font-size="12" fill="#b25e17" font-weight="700">右探针</text></svg></div>
        <div class="slider-grid"><label class="slider-row"><span>离 1 的距离 h（越向右越近）</span><input type="range" data-w6-close min="0" max="7" step="1" value="${state.closeIdx}"><output data-w6-hval></output></label></div>
        <div class="two-sided-readout"><div class="side-box left"><div class="side-label">从左侧靠近 · x = 1 − h</div><div class="side-value" data-w6-lx></div><div class="side-sub">f(x) = x + 1 = <b data-w6-lf></b></div><div class="side-gap">|f(x) − 2| = <b data-w6-lg></b></div></div><div class="center-arrow">→ 趋向同一个数 ←</div><div class="side-box right"><div class="side-label">从右侧靠近 · x = 1 + h</div><div class="side-value" data-w6-rx></div><div class="side-sub">f(x) = x + 1 = <b data-w6-rf></b></div><div class="side-gap">|f(x) − 2| = <b data-w6-rg></b></div></div></div>
        <div class="lab-controls"><button class="btn btn-primary" data-w6-play>▶ 从两侧靠近</button><button class="btn btn-ghost" data-w6-step>⏭ 再靠近一步</button><button class="btn btn-ghost" data-w6-reset>↺ 退远一点</button><span class="lab-tip">f(1) 没定义，并不妨碍“x 靠近 1 时，y 靠近 2”。这就是极限与函数值的区别。</span></div>`;
      function update() {
        const i = clamp(state.closeIdx, 0, 7), h = hs[i];
        const lx = 1 - h, rx = 1 + h, lf = lx + 1, rf = rx + 1;
        const le = fr.querySelector ? null : null;
        const ld = el.querySelector('[data-w6-left]'); ld.setAttribute('cx', fr.px(lx)); ld.setAttribute('cy', fr.py(lf));
        const rd = el.querySelector('[data-w6-right]'); rd.setAttribute('cx', fr.px(rx)); rd.setAttribute('cy', fr.py(rf));
        const lt = el.querySelector('[data-w6-ltag]'); lt.setAttribute('x', fr.px(lx) - 10); lt.setAttribute('y', fr.py(lf) - 10); lt.setAttribute('text-anchor', 'end');
        const rt = el.querySelector('[data-w6-rtag]'); rt.setAttribute('x', fr.px(rx) + 10); rt.setAttribute('y', fr.py(rf) - 10);
        el.querySelector('[data-w6-hval]').textContent = 'h = ' + fnum(h, 2);
        el.querySelector('[data-w6-lx]').textContent = 'x = ' + fnum(lx, 2); el.querySelector('[data-w6-rx]').textContent = 'x = ' + fnum(rx, 2);
        el.querySelector('[data-w6-lf]').textContent = fnum(lf, 3); el.querySelector('[data-w6-rf]').textContent = fnum(rf, 3);
        el.querySelector('[data-w6-lg]').textContent = fnum(Math.abs(lf - 2), 3); el.querySelector('[data-w6-rg]').textContent = fnum(Math.abs(rf - 2), 3);
      }
      function lab() { const b = el.querySelector('[data-w6-play]'); if (b) b.textContent = timer ? '⏸ 暂停靠近' : '▶ 从两侧靠近'; }
      el.querySelector('[data-w6-close]').addEventListener('input', e => { stop(); state.closeIdx = Number(e.target.value); ctx.save(state); update(); lab(); });
      el.querySelector('[data-w6-play]').addEventListener('click', () => {
        if (timer) { stop(); lab(); return; }
        if (state.closeIdx >= 7) { state.closeIdx = 0; el.querySelector('[data-w6-close]').value = 0; update(); }
        timer = window.__fmTimer(() => { state.closeIdx++; el.querySelector('[data-w6-close]').value = state.closeIdx; ctx.save(state); update(); if (state.closeIdx >= 7) { stop(); lab(); } }, 680); lab();
      });
      el.querySelector('[data-w6-step]').addEventListener('click', () => { stop(); state.closeIdx = Math.min(7, state.closeIdx + 1); el.querySelector('[data-w6-close]').value = state.closeIdx; ctx.save(state); update(); lab(); });
      el.querySelector('[data-w6-reset]').addEventListener('click', () => { stop(); state.closeIdx = 0; el.querySelector('[data-w6-close]').value = 0; ctx.save(state); update(); lab(); });
      update(); lab();
    }

    function renderSmooth() {
      const fr = frame({ xmin: -1.6, xmax: 1.6, ymin: -0.3, ymax: 2.8, w: 560, h: 345, xticks: ticks(-1, 1, 1), yticks: yticks(0, 2, 1), xlabel: 'x', ylabel: 'y' });
      const isAbs = state.smoothFn === 'abs';
      const f = isAbs ? (x => Math.abs(x)) : (x => x * x);
      el.innerHTML = tabs() + `<div class="chart-title" data-w6-formula>${isAbs ? 'f(x) = |x|：在原点有一个“尖点”' : 'f(x) = x²：原点处光滑，切线水平'}</div><div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="连续与可导的探针图"><defs><clipPath id="clip-w6s"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g clip-path="url(#clip-w6s)"><path d="${polyPath(fr, f, -1.6, 1.6, isAbs ? 2 : 180)}" fill="none" stroke="#534a3e" stroke-width="3" stroke-linecap="round"/><g data-w6-tangents></g><circle data-w6-point r="6" fill="#9a3f32" stroke="#fffaf0" stroke-width="2.4"/></g></svg></div>
        <div class="slider-grid"><label class="slider-row"><span>探针 x</span><input type="range" data-w6-probe min="-1.5" max="1.5" step="0.05" value="${state.probe}"><output data-w6-probeval>${fnum(state.probe, 2)}</output></label></div>
        <div class="readout-row"><span><b>左导数 / 左变化率</b> <span data-w6-leftslope></span></span><span><b>右导数 / 右变化率</b> <span data-w6-rightslope></span></span><span><b>此时切线</b> <span data-w6-tangentdesc></span></span></div>
        <div class="status-banner" data-w6-status></div>
        <div class="lab-controls"><button class="btn btn-primary" data-w6-morph>${isAbs ? '把尖点磨圆：换成 x²' : '再制造一个尖点：换回 |x|'}</button><button class="btn btn-ghost" data-w6-smooth-play>▶ 扫描探针</button><span class="lab-tip">光滑 ⇒ 连续，但连续不保证可导。看 x = 0 两侧的切线是否“接得上”。</span></div>`;
      function slopes(x) {
        if (isAbs) { if (Math.abs(x) < 1e-9) return { left: -1, right: 1, diff: false }; return { left: x < 0 ? -1 : 1, right: x < 0 ? -1 : 1, diff: true }; }
        return { left: 2 * x, right: 2 * x, diff: true };
      }
      function update() {
        const x = state.probe, y = f(x), sl = slopes(x);
        const pt = el.querySelector('[data-w6-point]'); pt.setAttribute('cx', fr.px(x)); pt.setAttribute('cy', fr.py(y));
        const tg = el.querySelector('[data-w6-tangents]');
        if (!sl.diff) {
          tg.innerHTML = `<line x1="${fr.px(-1.1)}" y1="${fr.py(1.1)}" x2="${fr.px(0)}" y2="${fr.py(0)}" stroke="#c1702d" stroke-width="2.3" stroke-dasharray="6 4"/><line x1="${fr.px(0)}" y1="${fr.py(0)}" x2="${fr.px(1.1)}" y2="${fr.py(1.1)}" stroke="#2d6173" stroke-width="2.3" stroke-dasharray="6 4"/>`;
        } else {
          const m = sl.right, yy = t => y + m * (t - x);
          tg.innerHTML = `<line x1="${fr.px(-1.5)}" y1="${fr.py(yy(-1.5))}" x2="${fr.px(1.5)}" y2="${fr.py(yy(1.5))}" stroke="#2d6173" stroke-width="2.2" stroke-dasharray="7 5"/>`;
        }
        el.querySelector('[data-w6-probeval]').textContent = fnum(x, 2);
        el.querySelector('[data-w6-leftslope]').textContent = fnum(sl.left, 2);
        el.querySelector('[data-w6-rightslope]').textContent = fnum(sl.right, 2);
        el.querySelector('[data-w6-tangentdesc]').textContent = sl.diff ? `唯一，斜率 ${fnum(sl.right, 2)}` : '不存在：两条射线接不上';
        const status = el.querySelector('[data-w6-status]'); status.dataset.kind = sl.diff ? 'good' : 'bad';
        status.innerHTML = sl.diff ? `<b>连续 ✓　可导 ✓</b><span>在 x = ${fnum(x, 2)} 处左右导数相等，切线唯一。</span>` : `<b>连续 ✓　可导 ✗</b><span>在 x = 0 处图象不断开，但左导数为 −1、右导数为 +1。两条不同的切线，所以该点没有导数。</span>`;
      }
      function lab() { const b = el.querySelector('[data-w6-smooth-play]'); if (b) b.textContent = timer ? '⏸ 暂停扫描' : '▶ 扫描探针'; }
      el.querySelector('[data-w6-probe]').addEventListener('input', e => { stop(); state.probe = Number(e.target.value); ctx.save(state); update(); lab(); });
      el.querySelector('[data-w6-morph]').addEventListener('click', () => { stop(); state.smoothFn = isAbs ? 'square' : 'abs'; state.probe = 0; ctx.save(state); render(); });
      el.querySelector('[data-w6-smooth-play]').addEventListener('click', () => {
        if (timer) { stop(); lab(); return; }
        if (state.probe >= 1.49) { state.probe = -1.5; el.querySelector('[data-w6-probe]').value = state.probe; }
        timer = window.__fmTimer(() => { state.probe = rnd(clamp(state.probe + 0.05, -1.5, 1.5), 2); el.querySelector('[data-w6-probe]').value = state.probe; update(); ctx.save(state); if (state.probe >= 1.5) { stop(); lab(); } }, 90); lab();
      });
      update(); lab();
    }

    function renderEps() {
      const a = 1, L = 2, eps = state.eps, delta = state.delta;
      const fr = frame({ xmin: 0.2, xmax: 1.8, ymin: 0, ymax: 4.2, w: 560, h: 345, L: 46, R: 18, T: 18, B: 34, xticks: [{ x: .2, label: '0.2' }, { x: .6, label: '0.6' }, { x: 1, label: '1' }, { x: 1.4, label: '1.4' }, { x: 1.8, label: '1.8' }], yticks: yticks(0, 4, 1), xlabel: 'x', ylabel: 'f(x)' });
      const ok = delta <= eps / 2 + 1e-9;
      el.innerHTML = tabs() + `<div class="chart-title">挑战：f(x) = 2x，证明或推翻 lim<sub>x→1</sub> 2x = 2</div><div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="ε–δ 的带状区域示意"><defs><clipPath id="clip-w6e"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g clip-path="url(#clip-w6e)">
          <rect x="${fr.L}" y="${fr.py(L + eps)}" width="${fr.w - fr.L - fr.R}" height="${fr.py(L - eps) - fr.py(L + eps)}" fill="#9a3f32" fill-opacity=".10"/>
          <line x1="${fr.L}" y1="${fr.py(L + eps)}" x2="${fr.w - fr.R}" y2="${fr.py(L + eps)}" stroke="#9a3f32" stroke-width="1.6" stroke-dasharray="7 5"/><line x1="${fr.L}" y1="${fr.py(L - eps)}" x2="${fr.w - fr.R}" y2="${fr.py(L - eps)}" stroke="#9a3f32" stroke-width="1.6" stroke-dasharray="7 5"/>
          <rect x="${fr.px(a - delta)}" y="${fr.T}" width="${fr.px(a + delta) - fr.px(a - delta)}" height="${fr.h - fr.T - fr.B}" fill="#2d6173" fill-opacity=".13"/>
          <line x1="${fr.px(a - delta)}" y1="${fr.T}" x2="${fr.px(a - delta)}" y2="${fr.h - fr.B}" stroke="#2d6173" stroke-width="1.7" stroke-dasharray="6 5"/><line x1="${fr.px(a + delta)}" y1="${fr.T}" x2="${fr.px(a + delta)}" y2="${fr.h - fr.B}" stroke="#2d6173" stroke-width="1.7" stroke-dasharray="6 5"/>
          <path d="${polyPath(fr, x => 2 * x, 0.2, 1.8, 80)}" fill="none" stroke="#534a3e" stroke-width="3"/>
          <line x1="${fr.px(a)}" y1="${fr.py(0)}" x2="${fr.px(a)}" y2="${fr.py(L)}" stroke="#9a3f32" stroke-width="1.2" stroke-opacity=".7"/><circle cx="${fr.px(a)}" cy="${fr.py(L)}" r="5" fill="#fffaf0" stroke="#9a3f32" stroke-width="3"/>
        </g><text x="${fr.px(0.25)}" y="${fr.py(L + eps) - 6}" font-size="12" fill="#9a3f32">y = 2 + ε</text><text x="${fr.px(0.25)}" y="${fr.py(L - eps) + 16}" font-size="12" fill="#9a3f32">y = 2 − ε</text><text x="${fr.px(a)}" y="${fr.h - fr.B - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#2d6173">a = 1</text>${!ok ? `<circle cx="${fr.px(1 + (eps / 2 + delta) / 2)}" cy="${fr.py(2 + eps / 2 + delta)}" r="6" fill="#c0392b" stroke="#fffaf0" stroke-width="2"/>` : ''}</svg></div>
        <div class="slider-grid two"><label class="slider-row"><span>误差要求 ε（红带半高）</span><input type="range" data-w6-eps min="0.1" max="0.8" step="0.1" value="${eps}"><output data-w6-epsval>${fnum(eps, 1)}</output></label><label class="slider-row"><span>输入范围 δ（蓝带半宽）</span><input type="range" data-w6-delta min="0.01" max="0.5" step="0.01" value="${delta}"><output data-w6-deltaval>${fnum(delta, 2)}</output></label></div>
        <div class="status-banner" data-w6-epsstatus><b>${ok ? '这组 ε、δ 可行 ✓' : '这组 ε、δ 还不够 ✗'}</b><span>${ok ? `只要 0 < |x − 1| < ${fnum(delta, 2)}，就有 |2x − 2| = 2|x − 1| < ${fnum(2 * delta, 2)} ≤ ${fnum(eps, 1)} = ε。蓝带里的曲线全部落在红带里。` : `蓝带太宽。取 x = ${fnum(1 + (eps / 2 + delta) / 2, 3)}，它满足 0 < |x − 1| < ${fnum(delta, 2)}，但 |2x − 2| = ${fnum(eps / 2 + delta, 2)} > ${fnum(eps, 1)} = ε。`}</span></div>
        <div class="readout-row"><span><b>任意给定 ε</b> ${fnum(eps, 1)}</span><span><b>理论上可取的 δ 最大为 ε/2</b> ${fnum(eps / 2, 2)}</span><span><b>你当前选的 δ</b> ${fnum(delta, 2)}</span><span><b>结论</b> ${ok ? '可行：δ ≤ ε/2' : '不可行：δ > ε/2'}</span></div>
        <div class="lab-controls"><button class="btn btn-primary" data-w6-tight>取最紧的 δ = ε/2</button><button class="btn btn-ghost" data-w6-epsreset>↺ 重置挑战</button><span class="lab-tip">定义要求：无论对方给多小的 ε > 0，都要能找到相应的 δ > 0。试完这一组 ε，再换一组更小的。</span></div>`;
      el.querySelector('[data-w6-eps]').addEventListener('input', e => { state.eps = Number(e.target.value); ctx.save(state); render(); });
      el.querySelector('[data-w6-delta]').addEventListener('input', e => { state.delta = Number(e.target.value); ctx.save(state); render(); });
      el.querySelector('[data-w6-tight]').addEventListener('click', () => { state.delta = Math.min(.5, rnd(state.eps / 2, 2)); ctx.save(state); render(); });
      el.querySelector('[data-w6-epsreset]').addEventListener('click', () => { state.eps = .4; state.delta = .1; ctx.save(state); render(); });
    }
    render();
    return { destroy: stop };
  }

  window.__FMLabsPart3 = { mountW6 };
})();
