#!/usr/bin/env node
/* 把教学版「函数思想史稿」打包成一份可单独转发的 HTML。
 *
 * 与多文件版共用同一套源码：
 *   - 所有 CSS / JS 内联；页面底图、角色立绘、图标全部改成 data URI；
 *   - 原函数工具箱、完整版学习指南（PDF 与书页版 HTML）内嵌为离线资源；
 *   - 不修改打包源，本脚本只读取 function-manuscript/ 并写出一个 HTML。
 *
 * 用法：node tools/build-single.mjs [--out <输出文件>]
 * 默认输出在仓库根：函数思想史稿_单文件版_v<版本>.html
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PROJECT_ROOT, '..');
const INLINE_BG = /url\(\s*(["']?)(art\/[A-Za-z0-9_./-]+)\1\s*\)/g;
const STYLESHEET = /[ \t]*<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>\s*/g;
const SCRIPT = /[ \t]*<script\s+defer\s+src="([^"]+)"\s*><\/script>\s*/g;
const MIME = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

function readText(file) { return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); }
function dataUri(file, mime = MIME[path.extname(file).toLowerCase()]) {
  if (!mime) throw new Error('没有为内联资源指定类型：' + path.relative(PROJECT_ROOT, file));
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
}
function insideProject(relPath) {
  const full = path.resolve(PROJECT_ROOT, relPath);
  if (full !== PROJECT_ROOT && !full.startsWith(PROJECT_ROOT + path.sep)) throw new Error('拒绝读取工程之外的资源：' + relPath);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) throw new Error('缺少资源：' + relPath);
  return full;
}

function inlineCss(href) {
  const file = insideProject(href);
  let css = readText(file);
  const embedded = [];
  css = css.replace(INLINE_BG, (_match, _quote, rel) => {
    const svg = insideProject(rel);
    embedded.push(rel);
    return `url("${dataUri(svg, 'image/svg+xml')}")`;
  });
  if (/<\/style/i.test(css)) throw new Error(`CSS 中出现会提前闭合 <style> 的文本：${href}`);
  if (embedded.length) console.log(`  · ${href} ← ${embedded.length} 个本地画面`);
  return { text: css, embedded };
}

function bridgeScript() {
  return `(function () {
  'use strict';
  const files = window.FMInlineFiles || {};
  const bytesCache = new Map();

  function bytesFor(key) {
    if (bytesCache.has(key)) return bytesCache.get(key);
    const bin = atob(files[key].b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    bytesCache.set(key, bytes);
    return bytes;
  }

  function openInline(key) {
    const entry = files[key];
    if (!entry) return false;
    const bytes = bytesFor(key);
    if (entry.kind === 'pdf') {
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const w = window.open(url, '_blank');
      if (!w) location.href = url;
      return true;
    }
    const html = new TextDecoder('utf-8').decode(bytes);
    const w = window.open('', '_blank');
    if (!w) return false;
    w.document.open();
    w.document.write(html);
    w.document.close();
    return true;
  }

  // 多文件版里这两类链接分别指向同目录的 docs/ 与 toolbox.html。
  // 单文件版在捕获阶段换成本地解码的文档；带 data-guide-open 的按钮仍交给指南小窗自己的处理器。
  document.addEventListener('click', function (ev) {
    const target = ev.target instanceof Element ? ev.target.closest('a[href]') : null;
    if (!target || target.hasAttribute('data-guide-open')) return;
    const key = target.getAttribute('href');
    if (!Object.prototype.hasOwnProperty.call(files, key)) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    openInline(key);
  }, true);
})();`;
}

export function buildSingleFile({ outFile } = {}) {
  const content = readText(path.join(PROJECT_ROOT, 'js/content.js'));
  const version = /VERSION:\s*'([^']+)'/.exec(content)?.[1];
  if (!version) throw new Error('无法从 js/content.js 读取版本号');
  const target = outFile ? path.resolve(outFile) : path.join(REPO_ROOT, `函数思想史稿_单文件版_v${version}.html`);
  let html = readText(path.join(PROJECT_ROOT, 'index.html'));

  const styles = [...html.matchAll(STYLESHEET)].map(m => m[1]);
  const scripts = [...html.matchAll(SCRIPT)].map(m => m[1]);
  if (!styles.length || !scripts.length) throw new Error('index.html 中未识别到样式或脚本，拒绝生成空壳。');
  const embeddedBackgrounds = [];
  const inlineStyles = styles.map((href, i) => {
    const { text, embedded } = inlineCss(href);
    embeddedBackgrounds.push(...embedded);
    return `<style data-source="${href}" data-order="${i + 1}">\n${text}\n</style>`;
  }).join('\n');

  html = html.replace(STYLESHEET, '').replace('</head>', `${inlineStyles}\n</head>`);
  html = html.replace(/<link\s+rel="icon"[^>]*>/, `<link rel="icon" type="image/svg+xml" href="${dataUri(path.join(PROJECT_ROOT, 'assets/favicon.svg'), 'image/svg+xml')}">`);

  const assets = { characters: {} };
  for (const filename of fs.readdirSync(path.join(PROJECT_ROOT, 'art/characters')).filter(f => f.endsWith('.svg')).sort()) {
    assets.characters[filename.slice(0, -4)] = dataUri(path.join(PROJECT_ROOT, 'art/characters', filename), 'image/svg+xml');
  }

  const docs = [
    ['toolbox.html', 'html', 'text/html'],
    [`docs/function-learning-guide-v${version}.html`, 'html', 'text/html'],
    [`docs/function-learning-guide-v${version}.pdf`, 'pdf', 'application/pdf']
  ];
  const files = {};
  for (const [href, kind] of docs) files[href] = { kind, b64: fs.readFileSync(insideProject(href)).toString('base64') };

  if (/<\/script/i.test(scripts.map(f => readText(insideProject(f))).join('\n'))) throw new Error('源代码含 </script，内联会破坏 HTML。');
  html = html.replace(SCRIPT, '');
  let inlineScripts = '';
  for (const href of scripts) {
    const code = readText(insideProject(href)).replace(/<\/script/gi, '<\\/script');
    inlineScripts += `<script data-source="${href}">\n${code}\n</script>\n`;
  }

  const bundleHead = `<script id="fm-inline-assets">\nwindow.FMInlineAssets = ${JSON.stringify(assets)};\nwindow.FMInlineFiles = ${JSON.stringify(files)};\n</script>\n<script id="fm-inline-bridge">\n${bridgeScript()}\n</script>\n`;
  if (!html.includes('</body>')) throw new Error('index.html 缺少 </body>');
  html = html.replace('</body>', `${bundleHead}${inlineScripts}</body>`);
  // 单文件版不需要这几个部署细节：加一条来历注释，便于与多文件版区分。
  html = html.replace('<!doctype html>', `<!doctype html>\n<!-- 函数思想史稿 v${version} · 单文件版（由 function-manuscript/tools/build-single.mjs 生成） -->`);

  if (STYLESHEET.test(html) || SCRIPT.test(html)) throw new Error('仍有未内联的本地样式表或脚本。');
  if (/url\(\s*["']?art\//.test(html) || /src="art\//.test(html)) throw new Error('仍有本地画面或立绘路径。');
  if (/<script[^>]+\bsrc=/.test(html)) throw new Error('输出仍引用外部脚本。');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html, 'utf8');
  const sha = crypto.createHash('sha256').update(html).digest('hex');
  return { outFile: target, version, bytes: Buffer.byteLength(html), scripts: scripts.length, styles: styles.length, characters: Object.keys(assets.characters).length, embeddedBackgrounds: [...new Set(embeddedBackgrounds)], docs: Object.keys(files), sha256: sha };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outIndex = process.argv.indexOf('--out');
  const info = buildSingleFile(outIndex >= 0 ? { outFile: process.argv[outIndex + 1] } : {});
  console.log(`✓ 单文件版 v${info.version} 已生成：${info.outFile}`);
  console.log(`  ${(info.bytes / 1024 / 1024).toFixed(2)} MB · ${info.styles} 个样式表 · ${info.scripts} 个脚本 · ${info.characters} 个角色立绘 · ${info.embeddedBackgrounds.length} 张背景 · ${info.docs.length} 份内嵌文档`);
  console.log(`  SHA-256 ${info.sha256}`);
}
