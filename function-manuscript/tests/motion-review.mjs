import fs from 'node:fs';
import path from 'node:path';
import { startStaticServer, launchBrowser, ROOT } from './browser-harness.mjs';

const OUT = path.join(ROOT, 'screenshots', 'motion-review');
fs.mkdirSync(OUT, { recursive: true });
const sets = {
  'w1-square': [0, 800, 2450, 3900, 6500],
  'w2-shift': [0, 700, 1850, 3000, 4100, 6500],
  'w3-secant': [0, 900, 2800, 5000, 6200, 7600],
  'w4-string': [0, 320, 800, 1700, 3300, 5600],
  'w5-square': [0, 500, 1300, 2800, 4200, 5600, 7600],
  'w6-hole': [0, 900, 2100, 4800, 7000],
  'w7-garden': [0, 700, 1800, 3200, 4500, 7200],
  'w7-tea': [0, 1200, 2400, 5500, 8000, 9500],
  'w7-drug': [0, 800, 2200, 3500, 5500, 8800]
};
const { server, url } = await startStaticServer();
const b = await launchBrowser();
try {
  await b.viewport(1420, 1000);
  for (const [key, times] of Object.entries(sets)) {
    await b.goto(url + 'tests/motion-review.html?key=' + encodeURIComponent(key) + '&cols=3&times=' + times.join(','));
    await b.sleep(300);
    await b.screenshot(path.join(OUT, key + '.png'), { fullPage: true });
    const info = JSON.parse(await b.evaluate(`JSON.stringify({n:document.querySelectorAll('.review-card').length,width:document.documentElement.scrollWidth,inner:innerWidth})`));
    console.log(key, times.length, 'frames', 'width', info.width, '/', info.inner);
  }
  if (b.errors.length) console.log('ERRORS', JSON.stringify(b.errors, null, 2));
  else console.log('NO BROWSER ERRORS');
} finally { await b.close(); server.close(); }
