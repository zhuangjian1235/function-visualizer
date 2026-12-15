/* ============================================================
 * 99-main.js — 装配
 * ============================================================ */
'use strict';

function initApp() {
  const store = new Store();
  const canvas = document.querySelector('.canvas-host canvas');
  const plot = new Plot(canvas, store);
  const renderer3d = new Renderer3D(canvas, store);
  const ui = new UI(store, plot, renderer3d);

  function resize() {
    if (ui.mode === '3d') { renderer3d.resize(); renderer3d.render(); }
    else { plot.resize(); plot.render(); }
  }
  window.addEventListener('resize', resize);
  resize();
  ui.render();
  // 响应画布容器尺寸变化（变换条折叠、面板重排等），保证坐标系自适应填满
  if (window.ResizeObserver && canvas.parentElement) {
    new ResizeObserver(() => resize()).observe(canvas.parentElement);
  }

  // 自动适配
  setTimeout(() => { ui.autoFit(); }, 50);

  window.__app = { store, plot, renderer3d, ui };
  return { store, plot, renderer3d, ui };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
  else initApp();
}
