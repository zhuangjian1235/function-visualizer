/* 《变化与对应》ARCS · Attention「先猜再看」。
   七幕各自的随讲动画前，放一个不计分的小预测：先带着猜测，再看动画怎样回答。
   预测只是可选的观察引子——没有对错反馈，不写入学习记录，也不阻止继续。
   已猜/已跳过的状态只保留在当前页面会话内，不持久化。 */
(function () {
  'use strict';

  const VERSION = 1;
  const NEUTRAL = '记下你的猜测了。带着它看下面的动画，看看实际会怎样——猜得不一样也没关系。';
  const SKIP_REPLY = '这次先不猜，直接看动画。';

  /* answer 只用于内容核对与测试，不参与界面反馈或学习记录。 */
  const ITEMS = {
    'w1-demo': {
      wid: 'w1',
      prompt: '把这些 (x，x²) 点连起来，你猜会是什么样子？',
      options: ['一条向上弯的曲线，x 越大升得越快', '一条直线，x 越大升得一样快', '一条先升后降的拱形'],
      answer: 0
    },
    'w2-demo': {
      wid: 'w2',
      prompt: 'h 从负数慢慢变到正数，抛物线 y＝(x−h)² 的顶点会怎样走？',
      options: ['沿 x 轴从左往右移，在 h 处停下', '沿 y 轴从下往上移', '一直留在原点不动，只是开口变宽窄'],
      answer: 0
    },
    'w3-demo': {
      wid: 'w3',
      prompt: '动画里 h 从 1.2 收到 0.05，你猜割线 PQ 会怎样动？',
      options: ['Q 沿曲线向 P 靠拢，割线越来越贴近 P 处的切线', 'Q 沿一条直线向 P 滑，割线始终和曲线重合', '割线绕 P 转成竖直线，斜率越来越大'],
      answer: 0
    },
    'w4-demo': {
      wid: 'w4',
      prompt: '探针 x 从 0 扫到 1，你猜弦上的亮点会怎样走？',
      options: ['先从 0 升到最高 1，再落回 0', '从 0 一路升到 1，然后停在半空'],
      answer: 0
    },
    'w5-demo': {
      wid: 'w5',
      prompt: '动画里 x 从 −2 走到 2，哪几支箭会落到同一个数上？',
      options: ['−2 和 2 都落到 4，−1 和 1 都落到 1', '−2 和 −1 都落到同一个数', '2 和 1 都落到 4'],
      answer: 0
    },
    'w6-demo': {
      wid: 'w6',
      prompt: 'h 从 1.1 缩到 0.1，左右两个探针会怎样靠近空心点？',
      options: ['横向和纵向都一起缩，两边同时贴近，空洞仍然空着', '只有左边探针在靠近，右边留在原地', '两个探针先靠近，再越过空心点跑到另一边'],
      answer: 0
    },
    'w7-demo-h1': {
      wid: 'w7', tracks: ['h1'],
      prompt: 'x 从 0.5 走到 5.5，面积 A＝x(12−2x) 会怎样变？',
      options: ['先变大，到 x＝3 时最大，再变小', '一直变大，x 越大面积越大', '一直不变，因为栅栏总长固定'],
      answer: 0
    },
    'w7-demo-review': {
      wid: 'w7', tracks: ['review'],
      prompt: '时间 t 走到 30，你猜此时的切线斜率会变成什么样？',
      options: ['还是负数，但比 t＝10 时的 −2.16 更接近 0', '还是负数，但比 −2.16 更小、更陡', '正好等于 0，切线变成水平线'],
      answer: 0
    },
    'w7-demo-uni': {
      wid: 'w7', tracks: ['uni'],
      prompt: '浓度曲线先升后降，你猜峰值附近的切线会怎样？',
      options: ['在最高点变水平，导数为 0', '在最高点导数已经是负的，因为马上要下降', '在最高点导数最大，切线最陡'],
      answer: 0
    }
  };

  const state = new Map();
  function keyOf(wid, demoId, trackId) { return trackId + ':' + wid + ':' + demoId; }
  function allowed(item, trackId) { return !item.tracks || item.tracks.includes(trackId); }

  function forDemo(wid, demoId, trackId) {
    const item = ITEMS[demoId];
    if (!item || item.wid !== wid || !allowed(item, trackId)) return null;
    return item;
  }
  function getState(wid, demoId, trackId) {
    return state.get(keyOf(wid, demoId, trackId)) || null;
  }
  function resolve(wid, demoId, trackId, choice) {
    const item = forDemo(wid, demoId, trackId);
    if (!item) return null;
    const picked = Number.isInteger(choice) && choice >= 0 && choice < item.options.length ? choice : null;
    const record = Object.freeze({ choice: picked, skipped: picked === null });
    state.set(keyOf(wid, demoId, trackId), record);
    return record;
  }
  function reset() { state.clear(); }
  function list(trackId) {
    return Object.keys(ITEMS).map(demoId => Object.assign({ demoId }, ITEMS[demoId])).filter(item => allowed(item, trackId));
  }

  window.FMStoryPredict = {
    version: VERSION,
    NEUTRAL: NEUTRAL,
    SKIP_REPLY: SKIP_REPLY,
    forDemo: forDemo,
    getState: getState,
    resolve: resolve,
    reset: reset,
    list: list
  };
})();
