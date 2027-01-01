/* 实验台 7：函数模型工坊（弹簧功 / 复利增长 / 边际与积累） */
(function () {
  'use strict';
  const P = window.__FMLabsPart1;
  const { esc, rnd, fnum, clamp, frame, polyPath, ticks, yticks } = P;

  function mountW7(el, track, ctx) {
    const state = Object.assign({ tab: 'spring', x: 0.6, k: 2, r: 0.2, t: 2, probe: 1.5, h: 0.1 }, ctx.state);
    let timer = null;
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function tabs() {
      const t = [['spring', '弹簧：力与功'], ['growth', '增长：翻倍还是匀速？']];
      if (track === 'uni') t.push(['marginal', '边际与积累']);
      if (!t.some(a => a[0] === state.tab)) state.tab = 'spring';
      return `<div class="lab-top"><div><div class="lab-kicker">建模工坊</div><h4>给真实情境装上一根函数“骨架”</h4><p class="lab-note">${track === 'h1' ? '拉一拉弹簧、数一数增长：先让图像替你讲故事，再把故事写成关系式。' : '先预测，再让动画验证。换一个变量、改一个参数——看看模型如何回应。'}</p></div><div class="lab-buttons" role="group" aria-label="切换模型"><button class="pill ${state.tab === 'spring' ? 'is-on' : ''}" data-w7-tab="${t[0][0]}" aria-pressed="${state.tab === t[0][0]}">${t[0][1]}</button><button class="pill ${state.tab === 'growth' ? 'is-on' : ''}" data-w7-tab="growth" aria-pressed="${state.tab === 'growth'}">${t[1][1]}</button>${track === 'uni' ? `<button class="pill ${state.tab === 'marginal' ? 'is-on' : ''}" data-w7-tab="marginal" aria-pressed="${state.tab === 'marginal'}">边际与积累</button>` : ''}</div></div>`;
    }
    function bindTabs() { el.querySelectorAll('[data-w7-tab]').forEach(b => b.addEventListener('click', () => { stop(); state.tab = b.dataset.w7Tab; ctx.save(state); render(); })); }
    function render() { stop(); if (state.tab === 'growth') renderGrowth(); else if (state.tab === 'marginal' && track === 'uni') renderMarginal(); else renderSpring(); bindTabs(); }

    function renderSpring() {
      const fr = frame({ xmin: 0, xmax: 1.05, ymin: 0, ymax: 2.3, w: 560, h: 330, xticks: [{ x: 0, label: '0' }, { x: .25, label: '0.25' }, { x: .5, label: '0.5' }, { x: .75, label: '0.75' }, { x: 1, label: '1' }], yticks: [{ y: 0, label: '0' }, { y: .5, label: '0.5' }, { y: 1, label: '1' }, { y: 1.5, label: '1.5' }, { y: 2, label: '2' }], xlabel: '伸长量 x（米）', ylabel: '拉力 F（牛）' });
      const k = state.k, x = state.x;
      el.innerHTML = tabs() + `<div class="chart-title">胡克定律：F = kx，这里取 k = ${fnum(k, 1)} N/m。拉力与伸长量成正比。</div><div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="弹簧拉力与伸长量模型"><defs><clipPath id="clip-w7s"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g clip-path="url(#clip-w7s)"><polygon data-w7-area points="${fr.px(0)},${fr.py(0)} ${fr.px(0)},${fr.py(0)} ${fr.px(0)},${fr.py(0)}" fill="#c1702d" fill-opacity=".20"/><path d="${polyPath(fr, v => k * v, 0, 1.05, 30)}" fill="none" stroke="#534a3e" stroke-width="3"/><line data-w7-dropx x1="${fr.px(x)}" y1="${fr.py(0)}" x2="${fr.px(x)}" y2="${fr.py(k * x)}" stroke="#c1702d" stroke-width="1.8" stroke-dasharray="5 4"/><line data-w7-dropy x1="${fr.px(0)}" y1="${fr.py(k * x)}" x2="${fr.px(x)}" y2="${fr.py(k * x)}" stroke="#c1702d" stroke-width="1.8" stroke-dasharray="5 4"/><circle data-w7-springpoint r="6" fill="#9a3f32" stroke="#fffaf0" stroke-width="2.4"/></g></svg></div>
        <div class="slider-grid two"><label class="slider-row"><span>把弹簧从原长拉长到 x</span><input type="range" data-w7-x min="0" max="1" step="0.01" value="${x}"><output data-w7-xval>${fnum(x, 2)} m</output></label><label class="slider-row"><span>换一个劲度系数 k</span><input type="range" data-w7-k min="0.5" max="2" step="0.1" value="${state.k}"><output data-w7-kval>${fnum(state.k, 1)} N/m</output></label></div>
        <div class="formula-strip"><span>拉力 <b>F = kx = ${fnum(k, 1)} × ${fnum(x, 2)} = ${fnum(k * x, 2)} N</b></span><span>所做的功 <b>W = ½kx² = <span data-w7-work>${fnum(.5 * k * x * x, 3)}</span> J</b></span></div>
        <div class="status-banner" data-kind="good"><b>为什么乘 ½？</b><span>F–x 图象下方的橙黄色三角形，正是拉力随伸长量逐渐增大时积累的功。底是 x、高是 kx，面积 = ½ · x · kx = ½kx²。若只看终点拉力 F 乘总伸长量，会把变力误当恒力。</span></div>
        <div class="lab-controls"><button class="btn btn-primary" data-w7-pull>▶ 慢慢拉长弹簧</button><button class="btn btn-ghost" data-w7-pullreset>↺ 松开弹簧</button><span class="lab-tip">换一个劲度系数 k、改一改伸长量 x：面积与功会怎样变？</span></div>`;
      function update() {
        const xx = state.x, force = k * xx;
        const area = el.querySelector('[data-w7-area]'); area.setAttribute('points', `${fr.px(0)},${fr.py(0)} ${fr.px(xx)},${fr.py(0)} ${fr.px(xx)},${fr.py(force)}`);
        const pt = el.querySelector('[data-w7-springpoint]'); pt.setAttribute('cx', fr.px(xx)); pt.setAttribute('cy', fr.py(force));
        el.querySelector('[data-w7-dropx]').setAttribute('x1', fr.px(xx)); el.querySelector('[data-w7-dropx]').setAttribute('x2', fr.px(xx)); el.querySelector('[data-w7-dropx]').setAttribute('y2', fr.py(force));
        el.querySelector('[data-w7-dropy]').setAttribute('y1', fr.py(force)); el.querySelector('[data-w7-dropy]').setAttribute('y2', fr.py(force)); el.querySelector('[data-w7-dropy]').setAttribute('x2', fr.px(xx));
        el.querySelector('[data-w7-xval]').textContent = fnum(xx, 2) + ' m'; el.querySelector('[data-w7-work]').textContent = fnum(.5 * k * xx * xx, 3);
        const fspan = el.querySelector('.formula-strip span:first-child b'); if (fspan) fspan.textContent = `F = kx = ${fnum(k, 1)} × ${fnum(xx, 2)} = ${fnum(force, 2)} N`;
      }
      function lab() { const b = el.querySelector('[data-w7-pull]'); if (b) b.textContent = timer ? '⏸ 暂停' : '▶ 慢慢拉长弹簧'; }
      el.querySelector('[data-w7-x]').addEventListener('input', e => { stop(); state.x = Number(e.target.value); ctx.save(state); update(); lab(); });
      el.querySelector('[data-w7-k]').addEventListener('input', e => { stop(); state.k = Number(e.target.value); ctx.save(state); render(); });
      el.querySelector('[data-w7-pull]').addEventListener('click', () => {
        if (timer) { stop(); lab(); return; }
        if (state.x >= .99) { state.x = 0; el.querySelector('[data-w7-x]').value = 0; update(); }
        timer = window.__fmTimer(() => { state.x = rnd(clamp(state.x + .02, 0, 1), 2); el.querySelector('[data-w7-x]').value = state.x; ctx.save(state); update(); if (state.x >= 1) { stop(); lab(); } }, 80); lab();
      });
      el.querySelector('[data-w7-pullreset]').addEventListener('click', () => { stop(); state.x = 0; el.querySelector('[data-w7-x]').value = 0; ctx.save(state); update(); lab(); });
      update(); lab();
    }

    function renderGrowth() {
      const fr = frame({ xmin: 0, xmax: 6.3, ymin: 0, ymax: 4.2, w: 560, h: 330, xticks: ticks(0, 6, 1), yticks: yticks(0, 4, 1), xlabel: '经过的时间 t（期）', ylabel: '相对初始的倍数' });
      const r = state.r, t = state.t, base = Math.pow(1 + r, t), linear = 1 + r * t;
      const equalAtThisStep = Math.abs(base - linear) < 1e-9;
      const statusTitle = t === 0 ? '起点相同' : equalAtThisStep ? '这一步恰好相同' : base > linear ? '指数增长已经追上并反超' : '还在追赶';
      el.innerHTML = tabs() + `<div class="chart-title">每期按固定百分比 r = ${(r * 100).toFixed(0)}% 增长：<b>y = (1 + r)<sup>t</sup></b>，虚线“匀速走”是 1 + rt。</div><div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="指数增长与线性增长的对比"><defs><clipPath id="clip-w7g"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g clip-path="url(#clip-w7g)"><path d="${polyPath(fr, v => 1 + r * v, 0, 6, 6)}" fill="none" stroke="#2d6173" stroke-width="2.2" stroke-dasharray="7 5"/><path d="${polyPath(fr, v => Math.pow(1 + r, v), 0, 6, 180)}" fill="none" stroke="#534a3e" stroke-width="3"/><line data-w7-gdrop x1="${fr.px(t)}" y1="${fr.py(0)}" x2="${fr.px(t)}" y2="${fr.py(base)}" stroke="#9a3f32" stroke-width="1.6" stroke-dasharray="4 4"/><circle data-w7-gpoint r="6" fill="#9a3f32" stroke="#fffaf0" stroke-width="2.4"/><circle data-w7-glin r="4.5" fill="#2d6173" stroke="#fffaf0" stroke-width="2"/></g></svg></div>
        <div class="slider-grid two"><label class="slider-row"><span>每期增长率 r</span><input type="range" data-w7-r min="0.05" max="0.25" step="0.01" value="${r}"><output data-w7-rval>${(r * 100).toFixed(0)}%</output></label><label class="slider-row"><span>经过 t 期</span><input type="range" data-w7-t min="0" max="6" step="1" value="${t}"><output data-w7-tval>${t}</output></label></div>
        <div class="formula-strip"><span>指数模型 <b>y = (1 + ${r.toFixed(2)})<sup>${t}</sup> = ${fnum(base, 3)}</b></span><span>“匀速直觉” <b>1 + rt = ${fnum(linear, 3)}</b></span><span>每多一期，乘 ${fnum(1 + r, 2)} 倍</span></div>
        <div class="status-banner" data-kind="${base > linear + 1e-9 ? 'good' : 'info'}"><b>${statusTitle}</b><span>线性增长每期加同样多，指数增长每期乘同样多。短期两条线可能很像，时间越长，${base > linear ? '弯曲的那条越走越快。' : '弯曲的那条会逐渐显出自己的加速度。'} 点“播放”让 t 走过 6 期再比较。</span></div>
        <div class="lab-controls"><button class="btn btn-primary" data-w7-gplay>▶ 让时间走过 6 期</button><button class="btn btn-ghost" data-w7-greset>↺ 回到 t = 0</button><span class="lab-tip">现实中的细胞分裂、复利、传播常这样建模；但真实世界有上限，模型有适用边界。</span></div>`;
      function update() {
        const tt = state.t, rr = state.r, b = Math.pow(1 + rr, tt), l = 1 + rr * tt;
        const pt = el.querySelector('[data-w7-gpoint]'); pt.setAttribute('cx', fr.px(tt)); pt.setAttribute('cy', fr.py(b));
        const lp = el.querySelector('[data-w7-glin]'); lp.setAttribute('cx', fr.px(tt)); lp.setAttribute('cy', fr.py(l));
        el.querySelector('[data-w7-gdrop]').setAttribute('x1', fr.px(tt)); el.querySelector('[data-w7-gdrop]').setAttribute('x2', fr.px(tt)); el.querySelector('[data-w7-gdrop]').setAttribute('y2', fr.py(b));
        el.querySelector('[data-w7-tval]').textContent = String(tt); el.querySelector('[data-w7-rval]').textContent = (rr * 100).toFixed(0) + '%';
        const spans = el.querySelectorAll('.formula-strip span'); spans[0].querySelector('b').innerHTML = `y = (1 + ${rr.toFixed(2)})<sup>${tt}</sup> = ${fnum(b, 3)}`; spans[1].querySelector('b').textContent = `1 + rt = ${fnum(l, 3)}`;
        // 状态横幅也必须在滑块/播放更新 t 时实时重算，不能只停留在首次 render 的结论。
        const same = Math.abs(b - l) < 1e-9;
        const title = tt === 0 ? '起点相同' : same ? '这一步恰好相同' : b > l ? '指数增长已经追上并反超' : '还在追赶';
        const banner = el.querySelector('.status-banner');
        banner.dataset.kind = b > l + 1e-9 ? 'good' : 'info';
        banner.innerHTML = `<b>${title}</b><span>线性增长每期加同样多，指数增长每期乘同样多。${tt === 0 ? '此刻两条模型从同一个起点出发；往下播放，看看谁先加速。' : same ? '在第 1 期两者恰好相同，从下一期开始才拉开差距。' : b > l ? '弯曲的那条越走越快；时间越长，两者的差距越大。' : '弯曲的那条会逐渐显出自己的加速度。'}</span>`;
      }
      function lab() { const b = el.querySelector('[data-w7-gplay]'); if (b) b.textContent = timer ? '⏸ 暂停' : '▶ 让时间走过 6 期'; }
      el.querySelector('[data-w7-r]').addEventListener('input', e => { stop(); state.r = Number(e.target.value); ctx.save(state); render(); });
      el.querySelector('[data-w7-t]').addEventListener('input', e => { stop(); state.t = Number(e.target.value); ctx.save(state); update(); lab(); });
      el.querySelector('[data-w7-gplay]').addEventListener('click', () => {
        if (timer) { stop(); lab(); return; }
        if (state.t >= 6) { state.t = 0; el.querySelector('[data-w7-t]').value = 0; update(); }
        timer = window.__fmTimer(() => { state.t = Math.min(6, state.t + 1); el.querySelector('[data-w7-t]').value = state.t; ctx.save(state); update(); if (state.t >= 6) { stop(); lab(); } }, 650); lab();
      });
      el.querySelector('[data-w7-greset]').addEventListener('click', () => { stop(); state.t = 0; el.querySelector('[data-w7-t]').value = 0; ctx.save(state); update(); lab(); });
      update(); lab();
    }

    function renderMarginal() {
      // x 最大 2.8、h 最大 0.4：把视窗留到 x+h = 3.2，避免探针和增量线段移出裁剪区。
      const fr = frame({ xmin: 0, xmax: 3.3, ymin: 0, ymax: 11.1, w: 560, h: 330, xticks: ticks(0, 3, 1), yticks: yticks(0, 9, 3), xlabel: '边长 x', ylabel: '面积 A = x²' });
      const x = state.probe, h = state.h, y = x * x, yh = Math.pow(x + h, 2), secant = 2 * x + h;
      el.innerHTML = tabs() + `<div class="chart-title">正方形面积 A(x) = x²：导数 A′(x) = 2x 是“再向外扩一点”的瞬时变化率。</div><div class="chart-wrap"><svg class="lab-svg" viewBox="0 0 ${fr.w} ${fr.h}" role="img" aria-label="面积函数与边际增量"><defs><clipPath id="clip-w7m"><rect x="${fr.L}" y="${fr.T}" width="${fr.w - fr.L - fr.R}" height="${fr.h - fr.T - fr.B}"/></clipPath></defs>${fr.s}<g clip-path="url(#clip-w7m)"><path d="${polyPath(fr, v => v * v, 0, 3.25, 90)} L ${fr.px(3.25)},${fr.py(0)} L ${fr.px(0)},${fr.py(0)} Z" fill="#2d6173" fill-opacity=".08"/><path d="${polyPath(fr, v => v * v, 0, 3.25, 90)}" fill="none" stroke="#534a3e" stroke-width="3"/><line x1="${fr.px(x)}" y1="${fr.py(y)}" x2="${fr.px(x + h)}" y2="${fr.py(yh)}" stroke="#c1702d" stroke-width="2.4" stroke-dasharray="6 4"/><line data-w7-mvert x1="${fr.px(x + h)}" y1="${fr.py(y)}" x2="${fr.px(x + h)}" y2="${fr.py(yh)}" stroke="#c1702d" stroke-width="1.6" stroke-dasharray="3 4"/><line x1="${fr.px(x)}" y1="${fr.py(y)}" x2="${fr.px(x + h)}" y2="${fr.py(y)}" stroke="#c1702d" stroke-width="1.6" stroke-dasharray="3 4"/><circle cx="${fr.px(x)}" cy="${fr.py(y)}" r="5.5" fill="#9a3f32" stroke="#fffaf0" stroke-width="2.3"/><circle data-w7-mpoint r="5.5" fill="#c1702d" stroke="#fffaf0" stroke-width="2.3"/></g></svg></div>
        <div class="slider-grid two"><label class="slider-row"><span>当前边长 x</span><input type="range" data-w7-probe min="0.2" max="2.8" step="0.05" value="${x}"><output data-w7-probeval>${fnum(x, 2)}</output></label><label class="slider-row"><span>再向外扩 h（一小步）</span><input type="range" data-w7-h min="0.05" max="0.4" step="0.05" value="${h}"><output data-w7-hval>${fnum(h, 2)}</output></label></div>
        <div class="formula-strip"><span>精确增量 <b>ΔA = (x+h)² − x² = 2xh + h² = <span data-w7-delta>${fnum(2 * x * h + h * h, 4)}</span></b></span><span>割线斜率＝平均变化率 <b>(2x + h) = ${fnum(secant, 3)}</b></span><span>导数＝瞬时变化率 <b>A′(x) = 2x = ${fnum(2 * x, 2)}</b></span></div>
        <div class="status-banner" data-kind="good"><b>当 h 缩到 0 时</b><span>ΔA = 2xh + h²；除以 h 得 (ΔA)/h = 2x + h，再令 h → 0，得到 A′(x) = 2x。导数把“一小步的平均”压缩成“此刻的瞬时”；积分则把无数个这样的局部积累成面积 A(x)。它们是一对互逆的过程。</span></div>
        <div class="lab-controls"><button class="btn btn-ghost" data-w7-mstep>⏭ 更小一步：h − 0.05</button><span class="lab-tip">拖动 x 和 h，观察割线斜率如何逼近切线斜率 2x。</span></div>`;
      function update() {
        const xx = state.probe, hh = state.h, yy = xx * xx, yyh = Math.pow(xx + hh, 2);
        el.querySelector('[data-w7-mpoint]').setAttribute('cx', fr.px(xx + hh)); el.querySelector('[data-w7-mpoint]').setAttribute('cy', fr.py(yyh));
        el.querySelector('[data-w7-mvert]').setAttribute('x1', fr.px(xx + hh)); el.querySelector('[data-w7-mvert]').setAttribute('x2', fr.px(xx + hh)); el.querySelector('[data-w7-mvert]').setAttribute('y1', fr.py(yy)); el.querySelector('[data-w7-mvert]').setAttribute('y2', fr.py(yyh));
        el.querySelector('[data-w7-probeval]').textContent = fnum(xx, 2); el.querySelector('[data-w7-hval]').textContent = fnum(hh, 2);
        // 只取 .formula-strip 的直属 b；里面还有一个 data-w7-delta 的嵌套 span。
        const spans = el.querySelectorAll('.formula-strip > span > b');
        spans[0].innerHTML = `ΔA = (x+h)² − x² = 2xh + h² = <span data-w7-delta>${fnum(2 * xx * hh + hh * hh, 4)}</span>`;
        spans[1].textContent = `(2x + h) = ${fnum(2 * xx + hh, 3)}`;
        spans[2].textContent = `A′(x) = 2x = ${fnum(2 * xx, 2)}`;
      }
      el.querySelector('[data-w7-probe]').addEventListener('input', e => { state.probe = Number(e.target.value); ctx.save(state); render(); });
      el.querySelector('[data-w7-h]').addEventListener('input', e => { state.h = Number(e.target.value); ctx.save(state); render(); });
      el.querySelector('[data-w7-mstep]').addEventListener('click', () => { state.h = Math.max(.05, rnd(state.h - .05, 2)); ctx.save(state); render(); });
      update();
    }
    render();
    return { destroy: stop };
  }

  window.__FMLabsPart4 = { mountW7 };
})();
