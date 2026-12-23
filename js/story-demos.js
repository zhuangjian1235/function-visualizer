/* 《变化与对应》第三版 · 对白内随讲动画
   每段动画都是一条确定性的时间线：play(ms) 可直接得到同一帧；暂停、拖滑块、减少动效走同一套 draw。 */
(function () {
  'use strict';
  const C = { ink: '#302a24', soft: '#756958', red: '#943f2f', teal: '#28626a', gold: '#ac7a32', green: '#4d6f54', purple: '#5c4a79', paper: '#fbf4e5', line: '#b8a98f', pale: '#eadfca' };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const fmt = (n, d = 1) => {
    let s = Number(n).toFixed(d);
    if (/^-0(?:\.0+)?$/.test(s)) s = s.slice(1);
    return s;
  };
  const nice = (n, d = 2) => Math.abs(n - Math.round(n)) < 0.005 ? String(Math.round(n)) : fmt(n, d);
  const sm = n => String(n).replace('-', '−');
  // 与 CSS 共用同一组“强缓动”性格：屏幕内的移动先建立方向，再在终点柔和收住。
  // 关键帧时间线仍是纯函数，因此同一毫秒取帧不依赖浏览器时钟。
  function cubicBezierEase(x1, y1, x2, y2) {
    return x => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0, hi = 1, t = x;
      for (let i = 0; i < 20; i++) {
        t = (lo + hi) / 2;
        const u = 1 - t;
        const bx = 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t;
        if (bx < x) lo = t; else hi = t;
      }
      const u = 1 - t;
      return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
    };
  }
  const easeInOut = cubicBezierEase(0.77, 0, 0.175, 1);
  const easeOut = cubicBezierEase(0.23, 1, 0.32, 1);
  const easeName = e => e === 'linear' ? k => k : e === 'out' ? easeOut : easeInOut;

  // 关键帧：[毫秒, 数值, 到达本帧使用的缓动（可省略）]。首帧之前的缓动不生效；末帧之后保持。
  function keyValue(frames, t) {
    if (!(t > frames[0][0])) return frames[0][1];
    for (let i = 1; i < frames.length; i++) {
      const prev = frames[i - 1], cur = frames[i];
      if (t <= cur[0]) {
        const span = cur[0] - prev[0];
        if (span <= 0) return cur[1];
        const k = clamp((t - prev[0]) / span, 0, 1);
        return prev[1] + (cur[1] - prev[1]) * easeName(cur[2])(k);
      }
    }
    return frames[frames.length - 1][1];
  }
  function valueAt(def, t) {
    if (typeof def.valueAt === 'function') return def.valueAt(t);
    return keyValue(def.frames, t);
  }

  function S(label, body) {
    return `<svg class="story-demo-svg" viewBox="0 0 520 260" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet"><rect x="1" y="1" width="518" height="258" rx="16" class="sv-bg"/>${body}</svg>`;
  }
  function T(x, y, s, cls = 'sv-label', anchor = 'middle') {
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${s}</text>`;
  }
  function map(box, xr, yr) {
    const sx = x => box.x + (x - xr[0]) / (xr[1] - xr[0]) * box.w;
    const sy = y => box.y + box.h - (y - yr[0]) / (yr[1] - yr[0]) * box.h;
    return { sx, sy };
  }
  function fnPath(f, xmin, xmax, m, n = 140) {
    let s = '';
    for (let i = 0; i <= n; i++) {
      const x = xmin + (xmax - xmin) * i / n, y = f(x);
      if (!Number.isFinite(y)) continue;
      s += `${s ? 'L' : 'M'}${m.sx(x).toFixed(1)} ${m.sy(y).toFixed(1)} `;
    }
    return s.trim();
  }
  function axesBody(box, xr, yr, xticks, yticks, labels = {}) {
    const m = map(box, xr, yr); let s = '';
    for (let i = 0; i < xticks.length; i++) { const x = m.sx(xticks[i]); s += `<line x1="${x}" y1="${box.y}" x2="${x}" y2="${box.y + box.h}" class="sv-grid"/>`; }
    for (let i = 0; i < yticks.length; i++) { const y = m.sy(yticks[i]); s += `<line x1="${box.x}" y1="${y}" x2="${box.x + box.w}" y2="${y}" class="sv-grid"/>`; }
    s += `<line x1="${box.x - 9}" y1="${m.sy(Math.max(0, yr[0]))}" x2="${box.x + box.w}" y2="${m.sy(Math.max(0, yr[0]))}" class="sv-axis"/>`;
    s += `<line x1="${m.sx(Math.max(0, xr[0]))}" y1="${box.y}" x2="${m.sx(Math.max(0, xr[0]))}" y2="${box.y + box.h + 12}" class="sv-axis"/>`;
    xticks.forEach(v => { s += T(m.sx(v), box.y + box.h + 23, labels.fx ? labels.fx(v) : v, 'sv-ticklabel'); });
    yticks.forEach(v => { s += T(box.x - 12, m.sy(v) + 4, labels.fy ? labels.fy(v) : v, 'sv-ticklabel', 'end'); });
    s += T(box.x + box.w, box.y + box.h + 45, labels.x || 'x', 'sv-note', 'end');
    s += T(box.x - 4, box.y - 5, labels.y || 'y', 'sv-note', 'start');
    return s;
  }
  const marker = (id, color) => `<marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${color}"/></marker>`;
  function arrow(x1, y1, x2, y2, m = 'dm-arrow', cls = 'sv-demo-arrow') {
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" marker-end="url(#${m})"/>`;
  }
  // 注意力光圈改成静止的：把眼睛留给移动的点和轨迹，不让光圈自己“呼吸”。
  // 保留四个参数的原调用签名，旧的取帧与审片脚本无需知道内部策略已改变。
  function pulse(t, period, min, spread) {
    return { r: min + spread * 0.58, o: 0.29 };
  }

  const D = {
    /* 1 ── 平方表：一格格亮起，再把对应点连成一条抛物线 */
    'w1-square': {
      title: '平方对应：从表到图象', symbol: 'x', min: 1, max: 5, step: 1, init: 1, sweep: 5, unit: '', decimals: 1,
      duration: 6500,
      frames: [[0, 1], [520, 1], [1150, 2, 'inout'], [1600, 2], [2250, 3, 'inout'], [2850, 3], [3500, 4, 'inout'], [4100, 4], [4800, 5, 'inout'], [6500, 5]],
      hint: 'x 从 1 走到 5，平方表一格格亮起；把这些对应点连起来，正是 y＝x² 的抛物线。每个 x，只读出一个平方 y。',
      draw(v, ctx = {}) {
        const n = clamp(v, 1, 5), yv = n * n, box = { x: 60, y: 115, w: 420, h: 92 }, xr = [0.5, 5.6], yr = [0, 27], m = map(box, xr, yr);
        const grid = axesBody(box, xr, yr, [1, 2, 3, 4, 5], [5, 15, 25], { x: ' ', y: ' ' });
        const ghost = fnPath(u => u * u, 1, 5, m, 100);
        const trace = n > 1.025 ? `<path d="${fnPath(u => u * u, 1, n, m, 100)}" fill="none" stroke="${C.red}" stroke-width="3.6" stroke-linecap="round" class="dm-curve"/>` : '';
        const dots = [1, 2, 3, 4, 5].map(k => {
          const lit = k <= n + 0.015, x = m.sx(k), y = m.sy(k * k);
          return `<circle cx="${x}" cy="${y}" r="${lit ? 4.6 : 3.2}" fill="${lit ? C.red : C.paper}" stroke="${lit ? C.red : '#b8a184'}" stroke-width="1.5"/>`;
        }).join('');
        const px = m.sx(n), py = m.sy(yv), halo = ctx.auto ? (() => { const u = pulse(ctx.t, 1200, 9, 8); return `<circle cx="${px}" cy="${py}" r="${u.r}" fill="none" stroke="${C.red}" stroke-width="1.6" opacity="${u.o}"/>`; })() : '';
        const anchor = n > 3.5 ? 'end' : 'start', lx = px + (anchor === 'end' ? -11 : 11);
        return {
          svg: S(`输入 x 等于 ${fmt(n, 2)} 时，平方输出 y 等于 ${fmt(yv, 2)}。图上的点从平方表里一格一格长出来，连成 y 等于 x 平方。`,
            `<rect x="22" y="13" width="160" height="80" rx="15" fill="#f7efdf" stroke="${C.teal}" stroke-width="2"/>
             ${T(102, 37, '输入 x', 'sv-note')}${T(102, 78, nice(n, 2), 'dm-big')}
             <path d="M204 53 H298" class="sv-demo-arrow" stroke="${C.gold}" stroke-width="3" marker-end="url(#dm-arrow)"/>${T(250, 42, '平方 x²', 'sv-ticklabel')}
             <rect x="328" y="13" width="170" height="80" rx="15" fill="#f7efdf" stroke="${C.red}" stroke-width="2"/>
             ${T(413, 37, '输出 y = x²', 'sv-note')}${T(413, 78, nice(yv, 2), 'dm-big')}
             <defs>${marker('dm-arrow', C.gold)}</defs>
             ${grid}
             <path d="${ghost}" class="sv-ghost-curve"/>
             ${trace}${dots}
             <line x1="${px}" y1="${py}" x2="${px}" y2="${m.sy(0)}" class="sv-dash-gold" opacity="0.75"/>
             <line x1="${px}" y1="${py}" x2="${box.x}" y2="${py}" class="sv-dash-gold" opacity="0.55"/>
             ${halo}<circle cx="${px}" cy="${py}" r="6.3" fill="${C.red}" stroke="${C.paper}" stroke-width="2.3"/>
             ${T(lx, py - 10, `(${nice(n, 2)}, ${nice(yv, 2)})`, 'sv-tiny', anchor)}
             ${T(476, 245, 'x', 'sv-note', 'end')}
             ${T(260, 251, '表里的整数点，被一条抛物线串起来', 'sv-caption')}`),
          readout: `输入 <b>x = ${fmt(n, 2)}</b> <span aria-hidden="true">→</span> 输出 <b>y = x² = ${fmt(yv, 2)}</b>　｜　描出的点总在同一条抛物线上`,
          live: `x 等于 ${fmt(n, 2)} 时，x 的平方等于 ${fmt(yv, 2)}。`
        };
      }
    },

    /* 2 ── 平移：重影是“基准”，红色抛物线与顶点一起走 */
    'w2-shift': {
      title: '顶点跟着参数走', symbol: 'h', min: -1.5, max: 1.5, step: 0.5, init: -1.5, sweep: 1.5, unit: '', decimals: 2,
      duration: 7200,
      frames: [[0, -1.5], [450, -1.5], [900, -1, 'inout'], [1150, -1], [1600, -0.5, 'inout'], [1850, -0.5], [2700, 0, 'inout'], [3550, 0], [4000, 0.5, 'inout'], [4250, 0.5], [4700, 1, 'inout'], [4950, 1], [5400, 1.5, 'inout'], [7200, 1.5]],
      hint: '淡色虚线是基准 y＝x²。h 从负数经过 0 走到正数，金色箭头领着顶点从左侧移到右侧：式子里减去 h，图象就向右移 h 个单位。',
      draw(v, ctx = {}) {
        const h = clamp(v, -1.5, 1.5), box = { x: 52, y: 20, w: 422, h: 187 }, xr = [-4, 4], yr = [0, 6.5], m = map(box, xr, yr);
        const grid = axesBody(box, xr, yr, [-4, -2, 0, 2, 4], [2, 4, 6], { x: 'x', y: 'y' });
        const p0 = fnPath(x => x * x, -4, 4, m, 180), p1 = fnPath(x => (x - h) * (x - h), -4, 4, m, 180);
        const vx = m.sx(h), vy = m.sy(0), at0 = Math.abs(h) < 0.01;
        const hIndex = h === 0 ? 0 : h > 0 ? 1 : 2;
        const halo = ctx.auto ? `<circle cx="${vx}" cy="${vy}" r="${9 + Math.abs(h) * 1.3}" fill="none" stroke="${C.teal}" stroke-width="1.5" opacity="0.28"/>` : '';
        const move = h > 0 ? '向右平移 ' + fmt(Math.abs(h), 2) : '向左平移 ' + fmt(Math.abs(h), 2);
        const arrowLine = Math.abs(h) > 0.04 ? arrow(m.sx(0), m.sy(0.35), vx, m.sy(0.35)) : '';
        return {
          svg: S(`把 y 等于 x 的平方向右或向左平移 h 个单位。当前 h 等于 ${fmt(h, 2)}，顶点在横坐标 ${fmt(h, 2)}，纵坐标 0。`, `${grid}
            <defs><clipPath id="dm-w2-clip"><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h + 1}"/></clipPath>${marker('dm-arrow', C.gold)}</defs>
            <g clip-path="url(#dm-w2-clip)">
              <path d="${p0}" class="sv-ghost-curve"/>
              <path d="${p1}" fill="none" class="sv-curve-red dm-curve"/>
              <line x1="${vx}" y1="${vy}" x2="${vx}" y2="${m.sy(2.2)}" class="sv-dash-teal"/>
            </g>
            <circle cx="${m.sx(0)}" cy="${vy}" r="3.4" fill="none" stroke="#756958" stroke-width="1.5" stroke-dasharray="2 3"/>
            ${arrowLine}
            ${halo}<circle cx="${vx}" cy="${vy}" r="6.4" fill="${C.teal}" stroke="${C.paper}" stroke-width="2.4"/>
            <text x="334" y="14" class="sv-formula-sm" text-anchor="end">y = (x − <tspan fill="#ac7a32">h</tspan>)²</text>
            ${T(vx, m.sy(2.2) - 9, `顶点 (${fmt(h, 2)}, 0)`, 'sv-note')}
            <g transform="translate(405 52)"><rect x="-2" y="-21" width="102" height="64" rx="9" class="dm-tag"/><text x="49" y="0" text-anchor="middle" class="sv-tiny">h = ${fmt(h, 2)}</text><text x="49" y="23" text-anchor="middle" class="sv-tiny">${at0 ? '没有平移' : move}</text></g>`),
          readout: `h = <b>${fmt(h, 2)}</b>　顶点：<b>(${fmt(h, 2)}, 0)</b>　${at0 ? '正中央：红线和基准重合' : move}`,
          live: `h 等于 ${fmt(h, 2)} 时，抛物线顶点在 ${fmt(h, 2)} 和 0。`
        };
      }
    },

    /* 3 ── 割线：Q 沿曲线靠近 P，割线与影子割线一起收紧，最后贴住切线 */
    'w3-secant': {
      title: '割线靠近切线', symbol: 'h', min: 0.05, max: 1.2, step: 0.05, init: 1.2, sweep: 0.05, unit: '', decimals: 2,
      duration: 7600,
      frames: [[0, 1.2], [600, 1.2], [1300, 0.8, 'inout'], [1700, 0.8], [2500, 0.4, 'inout'], [3000, 0.4], [4200, 0.18, 'inout'], [4750, 0.18], [6000, 0.05, 'inout'], [7600, 0.05]],
      hint: 'Q 沿着曲线向 P 靠近：金色的横向增量 h 越缩越短，红色割线斜率 2＋h 越来越靠近 2；蓝绿色虚线是 P 处的切线。',
      draw(v, ctx = {}) {
        const h = clamp(v, 0.05, 1.2), box = { x: 52, y: 20, w: 422, h: 187 }, xr = [-0.3, 2.7], yr = [-0.6, 6.8], m = map(box, xr, yr);
        const px = m.sx(1), py = m.sy(1), qx = m.sx(1 + h), qy = m.sy((1 + h) ** 2), ry = m.sy(1), sec = 2 + h;
        const grid = axesBody(box, xr, yr, [0, 1, 2], [2, 4, 6], { x: 'x', y: 'y' });
        const secLine = `M${m.sx(-0.28)} ${m.sy(1 + sec * (-1.28))} L${m.sx(2.58)} ${m.sy(1 + sec * 1.58)}`;
        const ghosts = [1.0, 0.7, 0.45, 0.26].filter(g => g > h + 0.035).map((g, i) => `<line x1="${px}" y1="${py}" x2="${m.sx(1 + g)}" y2="${m.sy((1 + g) ** 2)}" stroke="#9e4033" stroke-width="${1.15 + i * 0.18}" stroke-linecap="round" opacity="${0.10 + i * 0.055}"/>`).join('');
        const tri = h > 0.045 ? `<path d="M${px} ${py} L${qx} ${ry} L${qx} ${qy} Z" fill="#c4974f" fill-opacity="0.13"/>
          <line x1="${px}" y1="${py}" x2="${qx}" y2="${ry}" class="sv-dash-gold"/>
          <line x1="${qx}" y1="${ry}" x2="${qx}" y2="${qy}" class="sv-dash-red"/>
          ${h > 0.16 ? T((px + qx) / 2, ry + 18, 'h', 'sv-ticklabel') : ''}
          ${h > 0.28 ? T(qx + 10, (ry + qy) / 2 + 4, 'Δy', 'sv-ticklabel', 'start') : ''}` : '';
        const halo = ctx.auto ? (() => { const u = pulse(ctx.t, 1400, 9, 6); return `<circle cx="${qx}" cy="${qy}" r="${u.r}" fill="none" stroke="${C.red}" stroke-width="1.5" opacity="${u.o}"/>`; })() : '';
        return {
          svg: S(`抛物线 y 等于 x 平方上，P 为 1,1；Q 横坐标为 ${fmt(1 + h, 2)}。金色的 h 不断缩短，红色割线斜率 ${fmt(sec, 2)}，蓝绿色切线斜率为 2。`, `${grid}
            <defs><clipPath id="dm-w3-clip"><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h + 6}"/></clipPath></defs>
            <g clip-path="url(#dm-w3-clip)">
              <path d="${fnPath(x => x * x, -0.22, 2.6, m)}" fill="none" class="sv-curve-ink dm-curve"/>
              ${ghosts}
              <line x1="${m.sx(-0.18)}" y1="${m.sy(2 * -0.18 - 1)}" x2="${m.sx(2.25)}" y2="${m.sy(2 * 2.25 - 1)}" class="sv-tangent"/>
              ${tri}
              <path d="${secLine}" class="sv-secant dm-curve"/>
            </g>
            <g transform="translate(88 43)"><line x1="-22" y1="0" x2="-2" y2="0" class="sv-tangent"/><text x="5" y="4" class="sv-tiny" style="fill:#28626a">P 处的切线（斜率 2）</text></g>
            <circle cx="${px}" cy="${py}" r="5.5" fill="${C.teal}"/><circle cx="${qx}" cy="${qy}" r="6" fill="${C.red}"/>${halo}
            ${T(px - 11, py - 11, 'P(1, 1)', 'sv-note', 'end')}${T(qx + 8, qy - 12, 'Q', 'sv-point', 'start')}
            <g transform="translate(260 218)"><rect x="-205" y="-16" width="410" height="30" rx="14" class="dm-tag"/>
              <text x="0" y="4" text-anchor="middle" class="sv-ticklabel">金色 h = ${fmt(h, 2)}　·　割线斜率 ${fmt(sec, 2)} = 2 + h　·　切线斜率 2</text></g>`),
          readout: `h = <b>${fmt(h, 2)}</b>　Q(${fmt(1 + h, 2)}, ${fmt((1 + h) ** 2, 2)})　割线斜率 <b>${fmt(sec, 2)}</b>　切线斜率 <b>2</b>`,
          live: `h 等于 ${fmt(h, 2)} 时，割线斜率是 ${fmt(sec, 2)}，切线斜率是 2。`
        };
      }
    },

    /* 4 ── 拨弦：先被拨到 1，再让读数点从 0 扫到 1；两段直线在同一个函数里 */
    'w4-string': {
      title: '拨弦的波形', symbol: 'x', min: 0.05, max: 0.95, step: 0.05, init: 0.05, sweep: 0.95, unit: '', decimals: 2,
      duration: 6500,
      frames: [[0, 0.05], [1100, 0.05], [5000, 0.95, 'inout'], [6500, 0.95]],
      liftAt(t) { return t >= 850 ? 1 : easeOut(clamp(t / 850, 0, 1)); },
      hint: '先是“拨弦”：中点被拉高到 1；然后读数点从 x＝0 走到 1。左支 2x、右支 2(1−x) 在尖顶处相接——每一处 x 仍只有唯一的位移 y。',
      draw(v, ctx = {}) {
        const x = clamp(v, 0.05, 0.95), p = 0.5, lift = ctx.auto ? this.liftAt(ctx.t || 0) : 1;
        const sx = u => 80 + u * 360, sy = yv => 193 - yv * 120;
        const px = sx(x), y = (x <= p ? 2 * x : 2 * (1 - x)) * lift, py = sy(y), apex = [sx(p), sy(lift)];
        const trace = x <= p ? `M80 193 L${px} ${py}` : `M80 193 L260 ${apex[1]} L${px} ${py}`;
        const left = x <= p;
        const halo = ctx.auto ? (() => { const u = pulse(ctx.t, 1300, 9, 6); return `<circle cx="${px}" cy="${py}" r="${u.r}" fill="none" stroke="${C.teal}" stroke-width="1.5" opacity="${u.o}"/>`; })() : '';
        return {
          svg: S(`一根两端固定的弦，中点拨高到 1，在位置 ${fmt(x, 2)} 处的位移是 ${fmt(y, 2)}。左半段是 y 等于 2x，右半段是 y 等于 2 乘 1 减 x。`, `
            <line x1="80" y1="${sy(0.5)}" x2="440" y2="${sy(0.5)}" class="sv-grid"/><line x1="80" y1="${sy(1)}" x2="440" y2="${sy(1)}" class="sv-grid"/>
            ${T(64, sy(0.5) + 4, '0.5', 'sv-ticklabel', 'end')}${T(64, sy(1) + 4, '1', 'sv-ticklabel', 'end')}
            <rect x="70" y="56" width="10" height="144" rx="3" fill="${C.ink}"/><rect x="440" y="56" width="10" height="144" rx="3" fill="${C.ink}"/>
            <line x1="80" y1="193" x2="440" y2="193" class="sv-axis-light"/>
            <path d="${trace}" fill="none" stroke="${C.teal}" stroke-width="10" stroke-linecap="round" opacity="0.19"/>
            <path d="M80 193 L260 ${apex[1]} L440 193" fill="none" stroke="${C.red}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>
            <line x1="${px}" y1="${py}" x2="${px}" y2="193" class="sv-dash-gold"/>
            <line x1="${px}" y1="${py}" x2="80" y2="${py}" class="sv-dash-gold"/>
            ${halo}<circle cx="${px}" cy="${py}" r="7" fill="${C.teal}" stroke="${C.paper}" stroke-width="2.5"/>
            <circle cx="${apex[0]}" cy="${apex[1]}" r="${lift > 0.12 ? 4.5 : 0}" fill="${C.gold}"/>
            ${lift > 0.6 ? T(apex[0], Math.max(28, apex[1] - 15), '拨弦最高点', 'sv-ticklabel') : ''}
            ${T(80, 220, '0', 'sv-ticklabel')}${T(260, 220, '0.5', 'sv-ticklabel')}${T(440, 220, '1', 'sv-ticklabel')}
            ${T(260, 244, '弦上位置 x', 'sv-note')}
            <g transform="translate(405 36)"><rect x="-85" y="-20" width="168" height="42" rx="12" class="dm-tag"/><text x="-1" y="6" text-anchor="middle" class="sv-ticklabel" style="${left ? 'fill:#9e4033' : 'fill:#28626a'}">${left ? '左支：y = 2x' : '右支：y = 2(1 − x)'}</text></g>`),
          readout: `x = <b>${fmt(x, 2)}</b>　y = <b>${fmt(y, 2)}</b>　${left ? '在左支 y = 2x 上' : '在右支 y = 2(1 − x) 上'}`,
          live: `x 等于 ${fmt(x, 2)} 时，位移 y 等于 ${fmt(y, 2)}。`
        };
      }
    },

    /* 5 ── 箭头图：每个输入一支箭；两支不同颜色的箭可以落在同一输出 */
    'w5-square': {
      title: '平方对应：多对一', symbol: 'x', min: -2, max: 2, step: 1, init: -2, sweep: 2, unit: '', decimals: 0,
      duration: 7800,
      stops: [{ at: 0, v: -2 }, { at: 1300, v: -1 }, { at: 2600, v: 0 }, { at: 3900, v: 1 }, { at: 5200, v: 2 }, { at: 6600, v: 1 }],
      valueAt(t) { for (let i = this.stops.length - 1; i >= 0; i--) if (t >= this.stops[i].at) return this.stops[i].v; return this.stops[0].v; },
      hint: '看箭头一截截抵达：−2 与 2 都落在 4，−1 与 1 都落在 1。每个输入仍只出发一支箭；多对一，也是函数。',
      draw(v, ctx = {}) {
        const x = clamp(Math.round(v), -2, 2), out = x * x, partner = x === 0 ? null : -x;
        const L = [-2, -1, 0, 1, 2], R = [{ v: 4, y: 66 }, { v: 1, y: 133 }, { v: 0, y: 200 }];
        const ly = u => 56 + (u + 2) * 38, cy = val => (R.find(r => r.v === val) || R[1]).y;
        let stop = this.stops[0];
        if (ctx.auto) for (const s of this.stops) if ((ctx.t || 0) >= s.at) stop = s;
        const since = ctx.auto ? Math.max(0, (ctx.t || 0) - stop.at) : 9999;
        const p1 = ctx.auto ? easeOut(clamp(since / 980, 0, 1)) : 1;
        const p2 = ctx.auto ? easeOut(clamp((since - 260) / 900, 0, 1)) : 1;
        const lerpX = p => 166 + (348 - 166) * p, lerpY = (u, p) => ly(u) + (cy(u * u) - ly(u)) * p;
        let base = '', hot = '', nodes = '';
        L.forEach(u => {
          const isHot = u === x, isMate = partner !== null && u === partner;
          base += `<line x1="166" y1="${ly(u)}" x2="348" y2="${cy(u * u)}" class="sv-demo-map" opacity="0.45"/>`;
          nodes += `<circle cx="146" cy="${ly(u)}" r="17" fill="${isHot ? C.red : isMate ? C.gold : C.teal}"/><text x="146" y="${ly(u) + 5}" text-anchor="middle" class="sv-set-num">${sm(u)}</text>`;
          if (isHot) {
            hot += `<line x1="166" y1="${ly(u)}" x2="348" y2="${cy(u * u)}" fill="none" stroke="${C.red}" stroke-width="3.2" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - p1)}"/>`;
            if (p1 < 0.992) hot += `<circle cx="${lerpX(p1)}" cy="${lerpY(u, p1)}" r="4.2" fill="${C.red}"/>`;
          }
          if (isMate) {
            hot += `<line x1="166" y1="${ly(u)}" x2="348" y2="${cy(u * u)}" fill="none" stroke="${C.gold}" stroke-width="2.8" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 * (1 - p2)}"/>`;
            if (p2 < 0.992) hot += `<circle cx="${lerpX(p2)}" cy="${lerpY(u, p2)}" r="4.2" fill="${C.gold}"/>`;
          }
        });
        R.forEach(r => {
          const on = r.v === out;
          nodes += `<circle cx="370" cy="${r.y}" r="18" fill="${on ? C.gold : '#8a6c4e'}"/><text x="370" y="${r.y + 5}" text-anchor="middle" class="sv-set-num">${r.v}</text>`;
          if (on) nodes += `<circle cx="370" cy="${r.y}" r="23" fill="none" stroke="${C.gold}" stroke-width="1.6" opacity="${ctx.auto ? 0.35 + 0.35 * p1 : 0.65}"/>`;
        });
        const note = x === 0 ? '输入 0 只出发一支箭，落在 0' : `输入 ${sm(x)} 与 ${sm(partner)} 各自出发一支箭，落在同一个输出 ${out}`;
        return {
          svg: S(`平方对应的箭头图：当前选中输入 ${sm(x)}，输出 ${out}。${note}。`,
            `<defs>${marker('dm-arrow', C.gold)}</defs>
             ${T(146, 31, '输入 x', 'sv-note')}${T(370, 31, '输出 y = x²', 'sv-note')}
             ${base}${hot}${nodes}
             ${T(260, 249, note + '。', 'sv-caption')}`),
          readout: `x = <b>${sm(x)}</b> <span aria-hidden="true">→</span> y = x² = <b>${out}</b>　｜　${note}；多对一不违反函数要求。`,
          live: `x 等于 ${sm(x)} 时，x 的平方等于 ${out}。${note}。`
        };
      }
    },

    /* 6 ── 两侧探针：h 越小，离 2 越近；空心处仍没有定义 */
    'w6-hole': {
      title: '左右探针靠近空洞', symbol: 'h', min: 0.1, max: 1.1, step: 0.05, init: 1.1, sweep: 0.1, unit: '', decimals: 2,
      duration: 7600,
      frames: [[0, 1.1], [500, 1.1], [1400, 0.8, 'inout'], [1700, 0.8], [2600, 0.5, 'inout'], [3100, 0.5], [4200, 0.25, 'inout'], [4650, 0.25], [6000, 0.1, 'inout'], [7600, 0.1]],
      hint: 'h 越小，蓝绿色与金色的左右探针越贴近 (1, 2)。x＝1 处式子没有定义，两边的函数值却都趋近同一个数 2。',
      draw(v, ctx = {}) {
        const h = clamp(v, 0.1, 1.1), box = { x: 52, y: 21, w: 422, h: 184 }, xr = [-0.6, 2.8], yr = [0.3, 4.1], m = map(box, xr, yr);
        const xl = 1 - h, xr2 = 1 + h, yl = xl + 1, yr2 = xr2 + 1;
        const halo = ctx.auto ? (() => { const u = pulse(ctx.t, 1300, 18, 14); return `<circle cx="${m.sx(1)}" cy="${m.sy(2)}" r="${u.r}" fill="none" stroke="${C.red}" stroke-width="1.4" opacity="${u.o}"/>`; })() : '';
        return {
          svg: S(`函数 f(x) 等于 x 加 1，在 x 等于 1 处有一个空心点。左右探针分别离空洞 ${fmt(h, 2)}，函数值都离 2 还有 ${fmt(h, 2)}。`,
            `${axesBody(box, xr, yr, [0, 1, 2], [1, 2, 3, 4], { x: ' ', y: 'y' })}
             ${T(487, box.y + box.h + 23, 'x', 'sv-note', 'start')}
             <path d="M${m.sx(-0.18)} ${m.sy(0.82)} L${m.sx(2.38)} ${m.sy(3.38)}" class="sv-curve-ink dm-curve"/>
             <circle cx="${m.sx(1)}" cy="${m.sy(2)}" r="7" fill="${C.paper}" stroke="${C.red}" stroke-width="3.5"/>${halo}
             <line x1="${box.x}" y1="${m.sy(2)}" x2="${box.x + box.w}" y2="${m.sy(2)}" class="sv-dash-teal"/>
             <line x1="${m.sx(xl)}" y1="${m.sy(yl)}" x2="${m.sx(xl)}" y2="${m.sy(2)}" class="sv-dash-teal"/>
             <line x1="${m.sx(xr2)}" y1="${m.sy(yr2)}" x2="${m.sx(xr2)}" y2="${m.sy(2)}" class="sv-dash-gold"/>
             <circle cx="${m.sx(xl)}" cy="${m.sy(yl)}" r="6" fill="${C.teal}" stroke="${C.paper}" stroke-width="2"/><circle cx="${m.sx(xr2)}" cy="${m.sy(yr2)}" r="6" fill="${C.gold}" stroke="${C.paper}" stroke-width="2"/>
             <text x="478" y="54" class="sv-formula-sm" text-anchor="end">f(x) = (x² − 1)/(x − 1)　(x ≠ 1)</text>
             ${T(m.sx(xl) - 3, 31, '左探针', 'sv-tiny', 'end')}${T(m.sx(xr2) + 4, 31, '右探针', 'sv-tiny', 'start')}
             <g transform="translate(260 247)"><rect x="-231" y="-12" width="462" height="24" rx="11" class="dm-tag"/><text x="0" y="4" text-anchor="middle" class="sv-ticklabel">左：x = 1 − h　·　空心：f(1) 没有定义　·　右：x = 1 + h</text></g>`),
          readout: `h = <b>${fmt(h, 2)}</b>　f(${fmt(xl, 2)}) = <b>${fmt(yl, 2)}</b>　f(${fmt(xr2, 2)}) = <b>${fmt(yr2, 2)}</b>　两者都距 2 还有 ${fmt(h, 2)}`,
          live: `h 等于 ${fmt(h, 2)} 时，左右函数值分别是 ${fmt(yl, 2)} 和 ${fmt(yr2, 2)}。`
        };
      }
    },

    /* 7a ── 靠墙苗圃：曲线上的柱高、俯视图里的矩形、面积读数三处同步 */
    'w7-garden': {
      title: '靠墙苗圃的面积', symbol: 'x', min: 0.5, max: 5.5, step: 0.25, init: 0.5, sweep: 5.5, unit: ' m', decimals: 2,
      duration: 7800,
      frames: [[0, 0.5], [450, 0.5], [1100, 1.5, 'inout'], [1500, 1.5], [2500, 3, 'inout'], [3700, 3], [4700, 4.5, 'inout'], [5000, 4.5], [6000, 5.5, 'inout'], [7800, 5.5]],
      hint: '拖动或观看：两条垂直边各为 x，平行墙的一边是 12−2x。金色柱高、苗圃俯视图和 A＝x(12−2x) 同步变化——x 从左侧走到 3 时 A 最大，再往右反而减小。',
      draw(v, ctx = {}) {
        const x = clamp(v, 0.5, 5.5), A = x * (12 - 2 * x), L = 12 - 2 * x;
        const box = { x: 50, y: 26, w: 288, h: 156 }, xr = [0, 6], yr = [0, 20], m = map(box, xr, yr);
        const near = Math.abs(x - 3) < 0.121;
        const status = near ? '此刻到达顶点：A 最大' : x < 3 ? 'A 随 x 增大而增大' : 'A 随 x 增大而减小';
        const halo = ctx.auto ? (() => { const u = pulse(ctx.t, 1300, 9, 7); return `<circle cx="${m.sx(x)}" cy="${m.sy(A)}" r="${u.r}" fill="none" stroke="${C.red}" stroke-width="1.5" opacity="${u.o}"/>`; })() : '';
        const s = 12.8, gx = 350, gy = 36, gw = Math.max(1.5, L * s), gh = x * s;
        return {
          svg: S(`面积函数 A 等于 x 乘 12 减 2x。当前 x 等于 ${fmt(x, 2)} 米，靠墙苗圃的面积约 ${fmt(A, 2)} 平方米。曲线上的金色柱高和右侧俯视图同时改变。`,
            `${axesBody(box, xr, yr, [0, 1, 2, 3, 4, 5, 6], [4, 8, 12, 16, 20], { x: ' ', y: ' ' })}
             ${T(50, 17, 'A / m²', 'sv-tiny', 'start')}${T(334, 226, 'x / 米', 'sv-tiny', 'end')}
             <rect x="${m.sx(x) - 8}" y="${m.sy(A)}" width="16" height="${Math.max(0, m.sy(0) - m.sy(A))}" rx="2" fill="${C.gold}" opacity="0.27"/>
             <path d="${fnPath(u => u * (12 - 2 * u), 0, 6, m)}" class="sv-curve-teal dm-curve"/>
             <line x1="${m.sx(x)}" y1="${m.sy(A)}" x2="${m.sx(x)}" y2="${m.sy(0)}" class="sv-dash-gold"/>
             <line x1="${m.sx(x)}" y1="${m.sy(A)}" x2="${m.sx(0)}" y2="${m.sy(A)}" class="sv-dash-gold"/>
             <circle cx="${m.sx(3)}" cy="${m.sy(18)}" r="5" fill="${C.paper}" stroke="${C.red}" stroke-width="2" stroke-dasharray="2 3"/>
             ${T(m.sx(3) + 8, m.sy(18) - 9, '顶点 (3, 18)', 'sv-tiny', 'start')}
             ${halo}<circle cx="${m.sx(x)}" cy="${m.sy(A)}" r="6.4" fill="${C.red}" stroke="${C.paper}" stroke-width="2.2"/>

             ${T(350, 18, '俯视图 · 墙在上方', 'sv-tiny', 'start')}
             <line x1="${gx}" y1="${gy}" x2="510" y2="${gy}" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>
             <rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" rx="1.5" fill="${C.gold}" fill-opacity="${near ? 0.34 : 0.25}" stroke="${C.red}" stroke-width="2"/>
             <line x1="${gx + 3}" y1="${gy}" x2="${gx + 3}" y2="${gy + gh}" stroke="#fbf4e5" stroke-width="1" opacity=".45"/>
             ${T(350, 140, '两条垂直边：' + fmt(x, 2) + ' m', 'sv-tiny', 'start')}
             ${T(350, 156, '平行墙的一边：' + fmt(L, 2) + ' m', 'sv-tiny', 'start')}
             <text x="350" y="183" text-anchor="start" class="sv-note" style="font-weight:700;fill:#7d3328">苗圃面积 A = ${fmt(A, 2)} m²</text>
             ${T(350, 204, status, 'sv-tiny', 'start')}
             ${T(350, 229, 'A(x) = x(12 − 2x)', 'sv-formula-sm', 'start')}`),
          readout: `x = <b>${fmt(x, 2)} m</b>　平行墙的边 12 − 2x = <b>${fmt(L, 2)} m</b>　A = <b>${fmt(A, 2)} m²</b>　${near ? '— 最大值 18 m²！' : status}`,
          live: `x 等于 ${fmt(x, 2)} 米时，面积约 ${fmt(A, 2)} 平方米。${status}。`
        };
      }
    },

    /* 7b ── 热茶：切线滚过冷却曲线，斜率三角形越来越扁 */
    'w7-tea': {
      title: '热茶冷却与瞬时变化率', symbol: 't', min: 0, max: 30, step: 1, init: 0, sweep: 30, unit: ' 分', decimals: 1,
      duration: 9600,
      frames: [[0, 0], [500, 0], [1500, 3, 'inout'], [1900, 3], [3600, 10, 'inout'], [4300, 10], [6400, 20, 'inout'], [7000, 20], [8500, 30, 'inout'], [9600, 30]],
      hint: '时间向右走，蓝绿色切线滚过冷却曲线，并越来越平。速度还分得出方向：温度一直在降，但下降的“劲”越来越小，斜率就是瞬时变化率。',
      draw(v, ctx = {}) {
        const t = clamp(v, 0, 30), Tval = 25 + 60 * Math.exp(-0.08 * t), dv = -4.8 * Math.exp(-0.08 * t);
        const box = { x: 58, y: 21, w: 420, h: 184 }, xr = [0, 30], yr = [20, 90], m = map(box, xr, yr);
        const tx1 = Math.max(0, t - 5), tx2 = Math.min(30, t + 5), ty1 = Tval + dv * (tx1 - t), ty2 = Tval + dv * (tx2 - t);
        const a = clamp(t - 2, 0, 26), b = a + 4, yA = Tval + dv * (a - t), yB = Tval + dv * (b - t);
        const ax = m.sx(a), bx = m.sx(b), ay = m.sy(yA), by = m.sy(yB);
        const state = t < 0.6 ? '一开始：曲线最陡，降温最快' : t > 25 ? '此时：切线已接近水平' : '时间增加，切线渐渐放平';
        const halo = ctx.auto ? (() => { const u = pulse(ctx.t, 1400, 9, 7); return `<circle cx="${m.sx(t)}" cy="${m.sy(Tval)}" r="${u.r}" fill="none" stroke="${C.teal}" stroke-width="1.5" opacity="${u.o}"/>`; })() : '';
        return {
          svg: S(`热茶冷却曲线 T 等于 25 加 60 乘 e 的负 0.08 t 次方。当前时间 ${fmt(t, 2)} 分钟，温度约 ${fmt(Tval, 2)} 摄氏度，切线斜率即瞬时变化率，约 ${fmt(dv, 2)} 摄氏度每分钟。`,
            `${axesBody(box, xr, yr, [0, 5, 10, 15, 20, 25, 30], [30, 50, 70, 90], { x: 't / 分', y: 'T / °C' })}
             <line x1="${box.x}" y1="${m.sy(25)}" x2="${m.sx(30)}" y2="${m.sy(25)}" class="sv-dash-teal"/>
             <path d="M${m.sx(a)} ${ay} L${bx} ${ay} L${bx} ${by} Z" fill="${C.gold}" fill-opacity="0.11"/>
             <path d="${fnPath(u => 25 + 60 * Math.exp(-0.08 * u), 0, 30, m)}" class="sv-curve-red dm-curve"/>
             <line x1="${ax}" y1="${ay}" x2="${bx}" y2="${ay}" class="sv-dash-gold"/>
             <line x1="${bx}" y1="${ay}" x2="${bx}" y2="${by}" class="sv-dash-red"/>
             <line x1="${m.sx(tx1)}" y1="${m.sy(ty1)}" x2="${m.sx(tx2)}" y2="${m.sy(ty2)}" class="sv-tangent"/>
             <line x1="${m.sx(t)}" y1="${m.sy(Tval)}" x2="${m.sx(t)}" y2="${m.sy(25)}" class="sv-dash-gold"/>
             ${halo}<circle cx="${m.sx(t)}" cy="${m.sy(Tval)}" r="6.5" fill="${C.teal}" stroke="${C.paper}" stroke-width="2.2"/>
             ${T(70, 186, '室温 25°C', 'sv-tiny', 'start')}
             <text x="82" y="164" class="sv-formula-sm" text-anchor="start">T(t) = 25 + 60 e<tspan dy="-6" font-size="11">−0.08t</tspan></text>
             <g transform="translate(387 50)"><rect x="-101" y="-22" width="202" height="44" rx="11" class="dm-tag"/><text x="0" y="-2" text-anchor="middle" class="sv-tiny">切线斜率 = 瞬时变化率</text><text x="0" y="15" text-anchor="middle" class="sv-ticklabel">${fmt(dv, 2)} °C / 分</text></g>`),
          readout: `t = <b>${fmt(t, 1)} 分</b>　T(t) ≈ <b>${fmt(Tval, 2)} °C</b>　T′(t) ≈ <b>${fmt(dv, 2)} °C/分</b>　${state}`,
          live: `t 等于 ${fmt(t, 1)} 分钟时，温度约 ${fmt(Tval, 2)} 摄氏度，变化率约 ${fmt(dv, 2)} 摄氏度每分钟。`
        };
      }
    },

    /* 7c ── 药物浓度：金色阴影随时间累积，切线过峰点，峰值处停一停 */
    'w7-drug': {
      title: '药物浓度：先升后降', symbol: 't', min: 0, max: 12, step: 0.25, init: 0, sweep: 12, unit: ' 时', decimals: 2,
      duration: 9000,
      frames: [[0, 0], [450, 0], [1250, 1.5, 'inout'], [1500, 1.5], [2800, 3.0543, 'inout'], [4100, 3.0543], [5300, 5.5, 'inout'], [5600, 5.5], [6600, 8.5, 'inout'], [6900, 8.5], [8100, 12, 'inout'], [9000, 12]],
      hint: '切线斜率就是此刻的 C′(t)：峰值前斜率为正、峰值处为 0、峰值后为负；金色阴影随时间累积曲线下的面积。',
      draw(v, ctx = {}) {
        const t = clamp(v, 0, 12), peak = Math.log(2.5) / 0.3, cp = 80 * (Math.exp(-0.2 * peak) - Math.exp(-0.5 * peak));
        const f = u => 80 * (Math.exp(-0.2 * u) - Math.exp(-0.5 * u)), df = u => 80 * (-0.2 * Math.exp(-0.2 * u) + 0.5 * Math.exp(-0.5 * u));
        const Cv = f(t), dv = df(t), box = { x: 58, y: 21, w: 420, h: 184 }, xr = [0, 12], yr = [0, 30], m = map(box, xr, yr);
        const near = Math.abs(t - peak) < 0.33;
        const state = near ? '峰值附近：C′ 由正转负' : dv > 0 ? 'C′ > 0：浓度仍在上升' : 'C′ < 0：浓度正在下降';
        const auc = 80 * (5 * (1 - Math.exp(-0.2 * t)) - 2 * (1 - Math.exp(-0.5 * t)));
        const curvePath = fnPath(f, 0, 12, m, 180);
        const area = `<path d="${fnPath(f, 0, Math.max(0.001, t), m, 100)} L${m.sx(t)} ${m.sy(0)} L${m.sx(0)} ${m.sy(0)} Z" fill="url(#dm-auc)"/>`;
        const tx1 = Math.max(0, t - 1.15), tx2 = Math.min(12, t + 1.15), ty1 = Cv + dv * (tx1 - t), ty2 = Cv + dv * (tx2 - t);
        const halo = ctx.auto ? (() => { const u = pulse(ctx.t, 1400, 9, 7); return `<circle cx="${m.sx(t)}" cy="${m.sy(Cv)}" r="${u.r}" fill="none" stroke="${C.red}" stroke-width="1.5" opacity="${u.o}"/>`; })() : '';
        const nearPeak = near ? `<circle cx="${m.sx(peak)}" cy="${m.sy(cp)}" r="10" fill="none" stroke="${C.red}" stroke-width="1.4" opacity="0.45"/>` : '';
        return {
          svg: S(`药物浓度 C 随时间先升后降。当前 t 等于 ${fmt(t, 2)} 小时，浓度约 ${fmt(Cv, 2)}，切线斜率即导数约 ${fmt(dv, 2)}。${state}。`,
            `${axesBody(box, xr, yr, [0, 2, 4, 6, 8, 10, 12], [10, 20, 30], { x: 't / 时', y: 'C / (mg/L)' })}
             <defs><linearGradient id="dm-auc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.gold}" stop-opacity=".32"/><stop offset="1" stop-color="${C.gold}" stop-opacity=".05"/></linearGradient>
             <clipPath id="dm-w7-clip"><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h + 1}"/></clipPath></defs>
             ${area}
             <line x1="${m.sx(peak)}" y1="${m.sy(0)}" x2="${m.sx(peak)}" y2="${m.sy(cp)}" class="sv-dash-red"/>
             ${T(m.sx(peak) + 9, m.sy(cp) - 11, '峰值 t ≈ ' + fmt(peak, 2), 'sv-tiny', 'start')}
             <g clip-path="url(#dm-w7-clip)"><path d="${curvePath}" class="sv-curve-red dm-curve"/>
               <line x1="${m.sx(tx1)}" y1="${m.sy(ty1)}" x2="${m.sx(tx2)}" y2="${m.sy(ty2)}" class="sv-tangent"/></g>
             <line x1="${m.sx(t)}" y1="${m.sy(Cv)}" x2="${m.sx(t)}" y2="${m.sy(0)}" class="sv-dash-gold"/>
             ${nearPeak}<circle cx="${m.sx(peak)}" cy="${m.sy(cp)}" r="4.2" fill="${C.paper}" stroke="${C.red}" stroke-width="2"/>
             ${halo}<circle cx="${m.sx(t)}" cy="${m.sy(Cv)}" r="6.4" fill="${C.red}" stroke="${C.paper}" stroke-width="2.2"/>
             <g transform="translate(390 48)"><rect x="-99" y="-19" width="198" height="38" rx="11" class="dm-tag"/><text x="0" y="5" text-anchor="middle" class="sv-ticklabel">${state}</text></g>`),
          readout: `t = <b>${fmt(t, 2)} 时</b>　C ≈ <b>${fmt(Cv, 2)} mg/L</b>　C′ ≈ <b>${fmt(dv, 2)}</b>　阴影面积 ≈ <b>${fmt(auc, 1)} mg·h/L</b>　${state}`,
          live: `t 等于 ${fmt(t, 2)} 小时，浓度约 ${fmt(Cv, 2)} 毫克每升，导数约 ${fmt(dv, 2)}。${state}。`
        };
      }
    }
  };
  const DEMO_KEYS = Object.keys(D);

  /**
   * 挂载一段随讲动画。DOM 契约与 v2 一致；新增可暂停/继续、时间进度条与纯帧 API。
   * opts: {value, completed, autoplay, onState(value, completed)}
   */
  function mount(el, key, opts) {
    opts = opts || {};
    const def = D[key];
    if (!def) { el.innerHTML = '<p class="lab-error">互动脚本未找到。</p>'; return null; }
    let value = Number.isFinite(Number(opts.value)) ? Number(opts.value) : def.init;
    if (value < def.min || value > def.max) value = def.init;
    let completed = !!opts.completed;
    let elapsed = 0, raf = 0, playing = false, autoMode = false;
    let lastSvg = null, lastReadout = null, lastNum = null;
    el.innerHTML = `<div class="story-demo" data-story-demo="${key}">
      <div class="demo-head"><span class="demo-kicker">随讲动画</span><span class="demo-title">${def.title}</span></div>
      <div class="demo-canvas" data-demo-canvas></div>
      <div class="demo-progress" aria-hidden="true"><i data-demo-progress></i></div>
      <div class="demo-control-row">
        <label class="demo-slider-label" for="story-slider-${key}"><span>${def.symbol} <output data-demo-number for="story-slider-${key}"></output></span>
          <input id="story-slider-${key}" type="range" data-story-slider min="${def.min}" max="${def.max}" step="${def.step}" value="${value}">
        </label>
        <div class="demo-buttons"><button class="btn-demo-play" type="button" data-story-demo-play>↻ 重播动画</button><button class="btn-demo-reset" type="button" data-story-demo-reset>↺ 回到起点</button></div>
      </div>
      <p class="demo-hint">${def.hint}</p>
      <p class="demo-readout" data-demo-readout></p>
      <span class="sr-only" aria-live="polite" data-demo-live></span>
    </div>`;
    const input = el.querySelector('[data-story-slider]');
    const canvas = el.querySelector('[data-demo-canvas]');
    const readout = el.querySelector('[data-demo-readout]');
    const live = el.querySelector('[data-demo-live]');
    const num = el.querySelector('[data-demo-number]');
    const play = el.querySelector('[data-story-demo-play]');
    const bar = el.querySelector('[data-demo-progress]');

    function paint(announce) {
      const d = def.draw(value, { auto: autoMode, t: elapsed });
      // 只在内容真的变化时碰 DOM；数值不动时不再重写同一串文本。
      if (d.svg !== lastSvg) { canvas.innerHTML = d.svg; lastSvg = d.svg; }
      if (d.readout !== lastReadout) { readout.innerHTML = d.readout; lastReadout = d.readout; }
      const numberText = fmt(value, def.decimals == null ? 2 : def.decimals) + def.unit;
      if (numberText !== lastNum) { num.textContent = numberText; lastNum = numberText; }
      // 进度只改合成层的 transform；不逐帧触发布局，也不写会被丢弃的过渡宽度。
      if (bar) {
        const progress = autoMode ? clamp(elapsed / def.duration, 0, 1) : clamp((value - def.min) / (def.max - def.min), 0, 1);
        bar.style.transform = 'scaleX(' + progress.toFixed(5) + ')';
      }
      if (announce) live.textContent = d.live;
    }
    function emit(done) { if (typeof opts.onState === 'function') opts.onState(value, done); }
    function cancel() { if (raf) cancelAnimationFrame(raf); raf = 0; playing = false; }
    function reduced() {
      return document.body.classList.contains('reduce-motion') || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    function finishInstant() {
      cancel(); autoMode = true; completed = true; elapsed = def.duration; value = valueAt(def, elapsed);
      input.value = String(value); paint(true); play.textContent = '↻ 重播动画'; emit(true);
    }
    function start(resume) {
      if (reduced()) { finishInstant(); return; }
      if (!resume) {
        elapsed = 0; value = valueAt(def, 0); input.value = String(value); paint(false);
      }
      autoMode = true; playing = true; completed = true; emit(true);
      play.textContent = '■ 停一停';
      let last = performance.now();
      const tick = now => {
        if (!playing) return;
        elapsed = Math.min(def.duration, elapsed + Math.max(0, now - last)); last = now;
        value = valueAt(def, elapsed); input.value = String(value); paint(false);
        if (elapsed < def.duration) raf = requestAnimationFrame(tick);
        else {
          value = valueAt(def, def.duration); input.value = String(value); paint(true);
          playing = false; raf = 0; play.textContent = '↻ 重播动画'; emit(true);
        }
      };
      last = performance.now(); raf = requestAnimationFrame(tick);
    }
    input.addEventListener('input', () => {
      cancel(); autoMode = false; elapsed = 0; value = Number(input.value); completed = true;
      play.textContent = '↻ 重播动画'; paint(true); emit(true);
    });
    play.addEventListener('click', () => {
      if (playing) {
        cancel(); play.textContent = '▶ 接着演'; return;
      }
      start(autoMode && elapsed > 0 && elapsed < def.duration);
    });
    el.querySelector('[data-story-demo-reset]').addEventListener('click', () => {
      cancel(); autoMode = false; elapsed = 0; value = def.init; input.value = String(value);
      play.textContent = '↻ 重播动画'; paint(true); emit(completed);
    });
    paint(false);
    if (opts.autoplay) requestAnimationFrame(() => { if (el.isConnected) start(false); });
    return {
      destroy() { cancel(); },
      isDone() { return completed; }
    };
  }

  // 给测试与审片用：不挂载 DOM 也能精确取到任意毫秒的 SVG 与读数。
  window.FMStoryDemos = {
    mount,
    keys() { return DEMO_KEYS.slice(); },
    duration(key) { return D[key] ? D[key].duration : 0; },
    frame(key, ms) {
      const def = D[key];
      if (!def) return null;
      const t = clamp(Number(ms) || 0, 0, def.duration || 0), value = valueAt(def, t);
      const frame = def.draw(value, { auto: true, t });
      return { value, readout: frame.readout, live: frame.live, svg: frame.svg };
    }
  };
})();
