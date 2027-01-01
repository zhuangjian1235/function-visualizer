// ARCS · Confidence + Satisfaction：回望区的可选自评与反思支架（真实浏览器验收）
import path from 'node:path';
import { ROOT, startStaticServer, launchBrowser } from './browser-harness.mjs';

let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (detail ? ' :: ' + detail : '')); }
}

const REFL_TEXT = '把过程说清楚：先看变化，再说理由。';
const LEVELS = [
  { id: 'stuck', label: '还卡着' },
  { id: 'follow', label: '能跟下来' },
  { id: 'explain', label: '能自己解释' },
  { id: 'teach', label: '能教别人' }
];
const KEY = 'h1:w2:reflection';

const { server, url } = await startStaticServer();
const b = await launchBrowser();

try {
  const json = async expression => JSON.parse(await b.evaluate(`JSON.stringify(${expression})`));
  const reload = async () => {
    const loaded = b.cdp.once('Page.loadEventFired');
    await b.cdp.send('Page.reload', { ignoreCache: true });
    await loaded;
    await b.sleep(520);
  };
  const waitFor = async (expression, timeout = 3500) => {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (await b.evaluate(`!!(${expression})`)) return true;
      await b.sleep(90);
    }
    return false;
  };
  const openWorkshop = async () => {
    await b.evaluate(`(()=>{const d=document.querySelector('[data-workshop]');if(d && !d.open)d.querySelector(':scope > summary').click();})()`);
    await waitFor(`document.querySelector('[data-reflection]')`);
    await b.sleep(420);
  };
  const pointAt = async selector => {
    await b.evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(el)el.scrollIntoView({block:'center',behavior:'instant'});})()`);
    await b.sleep(180);
    return json(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)return null;const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  };
  const clickSelector = async selector => {
    const p = await pointAt(selector);
    if (!p) throw new Error('找不到可点击元素：' + selector);
    await b.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await b.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await b.sleep(260);
  };
  const selfUi = async () => json(`(()=>{
    const box=document.querySelector('[data-reflection-selfcheck]');
    if(!box) return null;
    const radios=[...box.querySelectorAll('input[type="radio"]')];
    const fieldset=box.querySelector('fieldset');
    const legend=box.querySelector('legend');
    const note=box.querySelector('.selfcheck-note');
    const clear=box.querySelector('[data-selfcheck-clear]');
    const status=box.querySelector('[data-selfcheck-status]');
    const checked=radios.find(r=>r.checked);
    const scaffold=document.querySelector('[data-reflection-scaffold]');
    return {
      hasBox:true, fieldsetTag:fieldset?.tagName||'', hasLegend:!!fieldset?.querySelector(':scope > legend'),
      legend:legend?.textContent.trim()||'',
      radioCount:radios.length,
      values:radios.map(r=>r.value), names:[...new Set(radios.map(r=>r.name))],
      labelTexts:radios.map(r=>r.closest('label')?.innerText.trim()||''),
      descriptions:radios.map(r=>r.closest('label')?.querySelector('small')?.textContent.trim()||''),
      checked:checked?checked.value:null,
      note:note?.textContent.trim()||'',
      describedBy:fieldset?.getAttribute('aria-describedby')||'',
      describedByText:(fieldset?.getAttribute('aria-describedby')||'').split(/\\s+/).map(id=>document.getElementById(id)?.textContent.trim()||'')[0]||'',
      clearDisabled:clear?.disabled ?? null,
      statusRole:status?.getAttribute('role')||'',
      statusLive:status?.getAttribute('aria-live')||'',
      status:status?.textContent.trim()||'',
      hasScaffold:!!scaffold, scaffoldOpen:scaffold?scaffold.open:null,
      scaffoldSummary:scaffold?.querySelector(':scope > summary')?.innerText.trim()||'',
      scaffoldSteps:[...document.querySelectorAll('[data-reflection-scaffold] .scaffold-steps li')].map(li=>li.innerText.trim()),
      scaffoldPrompts:[...document.querySelectorAll('[data-reflection-scaffold] .scaffold-prompts')].map(p=>p.innerText.trim()),
      scaffoldNote:document.querySelector('[data-reflection-scaffold] .scaffold-note')?.innerText.trim()||'',
      scaffoldInputs:document.querySelectorAll('[data-reflection-scaffold] input,[data-reflection-scaffold] textarea,[data-reflection-scaffold] button').length
    };
  })()`);
  const progressSnapshot = async () => b.evaluate(`JSON.stringify((()=>{const r=FMStore.get();return {
    started:r.started,trackId:r.trackId,responses:r.responses,story:r.story,predictions:r.predictions,assessments:r.assessments,labs:r.labs,
    storyStep:document.querySelector('[data-story-step]')?.dataset.storyStep||null,
    beat:document.querySelector('.vn-count')?.textContent||'',
    mastery:document.querySelector('[data-window-mastery]')?.textContent||'',
    core:document.querySelector('[data-core-progress]')?.textContent||''
  };})())`);
  const recordWithoutSelf = async () => b.evaluate(`JSON.stringify((()=>{const r=JSON.parse(JSON.stringify(FMStore.get()));delete r.updatedAt;delete r.reflectionSelfChecks;return r;})())`);

  console.log('\n[1] 进入某一幕并写下反思（先不选自评）');
  await b.viewport(1440, 1000);
  await b.goto(url);
  await b.evaluate('localStorage.clear()');
  await b.goto(url);
  await b.sleep(250);
  await b.evaluate(`document.querySelector('[data-select-track="h1"]').click()`);
  await waitFor(`location.hash==='#/window/w1'`);
  await b.sleep(350);
  await b.evaluate(`location.hash='#/window/w2'`);
  await waitFor(`document.querySelector('[data-story-step]')`);
  await b.sleep(450);
  await openWorkshop();
  const blank = await selfUi();
  check('工坊打开后出现四档自评区', !!blank && blank.radioCount === 4, JSON.stringify(blank && { radios: blank.radioCount }));
  check('反思原文可写、回望区仍在', await b.evaluate(`!!document.querySelector('[data-reflection]')`));
  await b.evaluate(`document.querySelector('[data-reflection]').focus()`);
  await b.cdp.send('Input.insertText', { text: REFL_TEXT });
  await waitFor(`FMStore.get().reflections[${JSON.stringify(KEY)}]===${JSON.stringify(REFL_TEXT)}`);
  await b.sleep(200);
  const typed = await json(`(()=>{const r=FMStore.get();return {text:r.reflections[${JSON.stringify(KEY)}]||'',self:r.reflectionSelfChecks||{},textarea:document.querySelector('[data-reflection]').value};})()`);
  check('不选自评也能写反思并保存到 FMStore', typed.text === REFL_TEXT && typed.textarea === REFL_TEXT, JSON.stringify(typed));
  check('未选择时记录中没有任何自评值', Object.keys(typed.self).length === 0, JSON.stringify(typed.self));

  console.log('\n[2] 未选择时不阻断旧导航与进度');
  const beforeNav = await progressSnapshot();
  await clickSelector('.window-pager .next');
  await waitFor(`location.hash==='#/window/w3'`);
  await b.sleep(350);
  const navHash = await b.evaluate('location.hash');
  await b.evaluate(`location.hash='#/window/w2'`);
  await waitFor(`location.hash==='#/window/w2' && !!document.querySelector('[data-story-step]')`);
  await b.sleep(420);
  await openWorkshop();
  const backText = await b.evaluate(`document.querySelector('[data-reflection]').value`);
  check('不选自评仍可进入下一幕再回来', navHash === '#/window/w3' && backText === REFL_TEXT, JSON.stringify({ navHash, backText }));
  const afterNav = await progressSnapshot();
  check('未选择时导航不改动进度、掌握与拍数', afterNav === beforeNav, `\nbefore=${beforeNav}\nafter=${afterNav}`);

  console.log('\n[3] 支架与四档自评的语义、文案和初始状态');
  const ui = await selfUi();
  check('自评是 fieldset + legend 的原生单选组', ui.fieldsetTag === 'FIELDSET' && ui.hasLegend && ui.radioCount === 4 && ui.names.length === 1 && ui.names[0] === 'selfcheck-w2', JSON.stringify({ tag: ui.fieldsetTag, names: ui.names }));
  check('四档依次为 还卡着 / 能跟下来 / 能自己解释 / 能教别人', JSON.stringify(ui.values) === JSON.stringify(LEVELS.map(l => l.id)) && LEVELS.every((l, i) => ui.labelTexts[i].includes(l.label) && ui.descriptions[i].length > 0), JSON.stringify(ui.labelTexts));
  check('初始未选中、清空按钮禁用、状态为空', ui.checked === null && ui.clearDisabled === true && ui.status === '', JSON.stringify({ checked: ui.checked, disabled: ui.clearDisabled, status: ui.status }));
  check('标题为“我现在能做到”，说明不算分、不计入掌握、不选也可以', ui.legend.includes('我现在能做到') && ui.legend.includes('可选') && ui.note.includes('不算分') && ui.note.includes('不计入掌握') && ui.note.includes('不选也可以'), ui.legend + ' | ' + ui.note);
  check('说明通过 aria-describedby 关联到单选组', ui.describedBy.includes('selfcheck-note-w2') && ui.describedByText === ui.note, ui.describedByText);
  check('状态区为 aria-live 的 role=status', ui.statusRole === 'status' && ui.statusLive === 'polite', JSON.stringify({ role: ui.statusRole, live: ui.statusLive }));
  check('反思支架默认折叠、无任何会保存答案的控件', ui.hasScaffold && ui.scaffoldOpen === false && ui.scaffoldInputs === 0, JSON.stringify({ open: ui.scaffoldOpen, inputs: ui.scaffoldInputs }));
  check('折叠摘要预告三步', ui.scaffoldSummary.includes('只说答案 → 能说过程 → 能说出理由和边界'), ui.scaffoldSummary);
  await clickSelector('[data-reflection-scaffold] > summary');
  const uiOpen = await selfUi();
  check('展开支架后可见三步与两句提示问题',
    uiOpen.scaffoldOpen === true && uiOpen.scaffoldSteps.length === 3 &&
    ['只说答案', '能说过程', '能说出理由和边界'].every((t, i) => uiOpen.scaffoldSteps[i].includes(t)) &&
    uiOpen.scaffoldPrompts.length === 1 &&
    (uiOpen.scaffoldPrompts[0].match(/？/g) || []).length === 2 &&
    uiOpen.scaffoldPrompts[0].includes('哪一处改变了你原来的想法') && uiOpen.scaffoldPrompts[0].includes('换一个参数或条件，结论还成立吗') &&
    uiOpen.scaffoldNote.includes('不会保存'),
    JSON.stringify({ steps: uiOpen.scaffoldSteps, prompts: uiOpen.scaffoldPrompts, note: uiOpen.scaffoldNote }));

  console.log('\n[4] 真实交互：鼠标 / 键盘方向键 / 改选 / 清空');
  const beforeSelf = await progressSnapshot();
  const beforeRecord = await recordWithoutSelf();
  await clickSelector('[data-reflection-selfcheck] label.selfcheck-option:has(input[value="stuck"])');
  const afterStuck = await json(`(()=>{const r=FMStore.get();return {store:r.reflectionSelfChecks[${JSON.stringify(KEY)}]||null,checked:document.querySelector('[data-reflection-selfcheck] input:checked')?.value||null,status:document.querySelector('[data-selfcheck-status]').textContent,disabled:document.querySelector('[data-selfcheck-clear]').disabled,disk:JSON.parse(localStorage.getItem(FMStore.KEY)||'{}').reflectionSelfChecks?.[${JSON.stringify(KEY)}]||null};})()`);
  check('鼠标选“还卡着”后立即写入 FMStore 与 localStorage', afterStuck.store === 'stuck' && afterStuck.disk === 'stuck' && afterStuck.checked === 'stuck' && afterStuck.status.includes('已记下：还卡着'), JSON.stringify(afterStuck));
  check('选择后清空按钮启用、状态区说明不算分', afterStuck.disabled === false && afterStuck.status.includes('不算分') && afterStuck.status.includes('不计入掌握'), afterStuck.status);
  await b.evaluate(`document.querySelector('[data-reflection-selfcheck] input[value="stuck"]').focus()`);
  const focused = await b.evaluate(`document.activeElement?.value || ''`);
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 });
  await b.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 });
  await b.sleep(280);
  const afterKey = await json(`(()=>{const r=FMStore.get();return {focused:${JSON.stringify(focused)},store:r.reflectionSelfChecks[${JSON.stringify(KEY)}]||null,checked:document.querySelector('[data-reflection-selfcheck] input:checked')?.value||null,status:document.querySelector('[data-selfcheck-status]').textContent};})()`);
  check('键盘方向键可在单选组内改选到“能跟下来”并保存', afterKey.focused === 'stuck' && afterKey.store === 'follow' && afterKey.checked === 'follow' && afterKey.status.includes('已记下：能跟下来'), JSON.stringify(afterKey));
  await clickSelector('[data-selfcheck-clear]');
  const afterClear = await json(`(()=>{const r=FMStore.get();return {hasKey:Object.prototype.hasOwnProperty.call(r.reflectionSelfChecks,${JSON.stringify(KEY)}),checked:document.querySelector('[data-reflection-selfcheck] input:checked')?.value||null,status:document.querySelector('[data-selfcheck-status]').textContent,disabled:document.querySelector('[data-selfcheck-clear]').disabled,refl:r.reflections[${JSON.stringify(KEY)}]||'',text:document.querySelector('[data-reflection]').value};})()`);
  check('清空只移除自评，反思原文保持不变', afterClear.hasKey === false && afterClear.checked === null && afterClear.disabled === true && afterClear.refl === REFL_TEXT && afterClear.text === REFL_TEXT && afterClear.status.includes('反思仍在'), JSON.stringify(afterClear));
  await clickSelector('[data-reflection-selfcheck] input[value="teach"]');
  const afterTeach = await b.evaluate(`FMStore.get().reflectionSelfChecks[${JSON.stringify(KEY)}] || null`);
  await clickSelector('[data-reflection-selfcheck] label.selfcheck-option:has(input[value="explain"])');
  const afterExplain = await json(`(()=>{const r=FMStore.get();return {store:r.reflectionSelfChecks[${JSON.stringify(KEY)}]||null,checked:document.querySelector('[data-reflection-selfcheck] input:checked')?.value||null,status:document.querySelector('[data-selfcheck-status]').textContent,textarea:document.querySelector('[data-reflection]').value};})()`);
  check('可以改选，最终停在“能自己解释”且只保留一个值', afterTeach === 'teach' && afterExplain.store === 'explain' && afterExplain.checked === 'explain' && afterExplain.status.includes('已记下：能自己解释'), JSON.stringify({ afterTeach, afterExplain }));
  check('选择自评不改变反思原文', afterExplain.textarea === REFL_TEXT);
  const afterSelf = await progressSnapshot();
  const afterRecord = await recordWithoutSelf();
  check('选择自评不改动进度/掌握/拍数（记录中除新字段外完全一致）', afterSelf === beforeSelf && afterRecord === beforeRecord, `\nprogress before=${beforeSelf}\nprogress after=${afterSelf}`);

  console.log('\n[5] 截图：桌面 / 深色证据册');
  await b.evaluate(`(()=>{const el=document.querySelector('.reflection-box');const y=el.getBoundingClientRect().top+window.scrollY-180;window.scrollTo({top:y,behavior:'instant'});})()`);
  await b.sleep(450);
  await b.screenshot(path.join(ROOT, 'screenshots', 'arcs', 'reflection.png'), { viewportOnly: true });
  check('桌面截图已写入 screenshots/arcs/reflection.png', true);

  console.log('\n[6] 刷新后保持，且进度/拍数不变');
  const beforeReload = await progressSnapshot();
  await reload();
  await waitFor(`!!document.querySelector('[data-story-step]')`);
  await b.sleep(350);
  await openWorkshop();
  const afterReloadUi = await selfUi();
  const afterReload = await json(`(()=>{const r=FMStore.get();return {store:r.reflectionSelfChecks[${JSON.stringify(KEY)}]||null,text:document.querySelector('[data-reflection]').value,textarea:r.reflections[${JSON.stringify(KEY)}]||''};})()`);
  check('刷新后自评仍选中“能自己解释”、反思原文仍在', afterReload.store === 'explain' && afterReloadUi.checked === 'explain' && afterReloadUi.clearDisabled === false && afterReload.text === REFL_TEXT && afterReload.textarea === REFL_TEXT, JSON.stringify({ afterReload, checked: afterReloadUi.checked }));
  const afterReloadProgress = await progressSnapshot();
  check('刷新后进度、掌握与拍数不变', afterReloadProgress === beforeReload, `\nbefore=${beforeReload}\nafter=${afterReloadProgress}`);

  console.log('\n[7] 证据册：反思原文旁显示所选水平（深色主题）');
  await b.evaluate(`location.hash='#/report'`);
  await waitFor(`document.querySelector('.report-page')`);
  await b.sleep(450);
  const report = await json(`(()=>{
    const entry=document.querySelector('.reflection-entry[data-reflection-entry="w2"]');
    const self=entry?.querySelector('.refl-selfcheck');
    const b=self?.querySelector('b');
    const tag=self?.querySelector('.refl-selfcheck-tag');
    const note=document.querySelector('.report-page')?.innerText.includes('自评只是给自己的路标，不算分、不计入掌握')||false;
    const sec=document.querySelector('.report-page')?.innerText.includes('反思原文')||false;
    const dark=document.querySelector('.report-page');
    return {
      entry:!!entry, selfText:self?self.innerText.trim():'', level:b?.textContent.trim()||'', desc:self?.querySelector('small')?.textContent.trim()||'',
      quote:entry?.querySelector('blockquote')?.textContent.trim()||'', tag:tag?.textContent.trim()||'',
      bColor:b?getComputedStyle(b).color:'', tagColor:tag?getComputedStyle(tag).color:'', tagBg:tag?getComputedStyle(tag).backgroundColor:'',
      pageColor:dark?getComputedStyle(dark).color:'', note, sec,
      evidenceSelfMarkers:document.querySelectorAll('.evidence-refl .refl-dot.is-self').length
    };
  })()`);
  check('证据册 E 段出现第 2 幕的反思原文与所选水平', report.entry && report.quote === REFL_TEXT && report.level === '能自己解释' && report.selfText.includes('我现在能做到') && report.desc.includes('不算分，不计入掌握') && report.tag === '我的自评', JSON.stringify(report));
  check('证据册说明写明自评不算分、不计入掌握', report.note === true && report.sec === true);
  check('报告页保持深色主题，自评文字使用金色高亮而非普通段落色', report.bColor === 'rgb(255, 213, 139)' && report.tagColor === 'rgb(240, 183, 93)' && report.pageColor !== report.bColor, JSON.stringify({ bColor: report.bColor, tagColor: report.tagColor, pageColor: report.pageColor }));
  await b.evaluate(`document.querySelector('.reflection-entry[data-reflection-entry="w2"]').scrollIntoView({block:'center',behavior:'instant'})`);
  await b.sleep(420);
  await b.screenshot(path.join(ROOT, 'screenshots', 'arcs', 'report-reflection.png'), { viewportOnly: true });

  console.log('\n[8] 390px 移动端无横向溢出');
  await b.viewport(390, 844);
  await b.sleep(300);
  await b.evaluate(`window.scrollTo({top:0,behavior:'instant'})`);
  const measure = async () => json(`(()=>{
    const de=document.documentElement;
    const boxes=[...document.querySelectorAll('.reflection-box,.reflection-scaffold,.reflection-selfcheck,.selfcheck-option,.refl-selfcheck,.reflection-entry')].map(el=>{const r=el.getBoundingClientRect();return {cls:String(el.className||el.tagName).slice(0,40),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width)};});
    return {vw:innerWidth,docW:de.scrollWidth,bodyW:document.body.scrollWidth,boxes};
  })()`);
  const reportMobile = await measure();
  check('390px 证据册无横向溢出，自评条目在视口内', reportMobile.vw === 390 && reportMobile.docW <= 390 && reportMobile.bodyW <= 390 && reportMobile.boxes.every(box => box.left >= -1 && box.right <= 391), JSON.stringify(reportMobile));
  const evidenceScroll = await json(`(()=>{const el=document.querySelector('.evidence-scroll');if(!el)return null;const r=el.getBoundingClientRect();return {role:el.getAttribute('role')||'',label:el.getAttribute('aria-label')||'',tabindex:el.getAttribute('tabindex')||'',overflowX:getComputedStyle(el).overflowX,clientW:el.clientWidth,scrollW:el.scrollWidth,left:Math.round(r.left),right:Math.round(r.right)};})()`);
  check('390px 证据册 B 段总览可见区域不超出视口，如内容溢出则为可聚焦的横向滚动区', evidenceScroll && evidenceScroll.role === 'region' && evidenceScroll.label === '七幕情景与工坊证据总览' && evidenceScroll.tabindex === '0' && evidenceScroll.scrollW >= evidenceScroll.clientW && (evidenceScroll.scrollW === evidenceScroll.clientW || evidenceScroll.overflowX === 'auto') && evidenceScroll.left >= 0 && evidenceScroll.right <= 390, JSON.stringify(evidenceScroll));
  await b.evaluate(`location.hash='#/window/w2'`);
  await waitFor(`document.querySelector('[data-story-step]')`);
  await b.sleep(420);
  await openWorkshop();
  if (!(await b.evaluate(`!!document.querySelector('[data-reflection-scaffold]')?.open`))) await clickSelector('[data-reflection-scaffold] > summary');
  await b.sleep(250);
  const winMobile = await measure();
  const cols = await json(`(()=>{const box=document.querySelector('.selfcheck-options');const st=getComputedStyle(box);return {cols:st.gridTemplateColumns.split(' ').length,checked:document.querySelector('[data-reflection-selfcheck] input:checked')?.value||null,overflowing:[...document.querySelectorAll('.selfcheck-option')].filter(el=>el.scrollWidth>el.clientWidth+1).length};})()`);
  check('390px 回望区无横向溢出，四档在窄屏排成两列', winMobile.vw === 390 && winMobile.docW <= 390 && winMobile.bodyW <= 390 && winMobile.boxes.length > 0 && winMobile.boxes.every(box => box.left >= -1 && box.right <= 391) && cols.cols === 2 && cols.overflowing === 0, JSON.stringify({ winMobile, cols }));
  check('移动端仍保持所选自评', cols.checked === 'explain');
  await b.evaluate(`(()=>{const el=document.querySelector('[data-reflection-selfcheck]');const y=el.getBoundingClientRect().top+window.scrollY-90;window.scrollTo({top:y,behavior:'instant'});})()`);
  await b.sleep(450);
  await b.screenshot(path.join(ROOT, 'screenshots', 'arcs', 'reflection-mobile.png'), { viewportOnly: true });
  await b.viewport(1440, 1000);
  await b.sleep(300);

  console.log('\n[9] 导出 / 重置 / 导入');
  await b.evaluate(`FMStore.update(r=>{r.prefs.reduceMotion=true;});`);
  await b.sleep(220);
  const exported = await b.evaluate('FMStore.exportText()');
  const exportedObj = JSON.parse(exported);
  check('导出 JSON 含新字段且值为白名单内的所选档', exportedObj.reflectionSelfChecks && exportedObj.reflectionSelfChecks[KEY] === 'explain' && exportedObj.reflections[KEY] === REFL_TEXT, JSON.stringify(exportedObj.reflectionSelfChecks));
  const resetTarget = await json(`(()=>{const el=document.querySelector('header [data-reset-progress]');return {exists:!!el,disabled:el?el.disabled:null};})()`);
  await b.evaluate(`window.confirm=()=>true`);
  await b.evaluate(`document.querySelector('header [data-reset-progress]').click()`);
  await b.sleep(550);
  const afterReset = await json(`(()=>{const r=FMStore.get();return {hash:location.hash,started:r.started,trackId:r.trackId,currentWindowId:r.currentWindowId,story:Object.keys(r.story).length,responses:Object.keys(r.responses).length,reflections:Object.keys(r.reflections).length,selfChecks:Object.keys(r.reflectionSelfChecks).length,notes:r.notes,prefs:r.prefs,bodyReduce:document.body.classList.contains('reduce-motion'),home:document.body.classList.contains('route-home'),toast:document.getElementById('fm-toast')?.textContent||''};})()`);
  check('重置按钮此前可用', resetTarget.exists && resetTarget.disabled === false, JSON.stringify(resetTarget));
  check('重置清空自评等学习数据、回到封面并保留阅读偏好', afterReset.hash === '#/' && afterReset.started === false && afterReset.trackId === 'h1' && afterReset.story === 0 && afterReset.responses === 0 && afterReset.reflections === 0 && afterReset.selfChecks === 0 && afterReset.notes === '' && afterReset.prefs.reduceMotion === true && afterReset.bodyReduce === true && afterReset.home === true && afterReset.toast.includes('学习进度已重置'), JSON.stringify(afterReset));
  await b.evaluate(`FMStore.importText(${JSON.stringify(exported)});`);
  await b.sleep(250);
  const afterImport = await json(`(()=>{const r=FMStore.get();return {self:r.reflectionSelfChecks[${JSON.stringify(KEY)}]||null,text:r.reflections[${JSON.stringify(KEY)}]||'',prefs:r.prefs,started:r.started,trackId:r.trackId};})()`);
  check('重新导入导出文件后自评、原文与偏好都恢复', afterImport.self === 'explain' && afterImport.text === REFL_TEXT && afterImport.prefs.reduceMotion === true && afterImport.started === true && afterImport.trackId === 'h1', JSON.stringify(afterImport));
  await b.evaluate(`location.hash='#/window/w2'`);
  await waitFor(`document.querySelector('[data-story-step]')`);
  await b.sleep(420);
  await openWorkshop();
  const uiRestored = await selfUi();
  const textRestored = await b.evaluate(`document.querySelector('[data-reflection]').value`);
  check('导入后工坊里恢复选中“能自己解释”与反思原文', uiRestored.checked === 'explain' && uiRestored.clearDisabled === false && textRestored === REFL_TEXT, JSON.stringify({ checked: uiRestored.checked, disabled: uiRestored.clearDisabled, text: textRestored }));

  console.log('\n[10] 旧记录兼容与非法自评清洗');
  const schema = await b.evaluate(`FMStore.defaultRecord().schema`);
  const legacyRaw = {
    schema, trackId: 'h1', currentWindowId: 'w2', started: true,
    reflections: { 'h1:w2:reflection': '旧记录的反思' },
    prefs: { reduceMotion: true, dyslexic: true },
    story: { 'h1:w2': { flowVersion: 4, step: 2, done: false, choices: {}, demos: {}, completedAt: null } },
    responses: {}
  };
  await b.evaluate(`FMStore.importText(${JSON.stringify(JSON.stringify(legacyRaw))});`);
  await b.sleep(200);
  const legacy = await json(`(()=>{const r=FMStore.get();return {hasField:Object.prototype.hasOwnProperty.call(r,'reflectionSelfChecks'),self:r.reflectionSelfChecks,text:r.reflections[${JSON.stringify(KEY)}]||'',prefs:r.prefs,started:r.started,flow:r.story['h1:w2']?.flowVersion??null};})()`);
  check('旧记录（无新字段）导入后自动补为空对象，其余数据不丢', legacy.hasField === true && JSON.stringify(legacy.self) === '{}' && legacy.text === '旧记录的反思' && legacy.prefs.reduceMotion === true && legacy.prefs.dyslexic === true && legacy.started === true && legacy.flow === 4, JSON.stringify(legacy));
  await b.evaluate(`location.hash='#/report'`);
  await waitFor(`document.querySelector('.report-page')`);
  await b.sleep(400);
  const legacyReport = await json(`(()=>{const entry=document.querySelector('.reflection-entry[data-reflection-entry="w2"]');return {entry:!!entry,quote:entry?.querySelector('blockquote')?.textContent.trim()||'',hasSelf:!!entry?.querySelector('.refl-selfcheck'),hasEmpty:!!document.querySelector('.report-page .empty-state')};})()`);
  check('旧记录在证据册保持原有展示：只有原文、没有自评标签', legacyReport.entry && legacyReport.quote === '旧记录的反思' && legacyReport.hasSelf === false && legacyReport.hasEmpty === false, JSON.stringify(legacyReport));
  await b.evaluate(`location.hash='#/window/w2'`);
  await waitFor(`document.querySelector('[data-story-step]')`);
  await b.sleep(400);
  await openWorkshop();
  const legacyUi = await selfUi();
  const legacyText = await b.evaluate(`document.querySelector('[data-reflection]').value`);
  check('旧记录回到工坊：原文在、无自评选中、清空按钮禁用', legacyText === '旧记录的反思' && legacyUi.checked === null && legacyUi.clearDisabled === true, JSON.stringify({ legacyText, checked: legacyUi.checked, disabled: legacyUi.clearDisabled }));

  const dirtyRaw = {
    schema, trackId: 'h1', currentWindowId: 'w4', started: true,
    reflections: { 'h1:w4:reflection': '保留的原文' },
    prefs: { dyslexic: true },
    story: { 'h1:w4': { flowVersion: 4, step: 1, done: false, choices: {}, demos: {}, completedAt: null } },
    reflectionSelfChecks: {
      'h1:w1:reflection': 'teach',
      'h1:w2:reflection': 'stuck',
      'h1:w4:reflection': 'explain',
      'review:w8:reflection': 'stuck',
      'h1:w8:reflection': 'follow',
      'bad-key': 'stuck',
      'h1:w2:reflection ': 'stuck',
      'h1:w3:reflection': '',
      'h1:w5:reflection': 'expert',
      'h1:w6:reflection': ['teach'],
      'h1:w7:reflection': null,
      'h1:w4:reflection2': 'follow'
    }
  };
  await b.evaluate(`FMStore.importText(${JSON.stringify(JSON.stringify(dirtyRaw))});`);
  await b.sleep(220);
  const dirty = await json(`(()=>{const r=FMStore.get();return {self:r.reflectionSelfChecks,trackId:r.trackId,text:r.reflections['h1:w4:reflection']||'',dyslexic:r.prefs.dyslexic,flow:r.story['h1:w4']?.flowVersion??null};})()`);
  check('非法键、非法值（拼接/非字符串/空串/null/越界幕次）被丢弃，合法白名单保留', JSON.stringify(dirty.self) === JSON.stringify({ 'h1:w1:reflection': 'teach', 'h1:w2:reflection': 'stuck', 'h1:w4:reflection': 'explain' }) && dirty.trackId === 'h1' && dirty.text === '保留的原文' && dirty.dyslexic === true && dirty.flow === 4, JSON.stringify(dirty));
  await b.evaluate(`location.hash='#/report'`);
  await waitFor(`location.hash==='#/report' && document.querySelector('.report-page')`);
  await b.sleep(420);
  const dirtyReport = await json(`(()=>{const w4=document.querySelector('.reflection-entry[data-reflection-entry="w4"]');const w1=document.querySelector('.reflection-entry[data-reflection-entry="w1"]');const w2=document.querySelector('.reflection-entry[data-reflection-entry="w2"]');return {
    entries:[...document.querySelectorAll('.reflection-entry')].map(el=>el.dataset.reflectionEntry),selfMarks:document.querySelectorAll('.refl-selfcheck').length,
    w4Quote:w4?.querySelector('blockquote')?.textContent.trim()||'',w4HasSelf:!!w4?.querySelector('.refl-selfcheck'),
    w1Only:!!w1?.querySelector('.refl-only-note')&&!w1?.querySelector('blockquote'),w2Only:!!w2?.querySelector('.refl-only-note')&&!w2?.querySelector('blockquote'),
    bSelfMarkers:document.querySelectorAll('.evidence-refl .refl-dot.is-self').length,
    levels:[...document.querySelectorAll('.refl-selfcheck b')].map(el=>el.textContent.trim()),
    hasInvalidText:document.querySelector('.report-page')?.innerText.includes('expert')||false
  };})()`);
  check('清洗后仅合法自评进入证据册：原文与自评并列、两条纯自评条目，非法值不出现', JSON.stringify(dirtyReport.entries) === JSON.stringify(['w1','w2','w4']) && dirtyReport.selfMarks === 3 && dirtyReport.w4Quote === '保留的原文' && dirtyReport.w4HasSelf === true && dirtyReport.w1Only === true && dirtyReport.w2Only === true && dirtyReport.bSelfMarkers === 2 && JSON.stringify(dirtyReport.levels) === JSON.stringify(['能教别人', '还卡着', '能自己解释']) && dirtyReport.hasInvalidText === false, JSON.stringify(dirtyReport));

  const boundRaw = {
    schema,
    reflectionSelfChecks: Object.fromEntries([...Array(120)].map((_, i) => ['junk' + i, 'teach']).concat([['h1:w1:reflection', 'teach'], ['review:w2:reflection', 'follow'], ['zzz1', 'stuck'], ['zzz2', 'stuck']]))
  };
  await b.evaluate(`FMStore.importText(${JSON.stringify(JSON.stringify(boundRaw))});`);
  const bound1 = await json(`FMStore.get().reflectionSelfChecks`);
  const boundRaw2 = {
    schema,
    reflectionSelfChecks: Object.fromEntries([['h1:w1:reflection', 'teach'], ...Array(130)].map((_, i) => i === 0 ? ['h1:w1:reflection', 'teach'] : ['junk' + i, 'follow']).concat([['review:w2:reflection', 'follow']]))
  };
  await b.evaluate(`FMStore.importText(${JSON.stringify(JSON.stringify(boundRaw2))});`);
  const bound2 = await json(`FMStore.get().reflectionSelfChecks`);
  check('导入清洗有界：超过 120 个键之后的白名单值被丢弃，且最多保留 120 个', JSON.stringify(bound1) === '{}' && JSON.stringify(bound2) === JSON.stringify({ 'h1:w1:reflection': 'teach' }), JSON.stringify({ bound1, bound2, keys2: Object.keys(bound2).length }));

  console.log('\n[11] 控制台与运行错误');
  const errors = [...b.errors];
  check('全流程无控制台错误、异常或失败请求', errors.length === 0, JSON.stringify(errors));
  if (errors.length) console.log(errors.join('\n'));
} catch (error) {
  fail++;
  console.error('\n测试执行中断：', error && error.stack || error);
  if (b.errors.length) console.error('浏览器错误：\n' + b.errors.join('\n'));
} finally {
  try { await b.close(); } catch (e) { /* noop */ }
  await new Promise(resolve => server.close(resolve));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exitCode = 1;
