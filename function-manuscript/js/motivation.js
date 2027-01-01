/* 学习体验回声：给学生的 12 句自然体验题 + 给教师的 ARCS 四维摘要。
   学生界面不显示维度名、不合成分数、不计成绩；只写 record.motivation = { answers: { qN: 1..5 }, savedAt }。
   教师文件完全在本机生成，不上传、不读取任何身份或学习记录以外的东西。 */
(function () {
  'use strict';

  /* 12 句日常说法故意混排；dim 只在内存与教师摘要出现，不进入学生 DOM 的文本或 aria-label。 */
  const ITEMS = [
    { id: 'q1', dim: 'attention', text: '有几处我本来只是想随便看看，结果被问题勾着，想知道后面会讲什么。' },
    { id: 'q2', dim: 'satisfaction', text: '走完一段以后，我有一点“原来是这样”的满足感。' },
    { id: 'q3', dim: 'confidence', text: '碰到没把握的题，我愿意先试着想一想，而不是马上就想看答案。' },
    { id: 'q4', dim: 'relevance', text: '里面有些例子让我想到自己用过的手机、到过的地方，或者身边发生过的事。' },
    { id: 'q5', dim: 'attention', text: '看对白、看图画的时候，我不太容易走神。' },
    { id: 'q6', dim: 'confidence', text: '就算答错了，我也大概知道可以退回去看哪一步。' },
    { id: 'q7', dim: 'satisfaction', text: '有几刻我觉得，把一个关系弄明白这件事本身就挺有意思。' },
    { id: 'q8', dim: 'relevance', text: '学的时候，我会把它和以前学过的数学、以前见过的现象对上话。' },
    { id: 'q9', dim: 'attention', text: '有几个问题不是为了完成任务才想的，是我自己愿意停下来多想一会儿。' },
    { id: 'q10', dim: 'relevance', text: '如果离开屏幕以后碰到类似的情况，我大概会试着用今天学到的东西想一想。' },
    { id: 'q11', dim: 'confidence', text: '有些概念，我觉得自己已经能用自己的话讲给别人听。' },
    { id: 'q12', dim: 'satisfaction', text: '这一趟花的时间，我觉得是值得的。' }
  ];

  /* ARCS 四维：只用于生成给教师看的汇总文件。 */
  const DIMENSIONS = [
    {
      key: 'attention', code: 'A', name: '注意', en: 'Attention', focus: '愿意看下去',
      discuss: '哪一段最容易把学生带进去？哪里可能让人想快进、跳过？下一次怎样把这段讲得更抓人？'
    },
    {
      key: 'relevance', code: 'R', name: '关联', en: 'Relevance', focus: '接上生活与旧知',
      discuss: '哪些例子真的接上了学生的生活或旧知？哪些联系还需要教师多搭一句桥？'
    },
    {
      key: 'confidence', code: 'C', name: '信心', en: 'Confidence', focus: '有办法再试',
      discuss: '学生知不知道该从哪里重试？提示、重看和可改选的回答，是否让他们觉得“还能再来一次”？'
    },
    {
      key: 'satisfaction', code: 'S', name: '满意', en: 'Satisfaction', focus: '感到理解与值得',
      discuss: '哪一刻学生能说出“原来如此”或“这挺有意思”？哪些安排让他们觉得时间花得值得？'
    }
  ];

  const SCALE = [1, 2, 3, 4, 5];
  const SCALE_WORDS = { 1: '完全不像我', 2: '不太像我', 3: '一半一半', 4: '比较像我', 5: '非常像我' };

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function plainObject(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function validScore(v) { return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5; }

  /* 容错读取：旧记录没有 motivation、旧四项直题、外部数据异常 → 都按未填显示。 */
  function readSnapshot(rec) {
    const src = rec && plainObject(rec.motivation) ? rec.motivation : {};
    const answers = plainObject(src.answers) ? src.answers : {};
    const values = {};
    let filled = 0;
    ITEMS.forEach(item => {
      const v = answers[item.id];
      if (validScore(v)) { values[item.id] = v; filled += 1; }
      else values[item.id] = null;
    });
    const savedAt = filled && typeof src.savedAt === 'string' && !isNaN(Date.parse(src.savedAt)) ? src.savedAt : null;
    return { values, filled, savedAt, saved: filled > 0 };
  }

  function formatTime(iso) {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('zh-CN', { hour12: false });
    } catch (e) { return ''; }
  }

  function readDraft(box) {
    const values = {};
    let filled = 0;
    ITEMS.forEach(item => {
      const checked = box.querySelector('input[data-motivation-key="' + item.id + '"]:checked');
      const v = checked ? Number(checked.value) : null;
      values[item.id] = validScore(v) ? v : null;
      if (values[item.id] !== null) filled += 1;
    });
    return { values, filled };
  }

  function sameValues(a, b) {
    return ITEMS.every(item => a[item.id] === b[item.id]);
  }

  function optionHtml(item, n, checked) {
    return `<label class="motivation-option${checked ? ' is-selected' : ''}"><input type="radio" name="fm-motivation-${item.id}" value="${n}" data-motivation-key="${item.id}" aria-label="${n}，${SCALE_WORDS[n]}"${checked ? ' checked' : ''}><span class="motivation-digit" aria-hidden="true">${n}</span></label>`;
  }

  function itemHtml(item, index, value) {
    const num = String(index + 1).padStart(2, '0');
    return `<fieldset class="motivation-item" data-motivation-item="${item.id}"><legend class="sr-only">第 ${index + 1} 题：${esc(item.text)}（1 = 完全不像我，2 = 不太像我，3 = 一半一半，4 = 比较像我，5 = 非常像我）</legend><div class="motivation-item-head"><span class="motivation-number" aria-hidden="true">${num}</span><p class="motivation-statement" aria-hidden="true">${esc(item.text)}</p></div><div class="motivation-scale" aria-hidden="true">${SCALE.map(n => optionHtml(item, n, value === n)).join('')}</div></fieldset>`;
  }

  function printHtml(snap) {
    if (!snap.saved) return '学习体验回声：尚未填写（可选，不计成绩）。';
    const answered = ITEMS.map((item, index) => {
      const v = snap.values[item.id];
      return v === null ? '' : `<li><span>第 ${String(index + 1).padStart(2, '0')} 题</span><span>${v} / 5 · ${SCALE_WORDS[v]}</span></li>`;
    }).join('');
    const time = formatTime(snap.savedAt);
    return `<details open class="motivation-print-details"><summary>学习体验回声（自评，不计成绩）：已答 ${snap.filled} / ${ITEMS.length} 题${time ? ' · 保存于 ' + esc(time) : ''}</summary><ol class="motivation-print-list">${answered}</ol></details>`;
  }

  function statusLine(snap, draftFilled, dirty) {
    const time = formatTime(snap.savedAt);
    if (snap.saved && !dirty) {
      return {
        text: `已保存 · 只在本机 · 已答 ${snap.filled} / ${ITEMS.length} 题${snap.filled < ITEMS.length ? '（其余留空）' : ''}${time ? ' · ' + time : ''}`,
        saved: true
      };
    }
    if (draftFilled > 0) {
      return {
        text: snap.saved ? '有修改尚未保存 · 只在本机' : `尚未保存 · 只在本机 · 已选 ${draftFilled} / ${ITEMS.length} 题`,
        saved: false
      };
    }
    return { text: '尚未保存 · 只在本机', saved: false };
  }

  function render(rec) {
    const snap = readSnapshot(rec);
    const items = ITEMS.map((item, index) => itemHtml(item, index, snap.values[item.id])).join('');
    const guide = SCALE.map(n => `<span><b>${n}</b> ${SCALE_WORDS[n]}</span>`).join('');
    return `<section class="report-section motivation-section" id="motivation" aria-labelledby="motivation-title">
      <div class="section-head compact"><div><p class="eyebrow">F / 学习体验回声</p><h2 id="motivation-title">这一趟，哪些话最像你？</h2></div><p class="section-head-note">不是测验，也不用等七幕走完。下面有 12 句关于学习体验的说法，挑此刻最像你的数字就好。</p></div>
      <div class="motivation-box" data-motivation>
        <p class="motivation-disclaimer"><b>照实选就好。</b>这只帮助老师了解这段课程的真实体验，不计成绩，也不作为掌握证据或排名。每句从 1 到 5 选一个最像你的数字；可以只填一部分，也可以整份跳过。你的选择只保存在这台设备上。</p>
        <div class="motivation-form">
          <div class="motivation-scale-guide" aria-hidden="true">${guide}</div>
          <div class="motivation-items">${items}</div>
          <div class="motivation-actions no-print">
            <button class="btn btn-primary btn-small" type="button" data-motivation-save disabled>保存我的回应</button>
            <button class="btn btn-small btn-ghost" type="button" data-motivation-clear disabled>清空回应</button>
            <button class="btn btn-small btn-ghost" type="button" data-motivation-download disabled>下载教师版摘要</button>
            <span class="motivation-status" role="status" aria-live="polite" data-motivation-status>尚未保存 · 只在本机</span>
          </div>
          <p class="motivation-foot">没有“标准答案”，留白也不算错。保存后可以下载一份发给教师的摘要文件——它把回应按四个维度汇总，不是成绩单。文件只会在你点击下载时生成，不会自动发出去；改选并再次保存后，可重新下载最新版本。</p>
        </div>
        <div class="motivation-print" data-motivation-print></div>
      </div>
    </section>`;
  }

  function summarize(rec) {
    const snapshot = readSnapshot(rec);
    const dimensions = DIMENSIONS.map(d => {
      const entries = ITEMS.filter(item => item.dim === d.key).map(item => ({
        id: item.id, text: item.text, value: snapshot.values[item.id]
      }));
      const nums = entries.map(e => e.value).filter(v => typeof v === 'number');
      const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
      return Object.assign({}, d, { entries, answered: nums.length, total: entries.length, mean });
    });
    return { snapshot, dimensions };
  }

  function interpretDimension(d) {
    if (!d.mean) return '尚未作答，暂不作判断。';
    const partial = d.answered < d.total ? '（只答了部分题目，仅作初步线索。）' : '';
    if (d.mean >= 4.5) return '与这组说法非常贴合，是这份体验里比较亮的一面。' + partial;
    if (d.mean >= 3.5) return '与这组说法大体贴合，是可以继续看见的一面。' + partial;
    if (d.mean >= 2.5) return '处在中间地带，体验可能因具体题目或环节而异。' + partial;
    return '与这组说法贴合较少，值得教师多问一句：学生具体卡在哪里？' + partial;
  }

  function compareDimensions(dimensions) {
    const answered = dimensions.filter(d => d.mean !== null).slice().sort((a, b) => b.mean - a.mean);
    if (!answered.length) return '四个维度都还没有作答，暂时不能比较。';
    if (answered.length === 1) return `目前只有「${answered[0].name}」留有作答，先不急着拿它和其他维度比较。`;
    const high = answered[0], low = answered[answered.length - 1];
    if (high.mean - low.mean < 0.25) return '已作答的维度里，这份体验的均值比较接近，没有哪一项特别突出或落后。';
    return `相对突出的是「${high.name}」（${high.mean.toFixed(1)} / 5）；相对更需要留意的是「${low.name}」（${low.mean.toFixed(1)} / 5）。这是同一份回应里的相对位置，不是常模排名。`;
  }

  function fileStamp(iso) {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '未注明时间';
      const p = n => String(n).padStart(2, '0');
      return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
    } catch (e) { return '未注明时间'; }
  }

  function reportCss() {
    return `
      :root{--ink:#132e25;--deep:#09231b;--muted:#52655b;--paper:#f3ead4;--card:#fbf4e4;--gold:#ba7c26;--goldsoft:#f0d59a;--teal:#2b7c76;--rust:#ad4e32;--line:rgba(19,46,37,.16)}
      *{box-sizing:border-box}
      html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{margin:0;background:var(--paper);color:var(--ink);font-family:"Microsoft YaHei","Noto Sans SC","PingFang SC",sans-serif;font-size:15px;line-height:1.75}
      .teacher-sheet{max-width:940px;margin:0 auto;padding:34px 42px 32px}
      .top-chip{display:inline-block;border:1px solid rgba(19,46,37,.4);border-radius:999px;padding:5px 14px 4px;color:var(--teal);font-size:12px;font-weight:700;letter-spacing:.15em;margin:0 0 14px}
      .teacher-brand{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700;color:var(--deep);letter-spacing:.04em;margin-bottom:20px}
      .teacher-brand i{display:inline-flex;width:29px;height:29px;align-items:center;justify-content:center;border:1.5px solid var(--teal);border-radius:50%;font:italic 700 19px/1 Georgia,serif;color:var(--teal)}
      h1,h2,h3,p,ul{margin:0}
      .teacher-head h1{font-family:"Noto Serif SC","Songti SC","SimSun",serif;font-weight:900;font-size:43px;line-height:1.2;letter-spacing:.015em;margin:0 0 10px;color:var(--deep)}
      .teacher-head .en{font-family:Georgia,"Times New Roman",serif;font-style:italic;color:var(--muted);font-size:17px;margin-bottom:16px}
      .teacher-meta{display:flex;flex-wrap:wrap;gap:8px 20px;padding:12px 16px;border:1px solid var(--line);border-left:4px solid var(--gold);border-radius:3px;background:rgba(251,244,228,.55);font-size:13px;color:var(--muted)}
      .teacher-meta b{color:var(--ink);font-weight:700}
      .teacher-intro{margin:22px 0 18px;padding:15px 18px 14px;border-radius:6px;background:var(--deep);color:#f5ecd4;font-size:13.5px;line-height:1.85}
      .teacher-intro strong{color:#f0c16b}
      .teacher-intro p+p{margin-top:6px}
      .teacher-section-title{display:flex;align-items:baseline;gap:12px;margin:27px 0 10px}
      .teacher-section-title h2{font-family:"Noto Serif SC","Songti SC","SimSun",serif;font-size:23px;color:var(--deep);font-weight:900}
      .teacher-section-title span{font-size:11px;letter-spacing:.16em;color:var(--muted)}
      .teacher-overview{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
      .teacher-tile{border:1px solid var(--line);border-top:4px solid var(--dim);border-radius:5px;background:rgba(251,244,228,.7);padding:14px 13px 12px}
      .teacher-tile .code{font:700 13px/1 Georgia,serif;color:var(--dim);letter-spacing:.06em}
      .teacher-tile h3{font-size:21px;font-weight:800;letter-spacing:.04em;margin-top:3px}
      .teacher-tile .en{display:block;font:italic 12px/1.4 Georgia,serif;color:var(--muted);margin-bottom:9px}
      .teacher-tile .score{font-size:29px;font-weight:800;line-height:1.2;color:var(--deep);font-variant-numeric:tabular-nums}
      .teacher-tile .score small{font-size:12px;color:var(--muted);font-weight:400;margin-left:2px}
      .teacher-tile .answered{font-size:12px;color:var(--muted);margin-top:2px}
      .teacher-bar{height:6px;border-radius:99px;background:rgba(19,46,37,.11);margin-top:9px;overflow:hidden}
      .teacher-bar i{display:block;height:100%;background:var(--dim);border-radius:99px}
      .teacher-compare{font-size:13px;color:var(--muted);margin:10px 0 0;line-height:1.7}
      .teacher-dim{margin-top:12px;border:1px solid var(--line);border-left:4px solid var(--dim);border-radius:5px;padding:15px 18px 14px;background:rgba(251,244,228,.55);break-inside:avoid}
      .teacher-dim-head{display:flex;align-items:baseline;gap:9px;padding-bottom:8px;border-bottom:1px solid var(--line)}
      .teacher-dim-head .code{font:700 14px/1 Georgia,serif;color:var(--dim)}
      .teacher-dim-head h3{font-size:22px;font-weight:800;color:var(--deep)}
      .teacher-dim-head .en{font:italic 13px/1 Georgia,serif;color:var(--muted)}
      .teacher-dim-head .teacher-dim-score{margin-left:auto;font-size:13px;color:var(--muted)}
      .teacher-dim-head .teacher-dim-score b{font-size:22px;color:var(--deep);margin-right:3px;font-variant-numeric:tabular-nums}
      .teacher-interpret{font-size:13.5px;margin:9px 0 4px;color:var(--ink)}
      .teacher-small-title{font-size:12px;letter-spacing:.08em;color:var(--muted);margin-top:9px}
      .teacher-statements{list-style:none;padding:0;margin:5px 0 0}
      .teacher-statements li{display:flex;gap:10px;align-items:flex-start;padding:5px 0;font-size:13px;line-height:1.65}
      .teacher-score{flex:0 0 66px;font-weight:700;color:var(--dim);font-variant-numeric:tabular-nums}
      .teacher-score.is-empty{font-weight:400;color:#8a8c7f}
      .teacher-stmt-text{flex:1}
      .teacher-question{margin-top:8px;padding-top:8px;border-top:1px dashed var(--line);font-size:12.5px;color:var(--muted)}
      .teacher-question b{color:var(--rust)}
      .teacher-foot{margin-top:26px;padding-top:13px;border-top:1px solid var(--line);font-size:12px;color:var(--muted);line-height:1.8}
      .teacher-foot b{color:var(--ink)}
      .teacher-sign{display:flex;justify-content:space-between;align-items:center;gap:18px;margin-top:13px;font-size:11px;letter-spacing:.03em;color:#6f7a6c}
      @page{size:A4;margin:10mm}
      @media print{body{background:#fff}.teacher-sheet{max-width:none;padding:0 2mm}.teacher-dim,.teacher-tile{break-inside:avoid} .teacher-intro{background:#09231b !important}}
      @media(max-width:700px){.teacher-sheet{padding:22px 18px}.teacher-head h1{font-size:32px}.teacher-overview{grid-template-columns:repeat(2,1fr)}.teacher-section-title h2{font-size:20px}.teacher-dim-head{flex-wrap:wrap}.teacher-dim-head .teacher-dim-score{margin-left:0;width:100%}}
    `;
  }

  function buildTeacherReport(rec) {
    const s = summarize(rec);
    const snapshot = s.snapshot;
    const dims = s.dimensions;
    const track = rec && rec.trackId && window.FMContent && window.FMContent.TRACKS ? window.FMContent.TRACKS[rec.trackId] : null;
    const trackName = track && track.name ? track.name : '未记录路径';
    const savedText = formatTime(snapshot.savedAt) || '未记录';
    const generated = formatTime(new Date().toISOString()) || '刚刚';
    const dimColor = { attention: '#2b7c76', relevance: '#ba7c26', confidence: '#ad4e32', satisfaction: '#6c5c99' };
    const tiles = dims.map(d => {
      const color = dimColor[d.key] || '#2b7c76';
      const pct = d.mean === null ? 0 : Math.max(0, Math.min(100, (d.mean - 1) / 4 * 100));
      return `<article class="teacher-tile" style="--dim:${color}">
        <div class="code">${d.code}</div><h3>${esc(d.name)}</h3><span class="en">${esc(d.en)}</span>
        <div class="score">${d.mean === null ? '—' : d.mean.toFixed(1)}<small>/ 5</small></div>
        <div class="answered">已答 ${d.answered} / ${d.total} 题</div>
        <div class="teacher-bar" aria-hidden="true"><i style="width:${pct.toFixed(0)}%"></i></div>
      </article>`;
    }).join('');
    const detail = dims.map(d => {
      const color = dimColor[d.key] || '#2b7c76';
      return `<section class="teacher-dim" style="--dim:${color}">
        <div class="teacher-dim-head"><span class="code">${d.code}</span><h3>${esc(d.name)}</h3><span class="en">${esc(d.en)}</span><span class="teacher-dim-score"><b>${d.mean === null ? '—' : d.mean.toFixed(1)}</b>/ 5 · 已答 ${d.answered} / ${d.total} 题</span></div>
        <p class="teacher-interpret">${esc(d.code + ' · ' + d.focus + '：' + interpretDimension(d))}</p>
        <p class="teacher-small-title">这一组的 ${d.total} 句说法与作答</p>
        <ul class="teacher-statements">${d.entries.map(e => `<li><span class="teacher-score${e.value === null ? ' is-empty' : ''}">${e.value === null ? '未答' : e.value + ' / 5'}</span><span class="teacher-stmt-text">${esc(e.text)}</span></li>`).join('')}</ul>
        <p class="teacher-question"><b>可以追问：</b>${esc(d.discuss)}</p>
      </section>`;
    }).join('');
    const summaryLine = `${snapshot.filled} / ${ITEMS.length} 题已答`;
    const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<title>学习体验摘要｜${esc(trackName)}｜函数思想史稿</title>
<style>${reportCss()}</style>
</head>
<body>
<main class="teacher-sheet">
  <div class="top-chip">仅供教师参考 · 非成绩单</div>
  <div class="teacher-brand"><i aria-hidden="true">f</i><span>变化与对应 · 函数思想史稿</span></div>
  <header class="teacher-head">
    <h1>学习体验反馈摘要</h1>
    <p class="en">Learning Experience Feedback — An ARCS Summary for Teachers</p>
    <div class="teacher-meta"><span>学习路径 <b>${esc(trackName)}</b></span><span>回收情况 <b>${esc(summaryLine)}</b></span><span>学生保存于 <b>${esc(savedText)}</b></span></div>
  </header>
  <div class="teacher-intro">
    <p><strong>这份文件是什么：</strong>学生在“学习体验回声”里对 12 句学习体验说法做了自评（1 = 完全不像我，5 = 非常像我）。下面的摘要按 <strong>ARCS 动机模型</strong>的四个维度来读：注意 Attention、关联 Relevance、信心 Confidence、满意 Satisfaction。</p>
    <p><strong>怎样读数字：</strong>各题混排、学生看不到维度名称。每个维度含 3 题，均分只取已作答的题；空白不算 0，也不合成“动机总分”。<strong>这是一个人的主观报告，不是能力评价或诊断，不是前后测成绩，不能单独用来证明教学效果。</strong>请把它当作下一次教学设计的一条线索。</p>
  </div>
  <section aria-labelledby="overview-title">
    <div class="teacher-section-title"><h2 id="overview-title">四个维度，一眼看</h2><span>ARCS · FOUR DIMENSIONS</span></div>
    <div class="teacher-overview">${tiles}</div>
    <p class="teacher-compare">${esc(compareDimensions(dims))}</p>
  </section>
  <section aria-labelledby="detail-title">
    <div class="teacher-section-title"><h2 id="detail-title">逐题看，慢慢读</h2><span>WHAT THE STUDENT SAID</span></div>
    ${detail}
  </section>
  <footer class="teacher-foot">
    <p><b>生成与隐私：</b>本文件由学生的浏览器在本机生成；没有登录、没有上传，也不包含姓名、学号或位置。未答的题保持空白，留白是有意的选择，不是扣分项。</p>
    <p><b>边界说明：</b>四个维度是分析视角，不是给学生贴的标签。若要与更多班级或时间点比较，请另行取得知情同意、使用随机或匿名汇总，并请课程教师结合课堂观察与学习证据解释。</p>
  </footer>
  <div class="teacher-sign"><span>函数思想史稿 · 教学原型 v${esc((window.FMContent && window.FMContent.VERSION) || '3.6.0')} · 学习体验回声</span><span>摘要生成于 ${esc(generated)}</span></div>
</main>
</body>
</html>`;
    const safeTrack = String(trackName).replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '') || '未记录路径';
    return { filename: `函数思想史稿_学习体验摘要_${safeTrack}_${fileStamp(snapshot.savedAt)}.html`, title: '学习体验反馈摘要', html, summary: s };
  }

  function bind(root, S, opts) {
    const box = root.querySelector('[data-motivation]');
    if (!box) return;
    const saveBtn = box.querySelector('[data-motivation-save]');
    const clearBtn = box.querySelector('[data-motivation-clear]');
    const downloadBtn = box.querySelector('[data-motivation-download]');
    const statusEl = box.querySelector('[data-motivation-status]');
    const printEl = box.querySelector('[data-motivation-print]');
    if (!saveBtn || !clearBtn || !downloadBtn || !statusEl || !printEl) return;
    const toast = opts && typeof opts.toast === 'function' ? opts.toast : function () {};
    const changed = opts && typeof opts.onLearningDataChanged === 'function' ? opts.onLearningDataChanged : function () {};

    function sync() {
      const snap = readSnapshot(S.get());
      const draft = readDraft(box);
      const dirty = !sameValues(draft.values, snap.values);
      box.querySelectorAll('.motivation-option').forEach(label => {
        const input = label.querySelector('input[data-motivation-key]');
        label.classList.toggle('is-selected', !!(input && input.checked));
      });
      saveBtn.disabled = draft.filled === 0 || (snap.saved && !dirty);
      clearBtn.disabled = draft.filled === 0 && !snap.saved;
      downloadBtn.disabled = !(snap.saved && !dirty);
      const line = statusLine(snap, draft.filled, dirty);
      statusEl.textContent = line.text;
      statusEl.classList.toggle('is-saved', line.saved);
      printEl.innerHTML = printHtml(snap);
    }

    box.addEventListener('change', ev => {
      const target = ev.target;
      if (target && target.matches && target.matches('input[data-motivation-key]')) sync();
    });

    saveBtn.addEventListener('click', () => {
      const draft = readDraft(box);
      if (!draft.filled) return;
      const savedAt = new Date().toISOString();
      S.update(rec => {
        const answers = {};
        ITEMS.forEach(item => {
          const v = draft.values[item.id];
          if (validScore(v)) answers[item.id] = v;
        });
        rec.motivation = { answers, savedAt };
      });
      sync();
      changed();
      toast('学习体验回声已保存在本机。', 'success');
    });

    clearBtn.addEventListener('click', () => {
      const snap = readSnapshot(S.get());
      if (snap.saved && !window.confirm('确定清空这份学习体验回声吗？只会清除这 12 道学习体验题的回答，不影响七幕进度、作答、前后测或掌握证据。')) return;
      S.update(rec => { rec.motivation = { answers: {}, savedAt: null }; });
      box.querySelectorAll('input[data-motivation-key]').forEach(input => { input.checked = false; });
      sync();
      changed();
      toast('学习体验回声已清空。', 'info');
      const first = box.querySelector('input[data-motivation-key]');
      if (first) first.focus({ preventScroll: true });
    });

    downloadBtn.addEventListener('click', () => {
      const snap = readSnapshot(S.get());
      const draft = readDraft(box);
      if (!snap.saved || !sameValues(draft.values, snap.values)) return;
      try {
        const report = buildTeacherReport(S.get());
        const blob = new Blob([report.html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = report.filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 1500);
        toast('教师版摘要已生成，已开始下载。', 'success');
      } catch (e) {
        toast('生成教师版摘要时出了点问题，请稍后再试。', 'error');
      }
    });

    sync();
  }

  window.FMMotivation = { ITEMS, DIMENSIONS, SCALE_WORDS, render, bind, readSnapshot, summarize, buildTeacherReport };
})();
