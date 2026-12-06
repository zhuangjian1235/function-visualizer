import { describe, it, ok } from './harness.mjs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* 回归：mathjs 的 rationalize/simplify 在「多个 (x-a)^k 之和」上会组合爆炸，
   曾导致输入 8+10(x-1)+12(x-1)^2+6(x-1)^3+(x-1)^4 时页面卡死。
   这里用子进程 + 硬超时验证修复；若回归，测试失败而不是卡住整个测试进程。 */
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

function runInChild(body, timeoutMs) {
  const prelude = `
import { createRequire } from 'node:module';
import vm from 'node:vm';
import fs from 'node:fs';
const ROOT = ${JSON.stringify(ROOT)};
const require = createRequire(ROOT + '/package.json');
if (!globalThis.math) globalThis.math = require(ROOT + '/vendor/mathjs/math.js');
for (const f of ['00-util.js','10-frontend.js','11-math.js','20-render.js','21-render3d.js','22-touch.js','30-store.js','31-analysis.js','40-ui.js','99-main.js']) {
  vm.runInThisContext(fs.readFileSync(ROOT + '/src/' + f, 'utf8'), { filename: f });
}
`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', prelude + body], {
    cwd: ROOT, timeout: timeoutMs, encoding: 'utf8',
  });
  return { status: r.status, signal: r.signal, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
}

const HEAVY = '8+10(x-1)+12(x-1)^2+6(x-1)^3+(x-1)^4';

describe('符号运算规模保护 · 防卡死回归', () => {
  it('原报错输入的分析/求导/积分在 5 秒内全部完成', () => {
    const body = `
const SRC = 'f(x)=${HEAVY}';
const t0 = Date.now();
const built = FRONTEND.buildFn(FRONTEND.normalize(SRC), SRC);
const fn = built.fn;
const dom = MATH_.analyzeDomain(fn);
const dd = buildDerivation(fn, 'derivative', {});
const di = buildDerivation(fn, 'integral', {});
const ei = MATH_.explicitImplicit(fn);
console.log(JSON.stringify({ ms: Date.now() - t0, poles: dom.poles.length, hasTex: !!(ei && ei.tex), d: dd.conclusion.text, i: di.conclusion.text }));
`;
    const r = runInChild(body, 5000);
    ok(r.status === 0, '子进程应正常结束（signal=' + r.signal + ', err=' + r.err.slice(0, 300) + '）');
    const data = JSON.parse(r.out);
    ok(data.ms < 3000, '总耗时应 < 3000ms，实际 ' + data.ms + 'ms');
    ok(data.poles === 0, '多项式无极点');
    ok(data.hasTex, '应能生成隐式方程 TeX');
  });

  it('多项式和式求积结果正确（精确系数路径）', () => {
    const body = `
const node = math.parse('${HEAVY}');
const F = MATH_.integrate(node);
console.log(F ? F.tex : 'NULL');
`;
    const r = runInChild(body, 5000);
    ok(r.status === 0, '应正常结束: ' + r.err.slice(0, 200));
    ok(r.out.indexOf('x^{5}') >= 0, '应为五次多项式原函数: ' + r.out);
  });

  it('多项式展开为 x^4+2x^3+5（系数精确）', () => {
    const node = math.parse(HEAVY);
    const pc = MATH_.polyCoeffsExact(node);
    ok(pc && pc.length === 5, '应得到 5 个系数');
    const disp = pc.map(c => c.toDisplay()).join(',');
    ok(disp === '5,0,0,2,1', '系数应为 5,0,0,2,1，实际 ' + disp);
    const exp = MATH_.expandPolyNode(node);
    ok(exp && exp.toString().replace(/\s+/g, '').indexOf('x^4') >= 0, '展开式应含 x^4: ' + (exp && exp.toString()));
  });

  it('safeRationalize 超规模输入直接放弃（不卡）', () => {
    const node = math.parse('sin(x)+cos(x)+sin(x)^2+cos(x)^2+sin(2x)+cos(2x)+sin(x)^3');
    const t = Date.now();
    MATH_.safeRationalize(node, true);
    ok(Date.now() - t < 300, 'safeRationalize 应快速返回');
  });

  it('symbolicallyEqual 对多项式走系数比对（快速且正确）', () => {
    const a = math.parse(HEAVY);
    const b = math.parse('x^4+2x^3+5');
    const t = Date.now();
    ok(FRONTEND.symbolicallyEqual(a, b), '两者恒等，应判定相等');
    ok(Date.now() - t < 300, '应在 300ms 内完成，实际 ' + (Date.now() - t) + 'ms');
    ok(!FRONTEND.symbolicallyEqual(a, math.parse('x^4+2x^3+6')), '常数项不同应判定不等');
  });
});
