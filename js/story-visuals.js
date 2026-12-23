/* 《变化与对应》第二版 · 故事舞台插画。全部为本地绘制的 SVG。 */
(function () {
  'use strict';
  const C = { ink: '#302a24', soft: '#756958', red: '#943f2f', teal: '#28626a', gold: '#ac7a32', green: '#4d6f54', purple: '#5c4a79', paper: '#fbf4e5', line: '#b8a98f', pale: '#eadfca' };
  const T = (x, y, s, cls = 'sv-label', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${s}</text>`;
  const S = (label, body) => `<svg class="story-visual" viewBox="0 0 420 290" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet"><rect x="1" y="1" width="418" height="288" rx="16" class="sv-bg"/>${body}</svg>`;

  function mapper(box, xr, yr) {
    const sx = x => box.x + (x - xr[0]) / (xr[1] - xr[0]) * box.w;
    const sy = y => box.y + box.h - (y - yr[0]) / (yr[1] - yr[0]) * box.h;
    return { sx, sy };
  }
  function polyline(points) { return points.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' '); }
  function plot(fn, xmin, xmax, sx, sy, n = 120) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const x = xmin + (xmax - xmin) * i / n; const y = fn(x); if (Number.isFinite(y)) pts.push([sx(x), sy(y)]); }
    return polyline(pts);
  }
  function arrow(x1, y1, x2, y2, cls = 'sv-arrow', both = false) {
    const m = both ? 'marker-start="url(#sv-a)" marker-end="url(#sv-a)"' : 'marker-end="url(#sv-a)"';
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" ${m}/>`;
  }
  function ticks(m, box, xvals, yvals, fmt = v => v) {
    let s = '';
    xvals.forEach(v => { const x = m.sx(v); s += `<line x1="${x}" y1="${box.y + box.h}" x2="${x}" y2="${box.y + box.h + 4}" class="sv-tick"/>${T(x, box.y + box.h + 17, fmt(v), 'sv-ticklabel')}`; });
    yvals.forEach(v => { const y = m.sy(v); s += `<line x1="${box.x - 4}" y1="${y}" x2="${box.x}" y2="${y}" class="sv-tick"/>${T(box.x - 8, y + 4, fmt(v), 'sv-ticklabel', 'end')}`; });
    return s;
  }

  const V = {
    'w1-tablet'() {
      let rows = '';
      [1, 2, 3, 4, 5].forEach((n, i) => {
        const y = 91 + i * 31;
        rows += T(169, y, n, 'sv-table-cell') + T(260, y, n * n, 'sv-table-cell') + T(349, y, n * n * n, 'sv-table-cell');
        rows += `<line x1="120" y1="${y + 9}" x2="378" y2="${y + 9}" class="sv-clay-line"/>`;
      });
      return S('一块古巴比伦泥板：并排刻着自然数、平方与立方三列，记录平方与立方之间的对应。',
        `<g transform="rotate(-1.2 210 140)">
          <rect x="88" y="17" width="300" height="246" rx="16" fill="#c99e70" stroke="#9a714a" stroke-width="2"/>
          <rect x="99" y="27" width="278" height="226" rx="9" fill="none" stroke="#e1bf94" stroke-width="2" stroke-dasharray="5 5"/>
          <path d="M88 48 L108 17 L126 17 L88 77 Z M388 232 L388 253 L360 263 Z" fill="#b4895f" opacity=".55"/>
          ${T(143, 57, 'n', 'sv-table-head')}${T(246, 57, 'n²', 'sv-table-head')}${T(335, 57, 'n³', 'sv-table-head')}
          <line x1="120" y1="67" x2="378" y2="67" class="sv-clay-line"/>
          ${rows}
          <path d="M113 188 l7 -5 M113 198 l8 3 M353 215 l9 -3 M242 211 l6 7 M205 47 l4 5" stroke="#896240" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".7"/>
          <path d="M296 252 q8 -10 17 -3 t18 0" stroke="#896240" stroke-width="2" fill="none"/>
        </g>
        ${T(210, 273, '一块泥板：看清输入与输出的对应', 'sv-caption')}`);
    },
    'w1-oresme'() {
      const hs = [30, 48, 73, 98, 121, 148];
      let bars = '';
      hs.forEach((h, i) => { const x = 74 + i * 45; bars += `<rect x="${x}" y="${216 - h}" width="25" height="${h}" rx="2" fill="${i % 2 ? '#c28c40' : '#ad6b46'}" opacity=".83"/>`; });
      const top = hs.map((h, i) => [86.5 + i * 45, 216 - h]);
      return S('越往右，变化的强度越大：一组竖条高度随延展位置而变，表现两个量之间的依赖。',
        `${T(44, 42, '强度 ↑', 'sv-note', 'start')}${T(385, 251, '延展 →', 'sv-note', 'end')}
        <line x1="47" y1="216" x2="385" y2="216" class="sv-axis"/>
        ${bars}${polyline(top).replace('M', '<path d="M') + '" fill="none" class="sv-curve-gold"/>'}
        <path d="M56 58 L56 211 M52 63 L56 57 L60 63" stroke="${C.gold}" fill="none" class="sv-thin"/>
        ${T(86.5, 236, '起点', 'sv-ticklabel')}${T(356.5, 236, '终点', 'sv-ticklabel')}
        ${T(210, 43, '一个量怎样随另一个量展开？', 'sv-note')}
        ${T(210, 267, '奥雷斯姆用图形讨论“强度随延展变化”', 'sv-caption')}`);
    },
    'w2-parabola'() {
      const box = { x: 60, y: 27, w: 330, h: 198 };
      const m = mapper(box, [-4, 4], [-1, 7]);
      let g = '';
      for (let i = -4; i <= 4; i++) g += `<line x1="${m.sx(i)}" y1="${box.y}" x2="${m.sx(i)}" y2="${box.y + box.h}" class="sv-grid"/>`;
      for (let j = 0; j <= 7; j++) g += `<line x1="${box.x}" y1="${m.sy(j)}" x2="${m.sx(4)}" y2="${m.sy(j)}" class="sv-grid"/>`;
      return S('坐标平面内一条开口向上的抛物线 y 等于 x 的平方。',
        `${g}<line x1="${box.x}" y1="${box.y + box.h + 22}" x2="400" y2="${box.y + box.h + 22}" class="sv-axis"/>
        <line x1="${m.sx(0)}" y1="${box.y + box.h + 27}" x2="${m.sx(0)}" y2="24" class="sv-axis"/>
        ${ticks(m, box, [-2, 2], [2, 4, 6])}
        <path d="${plot(x => x * x, -2.55, 2.55, m.sx, m.sy)}" class="sv-curve-red"/>
        <circle cx="${m.sx(0)}" cy="${m.sy(0)}" r="5" fill="${C.teal}" stroke="${C.paper}" stroke-width="2"/>
        <circle cx="${m.sx(1)}" cy="${m.sy(1)}" r="5" fill="${C.teal}" stroke="${C.paper}" stroke-width="2"/>
        <line x1="${m.sx(1)}" y1="${m.sy(1)}" x2="${m.sx(1)}" y2="${box.y + box.h + 22}" class="sv-dash-teal"/>
        <line x1="${m.sx(1)}" y1="${m.sy(1)}" x2="${m.sx(0)}" y2="${m.sy(1)}" class="sv-dash-teal"/>
        ${T(264, 40, 'y = x²', 'sv-formula')}${T(m.sx(-2.9), 49, 'y', 'sv-axis-name')}${T(397, 65, 'x', 'sv-axis-name')}
        ${T(343, 194, '发现抛物线之前，先看见比例与对应', 'sv-caption', 'end')}`);
    },
    'w2-abs'() {
      const box = { x: 55, y: 29, w: 338, h: 195 }, m = mapper(box, [-3, 4], [-1, 4]);
      let g = '';
      for (let i = -3; i <= 4; i++) g += `<line x1="${m.sx(i)}" y1="${box.y}" x2="${m.sx(i)}" y2="${box.y + box.h}" class="sv-grid"/>`;
      for (let j = 0; j <= 4; j++) g += `<line x1="${box.x}" y1="${m.sy(j)}" x2="${m.sx(4)}" y2="${m.sy(j)}" class="sv-grid"/>`;
      return S('坐标平面内一条 V 字形的绝对值函数图像 y 等于 x 的绝对值，顶点在原点。',
        `${g}<line x1="44" y1="${m.sy(0)}" x2="397" y2="${m.sy(0)}" class="sv-axis"/>
        <line x1="${m.sx(0)}" y1="${box.y + box.h + 24}" x2="${m.sx(0)}" y2="22" class="sv-axis"/>
        ${ticks(m, box, [-2, 2, 4], [1, 2, 3, 4])}
        <path d="M${m.sx(-2.8)} ${m.sy(2.8)} L${m.sx(0)} ${m.sy(0)} L${m.sx(3.5)} ${m.sy(3.5)}" class="sv-curve-teal"/>
        <circle cx="${m.sx(0)}" cy="${m.sy(0)}" r="5.5" fill="${C.red}"/>
        ${T(296, 50, 'y = |x|', 'sv-formula')}
        ${T(210, 268, '一个式子，折出一条“折线”图象', 'sv-caption')}`);
    },
    'w2-review'() {
      return S('并排两幅小图：左边是抛物线 y 等于 x 的平方，右边是 V 形绝对值函数，形状不同，却都是函数。',
        `<rect x="20" y="31" width="181" height="190" rx="12" class="sv-mini"/>
        <rect x="219" y="31" width="181" height="190" rx="12" class="sv-mini"/>
        <g transform="translate(31 39)"><line x1="0" y1="150" x2="158" y2="150" class="sv-axis"/><line x1="78" y1="165" x2="78" y2="8" class="sv-axis"/>
        <path d="M15 75 Q78 297 141 75" class="sv-curve-red"/>
        ${T(112, 28, 'y = x²', 'sv-formula-sm')}${T(89, 161, 'x', 'sv-ticklabel', 'start')}</g>
        <g transform="translate(230 39)"><line x1="0" y1="150" x2="158" y2="150" class="sv-axis"/><line x1="78" y1="165" x2="78" y2="8" class="sv-axis"/>
        <path d="M16 45 L78 144 L140 45" class="sv-curve-teal"/>
        ${T(112, 28, 'y = |x|', 'sv-formula-sm')}${T(89, 161, 'x', 'sv-ticklabel', 'start')}</g>
        ${T(210, 252, '同一个概念，不止一种形状', 'sv-caption')}`);
    },
    'w2-circle'() {
      const cx = 210, cy = 143, r = 93;
      return S('圆 x 平方加 y 平方等于 9 与一条竖直虚线相交于上下两点，说明同一个 x 对应两个 y，因此整个圆不表示 y 是 x 的函数。',
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.teal}" stroke-width="3.5"/>
        <line x1="68" y1="${cy}" x2="365" y2="${cy}" class="sv-axis"/>
        <line x1="${cx}" y1="28" x2="${cx}" y2="250" class="sv-axis"/>
        <line x1="265" y1="37" x2="265" y2="250" class="sv-dash-red"/>
        <circle cx="265" cy="${cy - Math.sqrt(r * r - 55 * 55)}" r="5.5" fill="${C.red}" stroke="${C.paper}" stroke-width="2"/>
        <circle cx="265" cy="${cy + Math.sqrt(r * r - 55 * 55)}" r="5.5" fill="${C.red}" stroke="${C.paper}" stroke-width="2"/>
        ${T(86, 61, 'x² + y² = 9', 'sv-formula')}
        ${T(277, 43, '一个 x', 'sv-note', 'start')}${T(277, 64, '两个 y', 'sv-note', 'start')}
        ${T(345, 264, '整个圆不是 x 的函数', 'sv-caption', 'end')}`);
    },
    'w3-secant'() {
      const box = { x: 55, y: 25, w: 332, h: 200 }, m = mapper(box, [-1, 3.2], [-1, 6]);
      const P = [m.sx(1), m.sy(1)], Q = [m.sx(2.2), m.sy(4.84)];
      return S('抛物线 y 等于 x 的平方上，P 点的切线与连接 P、Q 两点的割线。当 Q 靠近 P 时，割线斜率趋近于切线斜率 2。',
        `<line x1="45" y1="${m.sy(0)}" x2="398" y2="${m.sy(0)}" class="sv-axis"/>
        <line x1="${m.sx(0)}" y1="228" x2="${m.sx(0)}" y2="23" class="sv-axis"/>
        ${ticks(m, box, [-1, 1, 2, 3], [2, 4, 6])}
        <path d="${plot(x => x * x, -0.3, 2.55, m.sx, m.sy)}" class="sv-curve-ink"/>
        <line x1="${m.sx(0.28)}" y1="${m.sy(2 * 0.28 - 1)}" x2="${m.sx(2.0)}" y2="${m.sy(2 * 2 - 1)}" class="sv-tangent"/>
        <line x1="${m.sx(0.55)}" y1="${m.sy(0.55 * 0.55 + 3.2 * (0.55 - 1))}" x2="${m.sx(3.0)}" y2="${m.sy(3.0 * 3.0 + 3.2 * (3.0 - 1))}" class="sv-secant"/>
        <circle cx="${P[0]}" cy="${P[1]}" r="6" fill="${C.teal}"/><circle cx="${Q[0]}" cy="${Q[1]}" r="6" fill="${C.red}"/>
        ${T(P[0] - 13, P[1] - 12, 'P', 'sv-point')}${T(Q[0] + 13, Q[1] - 10, 'Q', 'sv-point')}
        ${T(78, 52, '切线斜率 2', 'sv-note', 'start')}${T(289, 60, '割线斜率', 'sv-note', 'start')}
        ${T(210, 268, '当 h 越来越小，割线越来越贴近切线', 'sv-caption')}`);
    },
    'w3-area'() {
      const box = { x: 55, y: 32, w: 325, h: 193 }, m = mapper(box, [-2.6, 2.6], [0, 4.2]);
      const fn = x => 3.65 - 0.43 * x * x;
      let path = `M${m.sx(-1.85)} ${m.sy(0)} `;
      for (let i = 0; i <= 60; i++) { const x = -1.85 + i * 0.0617; path += `L${m.sx(x).toFixed(1)} ${m.sy(fn(x)).toFixed(1)} `; }
      path += `L${m.sx(1.85)} ${m.sy(0)} Z`;
      let bars = '';
      for (let x = -1.85; x < 1.8; x += 0.37) bars += `<line x1="${m.sx(x)}" y1="${m.sy(0)}" x2="${m.sx(x)}" y2="${m.sy(fn(x + 0.185))}" class="sv-bar-line"/>`;
      return S('一条曲线下方被竖线切分成许多细条，阴影部分表示曲线下的面积，暗示用面积和的极限来定义定积分。',
        `<defs><pattern id="sv-area-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="${C.gold}" stroke-width="2" opacity=".45"/></pattern></defs>
        <line x1="43" y1="${m.sy(0)}" x2="394" y2="${m.sy(0)}" class="sv-axis"/><line x1="${m.sx(0)}" y1="232" x2="${m.sx(0)}" y2="24" class="sv-axis"/>
        <path d="${path}" fill="url(#sv-area-hatch)"/>
        <path d="${plot(fn, -2.5, 2.5, m.sx, m.sy)}" class="sv-curve-teal"/>
        ${bars}
        <line x1="${m.sx(-1.85)}" y1="${m.sy(0)}" x2="${m.sx(-1.85)}" y2="${m.sy(fn(-1.85))}" class="sv-dash-teal"/>
        <line x1="${m.sx(1.85)}" y1="${m.sy(0)}" x2="${m.sx(1.85)}" y2="${m.sy(fn(1.85))}" class="sv-dash-teal"/>
        ${T(82, 53, '面积 A = ∫ f(x) dx', 'sv-formula-sm', 'start')}
        ${T(294, 75, '细条 → 面积', 'sv-note', 'start')}
        ${T(210, 266, '把“无数小条”的积累写成极限', 'sv-caption')}`);
    },
    'w4-string'() {
      return S('琴弦两端固定，中间被拨起成一个三角形振型：每个位置 x 只对应唯一的高度 y，因此是一次拨动的函数。',
        `<rect x="60" y="80" width="8" height="125" rx="2" fill="${C.ink}"/><rect x="352" y="80" width="8" height="125" rx="2" fill="${C.ink}"/>
        <path d="M64 153 L210 69 L356 153" fill="none" stroke="${C.pale}" stroke-width="12" stroke-linecap="round"/>
        <path d="M64 153 L210 69 L356 153" fill="none" stroke="${C.red}" stroke-width="3.3" stroke-linejoin="round"/>
        <path d="M64 153 Q210 193 356 153" fill="none" stroke="${C.teal}" stroke-width="2" stroke-dasharray="4 5" opacity=".65"/>
        <circle cx="210" cy="69" r="6" fill="${C.gold}"/>
        ${T(210, 47, '拨弦的形状', 'sv-note')}
        ${T(44, 160, '固定端', 'sv-ticklabel')}${T(376, 160, '固定端', 'sv-ticklabel')}
        ${arrow(88, 185, 184, 185, 'sv-arrow-soft', true)}
        ${T(210, 235, '位置 x → 位移 y', 'sv-formula-sm')}
        ${T(210, 263, '位置不同，高度不同；同一位置只有唯一高度', 'sv-caption')}`);
    },
    'w4-wave'() {
      const box = { x: 52, y: 43, w: 330, h: 173 }, m = mapper(box, [0, 2 * Math.PI], [-2.8, 2.8]);
      let g = '';
      for (let i = 0; i <= 6; i++) { const x = m.sx(i * Math.PI / 3); g += `<line x1="${x}" y1="${box.y}" x2="${x}" y2="${m.sy(0)}" class="sv-grid"/>`; }
      return S('正弦波与三次谐波的叠加曲线：用若干振动模式描述更复杂的周期振动。',
        `${g}<line x1="40" y1="${m.sy(0)}" x2="396" y2="${m.sy(0)}" class="sv-axis"/>
        <path d="${plot(x => Math.sin(x), 0, 2 * Math.PI, m.sx, m.sy)}" class="sv-curve-teal"/>
        <path d="${plot(x => 0.62 * Math.sin(x) + 0.38 * Math.sin(3 * x), 0, 2 * Math.PI, m.sx, m.sy)}" class="sv-curve-red"/>
        ${T(62, 57, 'y = sin x', 'sv-note', 'start')}${T(305, 57, '叠加后的波', 'sv-note', 'end')}
        ${T(210, 244, '0', 'sv-ticklabel')}${T(365, 244, '2π', 'sv-ticklabel')}${T(210, 267, '把复杂的“形状”拆成振动模式来分析', 'sv-caption')}`);
    },
    'w4-domain'() {
      return S('两条数轴比较定义域：根号 x 减 1 要求 x 大于等于 1，而 1 除以 x 减 1 要求 x 不等于 1。',
        `${T(210, 39, '同一个“x−1”，不同的定义域', 'sv-note')}
        ${T(92, 77, '√(x−1)', 'sv-formula-sm', 'start')}
        <line x1="65" y1="111" x2="360" y2="111" class="sv-axis"/>
        <line x1="250" y1="111" x2="360" y2="111" stroke="${C.teal}" stroke-width="5" opacity=".65"/>
        <circle cx="250" cy="111" r="6" fill="${C.teal}"/>
        ${T(250, 135, '1', 'sv-ticklabel')}${T(210, 159, '定义域：x ≥ 1', 'sv-note')}
        <line x1="65" y1="190" x2="360" y2="190" class="sv-axis"/>
        <line x1="65" y1="190" x2="243" y2="190" stroke="${C.gold}" stroke-width="5" opacity=".65"/>
        <line x1="257" y1="190" x2="360" y2="190" stroke="${C.gold}" stroke-width="5" opacity=".65"/>
        <circle cx="250" cy="190" r="6.5" fill="${C.paper}" stroke="${C.red}" stroke-width="3"/>
        ${T(250, 216, '1', 'sv-ticklabel')}${T(210, 246, '定义域：x ≠ 1', 'sv-note')}
        ${T(210, 268, '先把允许的输入说清，再谈对应', 'sv-caption')}`);
    },
    'w5-heat'() {
      return S('一根温度分布不均匀的细杆，从左端暖红渐变到右端冷青；上方叠着一条先高后低的分段温度曲线，说明分段规则也可以是一个函数。',
        `<defs><linearGradient id="sv-heat-grad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9e3a2b"/><stop offset=".38" stop-color="#d49a4c"/><stop offset=".72" stop-color="#86a6a0"/><stop offset="1" stop-color="#28626a"/></linearGradient></defs>
        <rect x="52" y="174" width="316" height="43" rx="8" fill="url(#sv-heat-grad)"/>
        <g opacity=".45" stroke="${C.paper}" stroke-width="1">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<line x1="${81 + i * 39}" y1="177" x2="${81 + i * 39}" y2="214"/>`).join('')}</g>
        <line x1="46" y1="234" x2="378" y2="234" class="sv-axis"/>
        ${T(64, 236, '0', 'sv-ticklabel')}${T(367, 236, 'L', 'sv-ticklabel')}
        <path d="M55 100 C90 67 115 62 150 83 C190 106 200 110 224 91 C250 72 264 55 300 62 C332 69 348 91 371 105" fill="none" class="sv-curve-red"/>
        <line x1="181" y1="97" x2="181" y2="170" class="sv-dash-teal"/>
        ${T(62, 54, '温度 T(x)', 'sv-formula-sm', 'start')}
        ${T(182, 50, '分段给出，也处处有唯一温度', 'sv-note')}
        ${T(210, 263, '一根杆上的温度分布：每一点 x 恰有一个温度', 'sv-caption')}`);
    },
    'w5-arrows'() {
      const L = [-2, -1, 0, 1, 2].map((v, i) => ({ v, x: 110, y: 58 + i * 38 }));
      const R = [{ v: 4, x: 302, y: 77 }, { v: 1, x: 302, y: 148 }, { v: 0, x: 302, y: 216 }];
      let arrows = '', nodes = '';
      L.forEach(a => { const b = R.find(r => r.v === a.v * a.v); arrows += arrow(a.x + 19, a.y, b.x - 20, b.y, 'sv-map-arrow'); });
      L.forEach(a => { nodes += `<circle cx="${a.x}" cy="${a.y}" r="17" fill="${C.teal}"/>${T(a.x, a.y + 5, a.v, 'sv-set-num')}`; });
      R.forEach(b => { nodes += `<circle cx="${b.x}" cy="${b.y}" r="18" fill="${b.v === 0 ? C.gold : C.red}"/>${T(b.x, b.y + 5, b.v, 'sv-set-num')}`; });
      return S('平方对应的箭头图：左边输入负二、负一、零、一、二，分别指向右边输出四、一、零、一、四；每个输入只发出一支箭，但两支箭可以落在同一输出。',
        `<defs><marker id="sv-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.gold}"/></marker></defs>
        ${T(110, 38, '输入 x', 'sv-note')}${T(302, 38, '输出 y = x²', 'sv-note')}
        ${arrows}${nodes}
        ${T(210, 260, '多对一可以；一个输入不能去两个地方', 'sv-caption')}`);
    },
    'w5-piecewise'() {
      const box = { x: 60, y: 31, w: 324, h: 189 }, m = mapper(box, [-2.4, 2.4], [-1, 3.4]);
      return S('分段函数图象：x 小于零时取 x 平方，x 大于等于零时取 x 加 1。两段各自有明确的对应。',
        `<line x1="48" y1="${m.sy(0)}" x2="392" y2="${m.sy(0)}" class="sv-axis"/>
        ${ticks(m, box, [-2, 2], [1, 2, 3])}
        <path d="${plot(x => x * x, -2.25, 0, m.sx, m.sy)}" class="sv-curve-red"/>
        <path d="${plot(x => x + 1, 0, 2.2, m.sx, m.sy)}" class="sv-curve-teal"/>
        <circle cx="${m.sx(0)}" cy="${m.sy(0)}" r="5.5" fill="${C.paper}" stroke="${C.red}" stroke-width="3"/>
        <circle cx="${m.sx(0)}" cy="${m.sy(1)}" r="5.5" fill="${C.teal}"/>
        ${T(82, 53, 'f(x) = x²，x < 0', 'sv-note', 'start')}
        ${T(335, 40, 'f(x) = x + 1，x ≥ 0', 'sv-note', 'end')}
        ${T(210, 260, '分段规则不影响它成为一个函数', 'sv-caption')}`);
    },
    'w5-dirichlet'() {
      let dots = '';
      for (let i = 0; i < 15; i++) {
        const x = 62 + i * 21.5, rational = i % 3 !== 1;
        dots += `<circle cx="${x.toFixed(1)}" cy="${rational ? 104 : 189}" r="4.3" fill="${rational ? C.red : C.teal}"/>`;
      }
      return S('狄利克雷函数的示意图：在数轴上交替取到一或零的点。有理数对应一，无理数对应零，每一个输入都有唯一输出，但图象处处不连续。',
        `<line x1="42" y1="225" x2="385" y2="225" class="sv-axis"/>
        <line x1="61" y1="104" x2="371" y2="104" class="sv-grid"/>
        <line x1="61" y1="189" x2="371" y2="189" class="sv-grid"/>
        <line x1="46" y1="104" x2="393" y2="104" class="sv-axis-light"/><line x1="46" y1="189" x2="393" y2="189" class="sv-axis-light"/>
        ${dots}
        <circle cx="62" cy="225" r="0"/><circle cx="62" cy="104" r="5.5" fill="none" stroke="${C.red}" stroke-width="2"/>
        ${T(43, 109, '1', 'sv-ticklabel', 'end')}${T(43, 194, '0', 'sv-ticklabel', 'end')}
        ${T(51, 47, '有理 x → 1', 'sv-note', 'start')}${T(388, 47, '无理 x → 0', 'sv-note', 'end')}
        ${T(208, 252, '每一个 x 都有唯一 y，却处处不连续', 'sv-caption')}
        ${T(209, 271, 'D(x) 的示意：点按有理、无理交错排列', 'sv-tiny')}`);
    },
    'w6-hole'() {
      const box = { x: 51, y: 27, w: 333, h: 196 }, m = mapper(box, [-0.5, 2.8], [0.3, 4.1]);
      return S('函数 f(x) 等于 x 加 1 的直线，在 x 等于 1、y 等于 2 的地方有一个空心点。点消失不影响两侧趋近于 2。',
        `<line x1="44" y1="${m.sy(0)}" x2="392" y2="${m.sy(0)}" class="sv-axis"/>
        <line x1="${m.sx(0)}" y1="226" x2="${m.sx(0)}" y2="27" class="sv-axis"/>
        ${ticks(m, box, [0, 1, 2], [1, 2, 3, 4])}
        <path d="M${m.sx(-0.25)} ${m.sy(.75)} L${m.sx(1)} ${m.sy(2)} M${m.sx(1)} ${m.sy(2)} L${m.sx(2.45)} ${m.sy(3.45)}" class="sv-curve-ink"/>
        <circle cx="${m.sx(1)}" cy="${m.sy(2)}" r="7" fill="${C.paper}" stroke="${C.red}" stroke-width="3.5"/>
        ${T(m.sx(1) + 23, m.sy(2) - 18, '空心：这里没有定义', 'sv-note', 'start')}
        ${T(350, 47, 'f(x) = (x²−1)/(x−1)', 'sv-formula-sm', 'end')}
        ${T(210, 264, '左右两侧都趋向 2；极限与“到达”无关', 'sv-caption')}`);
    },
    'w6-epsilon'() {
      return S('epsilon-delta 定义示意：以 L 为中心的水平误差带，和以 a 为中心的竖直邻域。只要 x 离 a 足够近且不等于 a，函数值就落在 L 加减 epsilon 之间。',
        `<defs><linearGradient id="sv-band" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.teal}" stop-opacity=".05"/><stop offset="1" stop-color="${C.teal}" stop-opacity=".2"/></linearGradient></defs>
        <rect x="48" y="84" width="330" height="120" fill="url(#sv-band)"/>
        <line x1="48" y1="84" x2="378" y2="84" stroke="${C.teal}" stroke-width="1.5" stroke-dasharray="5 5"/>
        <line x1="48" y1="204" x2="378" y2="204" stroke="${C.teal}" stroke-width="1.5" stroke-dasharray="5 5"/>
        <line x1="70" y1="253" x2="369" y2="253" class="sv-axis"/>
        <line x1="211" y1="70" x2="211" y2="255" stroke="${C.gold}" stroke-width="1.6" stroke-dasharray="5 5"/>
        <line x1="125" y1="253" x2="125" y2="44" stroke="${C.gold}" stroke-width="1.6" stroke-dasharray="5 5"/>
        <line x1="292" y1="253" x2="292" y2="44" stroke="${C.gold}" stroke-width="1.6" stroke-dasharray="5 5"/>
        <path d="M55 250 Q125 247 211 143 T369 54" fill="none" class="sv-curve-ink"/>
        <circle cx="211" cy="143" r="5" fill="${C.red}"/>
        ${T(391, 147, 'L', 'sv-formula-sm', 'end')}${T(391, 89, 'L+ε', 'sv-ticklabel', 'end')}${T(391, 209, 'L−ε', 'sv-ticklabel', 'end')}
        ${T(211, 273, 'a', 'sv-ticklabel')}${T(125, 273, 'a−δ', 'sv-ticklabel')}${T(292, 273, 'a+δ', 'sv-ticklabel')}
        ${T(207, 45, '∀ε＞0，∃δ＞0', 'sv-formula')}
        ${T(343, 155, 'ε 管 y 的误差', 'sv-tiny', 'middle')}
        ${T(61, 49, 'δ 管 x 的范围', 'sv-tiny', 'start')}`);
    },
    'w6-corner'() {
      const box = { x: 52, y: 28, w: 329, h: 197 }, m = mapper(box, [-3.6, 3.6], [-0.5, 4.2]);
      return S('绝对值函数的 V 形尖角。顶点左边切线斜率是负一，右边斜率是正一，左右不一致，因此在零点不可导。',
        `<line x1="45" y1="${m.sy(0)}" x2="395" y2="${m.sy(0)}" class="sv-axis"/><line x1="${m.sx(0)}" y1="225" x2="${m.sx(0)}" y2="29" class="sv-axis"/>
        ${ticks(m, box, [-2, 2], [1, 2, 3, 4])}
        <path d="M${m.sx(-3.1)} ${m.sy(3.1)} L${m.sx(0)} ${m.sy(0)} L${m.sx(3.1)} ${m.sy(3.1)}" class="sv-curve-ink"/>
        <line x1="${m.sx(-2.7)}" y1="${m.sy(2.7)}" x2="${m.sx(-0.5)}" y2="${m.sy(0.5)}" class="sv-tangent"/>
        <line x1="${m.sx(0.5)}" y1="${m.sy(0.5)}" x2="${m.sx(2.7)}" y2="${m.sy(2.7)}" class="sv-secant"/>
        <circle cx="${m.sx(0)}" cy="${m.sy(0)}" r="5.5" fill="${C.red}"/>
        ${T(82, 53, '左侧斜率 −1', 'sv-note', 'start')}${T(341, 53, '右侧斜率 +1', 'sv-note', 'end')}
        ${T(210, 263, '连续：没有断口；不可导：切线不唯一', 'sv-caption')}`);
    },
    'w6-area'() {
      const box = { x: 51, y: 31, w: 330, h: 190 }, m = mapper(box, [0, 4], [0, 5]);
      const fn = x => 0.62 * (x - 1.35) * (x - 1.35) + 1.15;
      const n = 8, dx = 4 / n; let rects = '';
      for (let i = 0; i < n; i++) {
        const x0 = i * dx, x1 = x0 + dx, h = fn((x0 + x1) / 2);
        rects += `<rect x="${m.sx(x0)}" y="${m.sy(h)}" width="${m.sx(x1) - m.sx(x0)}" height="${m.sy(0) - m.sy(h)}" class="sv-riemann"/>`;
      }
      return S('曲线下方的面积被切成一组越来越窄的竖直矩形。当每个小条的宽趋于零，黎曼和的极限就是定积分。',
        `${rects}<path d="${plot(fn, 0, 4, m.sx, m.sy)}" class="sv-curve-teal"/>
        <line x1="45" y1="${m.sy(0)}" x2="392" y2="${m.sy(0)}" class="sv-axis"/><line x1="${m.sx(0)}" y1="229" x2="${m.sx(0)}" y2="29" class="sv-axis"/>
        ${T(45, 244, 'a', 'sv-ticklabel')}${T(382, 244, 'b', 'sv-ticklabel')}${T(210, 248, 'x', 'sv-ticklabel')}
        ${T(110, 52, '面积和的极限 ∫ₐᵇ f(x) dx', 'sv-formula-sm', 'start')}
        ${T(210, 267, '切成小条：宽 → 0，和 → 定积分', 'sv-caption')}`);
    },
    'w7-garden'() {
      return S('靠墙围矩形苗圃的示意图：墙在左侧，两条与墙垂直的边各长 x 米，平行于墙的右侧边长为 12 减 2x 米。',
        `<rect x="72" y="39" width="20" height="191" fill="#b99c7d"/><g stroke="#8c7258" stroke-width="1">${[0, 1, 2, 3, 4, 5, 6].map(i => `<line x1="72" y1="${56 + i * 27}" x2="92" y2="${56 + i * 27}"/>`).join('')}</g>
        <rect x="92" y="71" width="215" height="139" fill="#dce3cb" stroke="${C.teal}" stroke-width="3"/>
        <path d="M92 71 H307 V210 H92 Z" fill="none" stroke="${C.red}" stroke-width="5" stroke-dasharray="10 6" opacity=".75"/>
        <g fill="#587b5d" opacity=".85"><circle cx="133" cy="139" r="14"/><circle cx="154" cy="147" r="11"/><circle cx="194" cy="123" r="13"/><circle cx="213" cy="134" r="9"/><circle cx="263" cy="126" r="14"/><circle cx="243" cy="143" r="9"/><circle cx="168" cy="180" r="9"/><circle cx="248" cy="180" r="10"/></g>
        <line x1="63" y1="71" x2="63" y2="210" stroke="${C.teal}" stroke-width="1.7"/><path d="M59 76 L63 69 L67 76 M59 205 L63 212 L67 205" fill="none" stroke="${C.teal}" stroke-width="1.7"/>
        ${T(46, 146, 'x', 'sv-formula')}${T(199, 50, 'x', 'sv-formula')}${T(325, 146, '12 − 2x', 'sv-formula-sm', 'start')}
        ${T(86, 254, '墙', 'sv-note', 'start')}${T(331, 190, '栅栏', 'sv-note', 'start')}
        ${T(209, 265, 'A(x) = x(12 − 2x)，0 < x < 6', 'sv-caption')}`);
    },
    'w7-tea'() {
      const box = { x: 62, y: 30, w: 313, h: 192 }, m = mapper(box, [0, 30], [20, 90]);
      let g = '';
      [0, 10, 20, 30].forEach(t => g += `<line x1="${m.sx(t)}" y1="30" x2="${m.sx(t)}" y2="${m.sy(20)}" class="sv-grid"/>`);
      [30, 50, 70, 90].forEach(v => g += `<line x1="62" y1="${m.sy(v)}" x2="${m.sx(30)}" y2="${m.sy(v)}" class="sv-grid"/>`);
      const f = t => 25 + 60 * Math.exp(-0.08 * t);
      const x10 = m.sx(10), y10 = m.sy(f(10));
      return S('指数冷却模型曲线：初始温度约 85 摄氏度，十分钟后约 52 摄氏度，最终趋近于 25 摄氏度的室温。曲线越来越平。',
        `${g}<line x1="48" y1="${m.sy(20)}" x2="389" y2="${m.sy(20)}" class="sv-axis"/><line x1="62" y1="227" x2="62" y2="25" class="sv-axis"/>
        <line x1="62" y1="${m.sy(25)}" x2="${m.sx(30)}" y2="${m.sy(25)}" class="sv-dash-teal"/>
        <path d="${plot(f, 0, 30, m.sx, m.sy)}" class="sv-curve-red"/>
        <line x1="${m.sx(7)}" y1="${m.sy(f(7))}" x2="${m.sx(13)}" y2="${m.sy(f(13))}" class="sv-dash-teal"/>
        <line x1="${x10}" y1="${y10}" x2="${x10}" y2="${m.sy(25)}" class="sv-dash-gold"/>
        <circle cx="${x10}" cy="${y10}" r="5.5" fill="${C.teal}" stroke="${C.paper}" stroke-width="2"/>
        ${T(34, 90, 'T/°C', 'sv-note', 'start')}${T(40, 215, '25', 'sv-ticklabel')}${T(28, 45, '85', 'sv-ticklabel')}
        ${T(m.sx(0), 242, '0', 'sv-ticklabel')}${T(x10, 242, '10', 'sv-ticklabel')}${T(m.sx(30), 242, 't/分', 'sv-note')}
        ${T(333, 55, 'T(t)=25+60e⁻⁰·⁰⁸ᵗ', 'sv-tiny', 'end')}
        ${T(64, 263, '冷却越来越慢：指数模型的曲线逐渐贴近室温 25°C', 'sv-caption', 'start')}`);
    },
    'w7-drug'() {
      const box = { x: 62, y: 33, w: 312, h: 187 }, m = mapper(box, [0, 12], [0, 30]);
      const f = t => 80 * (Math.exp(-0.2 * t) - Math.exp(-0.5 * t));
      const peak = Math.log(2.5) / 0.3, pkx = m.sx(peak), pky = m.sy(f(peak));
      let area = `M${m.sx(0)} ${m.sy(0)} `;
      for (let i = 0; i <= 80; i++) { const t = i * 12 / 80; area += `L${m.sx(t).toFixed(1)} ${m.sy(f(t)).toFixed(1)} `; }
      area += `L${m.sx(12)} ${m.sy(0)} Z`;
      let g = '';
      [0, 3, 6, 9, 12].forEach(t => g += `<line x1="${m.sx(t)}" y1="33" x2="${m.sx(t)}" y2="${m.sy(0)}" class="sv-grid"/>`);
      [10, 20, 30].forEach(v => g += `<line x1="62" y1="${m.sy(v)}" x2="${m.sx(12)}" y2="${m.sy(v)}" class="sv-grid"/>`);
      return S('药物浓度随时间先升后降的单峰曲线。峰值大约在三小时，曲线下的阴影面积表示总暴露量 AUC。',
        `<defs><pattern id="sv-auc" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="${C.gold}" stroke-width="2" opacity=".38"/></pattern></defs>
        ${g}<path d="${area}" fill="url(#sv-auc)"/>
        <path d="${plot(f, 0, 12, m.sx, m.sy)}" class="sv-curve-teal"/>
        <line x1="${pkx}" y1="${pky}" x2="${pkx}" y2="${m.sy(0)}" class="sv-dash-red"/>
        <circle cx="${pkx}" cy="${pky}" r="5.5" fill="${C.red}" stroke="${C.paper}" stroke-width="2"/>
        <line x1="51" y1="${m.sy(0)}" x2="390" y2="${m.sy(0)}" class="sv-axis"/><line x1="62" y1="226" x2="62" y2="27" class="sv-axis"/>
        ${T(43, 61, 'C / (mg/L)', 'sv-note', 'start')}${T(pkx + 12, pky - 11, '峰值 t≈3.05 h', 'sv-note', 'start')}
        ${T(m.sx(12), 244, 't / 时', 'sv-note', 'end')}
        ${T(199, 264, '曲线下面积 AUC = ∫₀∞ C(t) dt', 'sv-caption')}`);
    }
  };

  window.FMStoryVisuals = {
    render(key) {
      if (!V[key]) return S('函数思想史稿插图', T(210, 146, '函数思想史稿', 'sv-formula'));
      return V[key]();
    },
    keys() { return Object.keys(V); }
  };
})();
