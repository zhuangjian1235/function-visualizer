/* 《变化与对应》ARCS · Relevance
   今天的一问：七幕各配一条来自当下生活的选读旁白。

   这个文件只做“增强”，不改故事数据、拍数或学习记录：
   - 包裹 FMStoryApp.mount，在每次挂载的 story root 上观察重绘；
   - 在每幕台口右侧补一个轻量入口，并在 .vn-shell 末尾放一个原生 <dialog>；
   - 不调用 FMStore / saveState，不写 localStorage，不改变当前拍与选择；
   - 所有内容来自本地常量 TODAY，无网络请求。移除本文件与对应样式、链接即可整体关闭本功能。
*/
(function () {
  'use strict';

  const DIALOG_ID = 'vn-today-dialog';

  const TODAY = Object.freeze({
    w1: Object.freeze({
      label: '取件码',
      title: '一个取件码，只开一个柜格吗？',
      scene: '放学后，你把取件码输进快递柜，“咔哒”一声，一个柜门弹开。同一时刻，一个有效的取件码只会打开一个柜格；而两个不同的取件码，却可能在包裹取走后先后打开同一个格子。',
      question: '把“取件码 → 打开的柜格”看成一个对应：它满足“一个输入只配一个输出”吗？反过来，一个柜格能唯一确定一个取件码吗？',
      hint: '先别急着说“能”或“不能”：检查两件事——同一个取件码会不会打开两个不同的柜格？不同的取件码能不能对应同一个柜格？“多对一”并不违反函数的底线。',
      link: '与第一幕的同一关系：函数是“输入 → 唯一输出”的对应。输入可以多对一，但反过来不一定唯一——这是函数与一一对应的区别。'
    }),
    w2: Object.freeze({
      label: '修图对比度',
      title: '只拉一根滑杆，为什么整张照片都变了？',
      scene: '在修图软件里把“对比度”从 1.0 拉到 1.5，暗的地方更暗、亮的地方更亮，变化的不只是某一个像素。简化地看，原亮度 x（0–255）会按 v = a(x − 128) + 128 变成新亮度（超出 0–255 的部分会被截到边界）：a 是滑杆给出的参数。',
      question: '参数 a 从 1.0 变成 1.5 时，是哪一个像素的输出变了？还是整条“亮度 → 新亮度”的图象都变了？同一个对应关系里，参数到底改变了什么？',
      hint: '这条式子是一次函数，图象是一条直线。a 是斜率：a 变大，直线绕点 (128, 128) 转得更陡；a = 1 时，每个亮度都保持原样。这里的公式是教学简化，不同修图软件的算法并不完全相同。',
      link: '与第二幕的同一关系：图象是对应关系的几何面孔；参数（w2 中的 a、h、k）改变的不是某一个点，而是整条曲线的形状或位置，式子与图象是同一段对应的两张面孔。'
    }),
    w3: Object.freeze({
      label: '码表与平均速度',
      title: '码表上此刻的速度，是“某一段时间走了多远”吗？',
      scene: '骑车上学，全程 2 km 用了 8 分钟，平均速度是 15 km/h。可路上的码表一直在变：等红灯时它是 0，刚起步时它慢慢升高，某一刻停在 18 km/h。平均速度是一段时间的“总账”，码表读数却在说此刻的快慢。',
      question: '码表在某个瞬间给出的速度，能不能用“一小段时间内的平均速度”去近似？这段时间取得越短，平均速度会靠近什么？',
      hint: '平均速度 = Δs / Δt。让 Δt 越来越小（但不必等于 0），对应的平均速度会越来越靠近这一刻的瞬时速度；码表的读数就是对这个瞬时速度的测量。这正是 w3 中割线斜率越来越靠近切线斜率的样子。',
      link: '与第三幕的同一关系：从平均变化率 Δs/Δt 出发，让时间间隔不断缩小，若平均变化率趋于同一个数，这个数就是瞬时变化率（瞬时速度、切线斜率、导数）。'
    }),
    w4: Object.freeze({
      label: '阶梯水价',
      title: '水费换了一档，函数就“一对多”了吗？',
      scene: '家里交水费时，账单常常按阶梯计价：用得少，每吨单价低；超过第一档后，超出的那部分按更高的单价计费。总价随用水量增长，但在档位分界处，计算规则悄悄换了一段。',
      question: '把“用水量 → 水费总价”看成一个函数：定义域里的每个用水量，是不是只算出一个总价？分档换的是“用哪段规则”，还是“输出变得不唯一”了？',
      hint: '假设第一档 0–15 吨按 3 元/吨，超过 15 吨的部分按 5 元/吨：12 吨水费 36 元；18 吨是 15×3＋3×5＝60 元。用水量 18 吨只对应 60 元，15 吨也只有一个价格——分界处两段接在一起。各地档位与单价不同，这里只用来说明结构。',
      link: '与第四幕的同一关系：函数＝定义域＋对应法则；同一条法则在定义域的不同部分可以写成不同的式子。分段函数在每一段上仍然“一个输入只配一个输出”，解析式只是衣裳。'
    }),
    w5: Object.freeze({
      label: '二维码',
      title: '两个不同的二维码，能扫出同样的内容吗？',
      scene: '一张海报上印着固定不动的二维码。用手机扫它，解码出来的是同一串内容；同一场活动的另一张海报换了一个不同的二维码图案，扫出来却可能是同一个网址。只要图案本身没被替换，换谁的手机去扫，都不会把这一个图案扫成两串不同的内容。',
      question: '把“二维码图案 → 它编码的那串内容”看成一个对应：同一个图案能对应两串不同的内容吗？两个不同的图案可以指向同一串内容吗？',
      hint: '“同一个输入只有一个输出”和“不同的输入能否共用一个输出”是两个问题。先检查前者是否守住底线，再想想：手机扫码时，解码规则把哪种输入、哪种输出连在一起？这里看的是图案里编出的那串内容，不是页面打开后网站接下来又跳到哪里。',
      link: '与第五幕的同一关系：函数不必写成一个解析式，表、图、分段文字、二维码都可以给出对应；唯一输出是底线，多对一允许，一对多不允许。'
    }),
    w6: Object.freeze({
      label: '导航怎样测路',
      title: '地图上的弯道，怎样量成“3.2 公里”？',
      scene: '导航显示一条弯曲山路“全长 3.2 km”。地图并没有派一把软尺沿着弯道去量，而是把路线切成很多小段，用每一小段两端之间的直线长度来近似这一小段弯路；小段切得越细，折线总长通常越接近真实路长。',
      question: '为什么把路线切得越细，折线总长就越靠近实际路长？这个“无限接近”的过程，需要某一刀真的切到“没有长度”吗？',
      hint: '每一小段弯路，弯的长度与两端直线长度之间有一点差；段分得越短，这一点差越小。把这些小差加起来，就能观察总误差怎样变化：它不必在有限步里等于 0，却可以趋近于 0。',
      link: '与第六幕的同一关系：把“分割越来越细”的近似值排成一列，如果它们越来越靠近同一个数，这个数就是极限；极限看的是趋向，不要求某一步已经“到达”。'
    }),
    w7: Object.freeze({
      label: '手机充电',
      title: '手机从 1% 充到 100%，真的是一条直线吗？',
      scene: '睡前给手机充电，前半小时电量涨得很快，到了 80% 以后，屏幕上的“预计充满”突然往后推了。快充并不是全程一个功率：电量低时充得快，接近充满时为了保护电池会放慢速度，有些手机还会换一套充电策略。',
      question: '如果要写出一个“时间 → 电量”的函数来安排明早出门，你会先选哪些变量、怎样规定定义域？用一条直线够不够？又要拿什么去检验它？',
      hint: '可以分四步想：① 选变量 t（分钟）与 B（%），定定义域；② 先试最简单的模型，比如前快后慢的分段直线 B = f(t)；③ 记录几组实测数据，与模型对照，必要时调参数；④ 说明适用范围：边玩边充、天气太冷、不同充电器都会让模型失灵。',
      link: '与第七幕的同一关系：从现实问题出发，选变量、定定义域、写对应法则、检验并修正模型，最后还要回到现实说明模型的适用范围——公式不是答案的全部。'
    })
  });

  function esc(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function episodeNumber(wid) {
    return String(wid).replace(/^w/, '');
  }

  function buildEntry(wid, item) {
    const wrap = document.createElement('div');
    wrap.className = 'vn-today-entry';
    wrap.setAttribute('data-today-entry', '');
    wrap.innerHTML =
      `<button type="button" class="vn-today-open" data-today-open aria-haspopup="dialog" aria-expanded="false" aria-controls="${DIALOG_ID}">` +
        '<span class="vn-today-open-seal" aria-hidden="true">问</span>' +
        '<span class="vn-today-open-copy">' +
          '<span class="vn-today-open-kicker">今天的一问</span>' +
          `<span class="vn-today-open-label">${esc(item.label)}<span class="vn-today-open-opt">可选</span></span>` +
        '</span>' +
      '</button>';
    return wrap;
  }

  function buildDialog(wid, item) {
    const dialog = document.createElement('dialog');
    dialog.className = 'vn-today-dialog';
    dialog.id = DIALOG_ID;
    dialog.setAttribute('data-today-dialog', '');
    dialog.setAttribute('data-today-window', wid);
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'vn-today-title');
    dialog.setAttribute('aria-describedby', 'vn-today-scene');
    dialog.innerHTML =
      '<div class="vn-today-card">' +
        '<header class="vn-today-head">' +
          '<div class="vn-today-head-copy">' +
            '<p class="vn-today-kicker">' +
              '<span class="vn-today-kicker-chip">今天的一问</span>' +
              '<span class="vn-today-kicker-sep" aria-hidden="true">·</span>' +
              `<span>第 ${esc(episodeNumber(wid))} 幕 · ${esc(item.label)}</span>` +
            '</p>' +
            '<h2 id="vn-today-title" tabindex="-1">' + esc(item.title) + '</h2>' +
          '</div>' +
          '<button type="button" class="vn-today-x" data-today-close aria-label="关闭今天的一问">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
              '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
            '</svg>' +
          '</button>' +
        '</header>' +
        '<div class="vn-today-body">' +
          '<p class="vn-today-tag">今天也这样</p>' +
          '<p class="vn-today-scene" id="vn-today-scene">' + esc(item.scene) + '</p>' +
          '<div class="vn-today-question">' +
            '<span class="vn-today-q-mark" aria-hidden="true">?</span>' +
            '<div class="vn-today-question-copy">' +
              '<p class="vn-today-q-label">先想一想</p>' +
              '<p class="vn-today-question-text">' + esc(item.question) + '</p>' +
            '</div>' +
          '</div>' +
          '<details class="vn-today-hint">' +
            '<summary>卡住了？点开一条思考提示</summary>' +
            '<p>' + esc(item.hint) + '</p>' +
          '</details>' +
          '<div class="vn-today-link">' +
            '<span>回到这一幕</span>' +
            '<p>' + esc(item.link) + '</p>' +
          '</div>' +
        '</div>' +
        '<footer class="vn-today-foot">' +
          '<span>选读旁白 · 不记进度，也不写进证据册</span>' +
          '<button type="button" class="vn-today-back" data-today-close>收起，继续读故事</button>' +
        '</footer>' +
      '</div>';

    // 点击遮罩关闭；点击卡片内的关闭按钮关闭。其余点击一律留给内容本身（例如展开提示）。
    dialog.addEventListener('click', event => {
      if (event.target === dialog) { dialog.close(); return; }
      const closer = event.target && typeof event.target.closest === 'function'
        ? event.target.closest('[data-today-close]') : null;
      if (closer && dialog.contains(closer)) dialog.close();
    });
    // 浏览器原生的 Esc / cancel 会关闭对话框并触发 close；在这里同步 aria 状态并接回焦点。
    dialog.addEventListener('close', () => {
      const shell = dialog.closest('.vn-shell');
      const opener = shell ? shell.querySelector('[data-today-open]') : null;
      if (opener) opener.setAttribute('aria-expanded', 'false');
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    });
    return dialog;
  }

  /* 给一个已经挂载/即将重绘的 story root 加装入口。返回清理函数。 */
  function enhance(root) {
    if (!root || typeof MutationObserver !== 'function') return null;

    function ensure() {
      if (!root.isConnected) return;
      const shell = root.querySelector('.vn-shell');
      if (!shell) return;
      const wid = shell.getAttribute('data-story-window');
      const item = TODAY[wid];
      if (!item) return;

      const right = shell.querySelector('.vn-scene-right');
      if (right && !right.querySelector('[data-today-entry]')) right.appendChild(buildEntry(wid, item));
      if (!shell.querySelector('[data-today-dialog]')) shell.appendChild(buildDialog(wid, item));
    }

    function handleClick(event) {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') return;
      const opener = target.closest('[data-today-open]');
      if (!opener || !root.contains(opener)) return;
      const shell = opener.closest('.vn-shell');
      const dialog = shell ? shell.querySelector('[data-today-dialog]') : null;
      if (!dialog || dialog.open) return;
      if (typeof dialog.showModal !== 'function') return;

      opener.setAttribute('aria-expanded', 'true');
      try {
        dialog.showModal();
        // 打开后把焦点交给标题（tabindex="-1"），读屏先读情境，再 Tab 到提示或关闭按钮。
        const heading = dialog.querySelector('#vn-today-title');
        if (heading) heading.focus({ preventScroll: true });
      } catch (error) {
        opener.setAttribute('aria-expanded', 'false');
      }
    }

    const observer = new MutationObserver(ensure);
    observer.observe(root, { childList: true, subtree: true });
    root.addEventListener('click', handleClick);
    ensure();

    return function cleanup() {
      observer.disconnect();
      root.removeEventListener('click', handleClick);
    };
  }

  function install() {
    const app = window.FMStoryApp;
    if (!app || typeof app.mount !== 'function') return false;
    if (app.mount.__fmToday) return true;

    const originalMount = app.mount;
    const wrappedMount = function (root, options) {
      const handle = originalMount.call(this, root, options);
      let cleanup = null;
      try { cleanup = enhance(root); } catch (error) { cleanup = null; }
      if (cleanup && handle && typeof handle.destroy === 'function') {
        const originalDestroy = handle.destroy;
        handle.destroy = function () {
          const run = cleanup;
          cleanup = null;
          if (run) run();
          return originalDestroy.call(this);
        };
      }
      return handle;
    };
    wrappedMount.__fmToday = true;
    app.mount = wrappedMount;
    return true;
  }

  if (!install()) {
    // 正常加载顺序下 FMStoryApp 已存在；保留这个兜底，脚本被延迟加载时仍可挂上。
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', install, { once: true });
    }
  }

  // 只读的公开数据，方便本项目的验证脚本核对“七幕 × 三条路径”的文案一致性。
  window.FMStoryToday = Object.freeze({
    version: 1,
    windows: Object.freeze(Object.keys(TODAY)),
    content: TODAY
  });
})();
