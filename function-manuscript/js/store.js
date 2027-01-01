/* 本地学习记录：不联网、不上传。只保存可序列化的学习证据。 */
(function () {
  'use strict';
  const KEY = 'fm:record:v1';
  const C = window.FMContent;

  function nowISO() { return new Date().toISOString(); }
  function blankAssessment() { return { answers: {}, completedAt: null }; }
  // 学习体验回声：只存已作答的 12 个体验题号，未答的题不写 null，避免把留白当成 0。
  function blankMotivation() { return { answers: {}, savedAt: null }; }

  function defaultRecord() {
    return {
      schema: C.SCHEMA,
      version: C.VERSION,
      createdAt: nowISO(),
      updatedAt: nowISO(),
      trackId: 'h1',
      currentWindowId: 'w1',
      started: false,
      responses: {},
      reflections: {},
      reflectionSelfChecks: {},
      notes: '',
      assessments: { pre: blankAssessment(), post: blankAssessment() },
      labs: {},
      predictions: {},
      story: {},
      motivation: blankMotivation(),
      prefs: { reduceMotion: false, dyslexic: false }
    };
  }

  let memoryOnly = false;
  let state = null;

  function safeGet() {
    try { return window.localStorage.getItem(KEY); } catch (e) { memoryOnly = true; return null; }
  }
  function safeSet(text) {
    try { window.localStorage.setItem(KEY, text); return true; }
    catch (e) { memoryOnly = true; return false; }
  }

  function plainObject(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function cleanString(v, max) { return typeof v === 'string' ? v.slice(0, max || 8000) : ''; }
  function cleanAnswer(v) {
    if (typeof v === 'string') return v.slice(0, 200);
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (Array.isArray(v)) return v.filter(n => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 12).slice(0, 12);
    return '';
  }

  /* 导入时只读取白名单字段并限制大小，防止畸形或超大的 JSON 堵塞页面。 */
  function sanitize(raw) {
    if (!plainObject(raw) || raw.schema !== C.SCHEMA) throw new Error('这不是本工具导出的学习记录（schema 不匹配）。');
    const out = defaultRecord();
    out.createdAt = cleanString(raw.createdAt, 40) || out.createdAt;
    out.updatedAt = nowISO();
    if (C.TRACKS[raw.trackId]) out.trackId = raw.trackId;
    if (C.WINDOWS.some(w => w.id === raw.currentWindowId)) out.currentWindowId = raw.currentWindowId;
    out.started = raw.started === true;
    out.notes = cleanString(raw.notes, 12000);
    if (plainObject(raw.reflections)) {
      Object.keys(raw.reflections).slice(0, 120).forEach(k => {
        if (/^(h1|review|uni):w[1-7]:reflection$/.test(k)) out.reflections[k] = cleanString(raw.reflections[k], 8000);
      });
    }
    // 回望自评：只接受固定的四档白名单，按反思键存放；旧记录没有此字段时保持为空。
    const selfCheckIds = (C.SELF_CHECK_LEVELS || []).map(l => l && l.id).filter(id => typeof id === 'string');
    if (plainObject(raw.reflectionSelfChecks)) {
      Object.keys(raw.reflectionSelfChecks).slice(0, 120).forEach(k => {
        if (/^(h1|review|uni):w[1-7]:reflection$/.test(k) && selfCheckIds.includes(raw.reflectionSelfChecks[k])) out.reflectionSelfChecks[k] = raw.reflectionSelfChecks[k];
      });
    }
    if (plainObject(raw.responses)) {
      const validTaskIds = {};
      Object.keys(C.TASKS).forEach(w => {
        Object.keys(C.TASKS[w]).forEach(t => C.TASKS[w][t].forEach(q => { validTaskIds[q.id] = q; }));
      });
      Object.keys(raw.responses).slice(0, 100).forEach(id => {
        if (!validTaskIds[id] || !plainObject(raw.responses[id])) return;
        const r = raw.responses[id];
        const attempts = Array.isArray(r.attempts) ? r.attempts.slice(-20).map(a => ({
          answer: plainObject(a) ? cleanAnswer(a.answer) : '',
          correct: !!(a && a.correct),
          hintsUsed: Math.max(0, Math.min(3, Number(a && a.hintsUsed) || 0)),
          at: cleanString(a && a.at, 40) || nowISO()
        })) : [];
        const mastery = ['independent', 'supported', 'unsolved'].includes(r.mastery) ? r.mastery : 'unsolved';
        out.responses[id] = {
          attempts, hintsRevealed: Math.max(0, Math.min(3, Number(r.hintsRevealed) || 0)),
          mastery, firstCorrect: r.firstCorrect === undefined ? null : (r.firstCorrect === true ? true : r.firstCorrect === false ? false : null)
        };
      });
    }
    if (plainObject(raw.assessments)) {
      ['pre', 'post'].forEach(k => {
        const src = raw.assessments[k];
        if (!plainObject(src)) return;
        out.assessments[k].completedAt = cleanString(src.completedAt, 40) || null;
        if (plainObject(src.answers)) {
          Object.keys(src.answers).slice(0, 40).forEach(id => {
            if (/^(h1|review|uni)-(pre|post)-\d$/.test(id)) {
              const a = src.answers[id];
              if (plainObject(a)) out.assessments[k].answers[id] = { answer: cleanAnswer(a.answer), correct: a.correct === true, at: cleanString(a.at, 40) || nowISO() };
            }
          });
        }
      });
    }
    if (plainObject(raw.labs)) {
      Object.keys(raw.labs).slice(0, 10).forEach(k => {
        if (/^w[1-7]$/.test(k) && plainObject(raw.labs[k])) {
          const s = raw.labs[k];
          if (s && typeof s === 'object') {
            const clean = {};
            Object.keys(s).slice(0, 30).forEach(key => {
              if (!/^[a-zA-Z][a-zA-Z0-9]{0,30}$/.test(key)) return;
              const v = s[key];
              if (typeof v === 'number' && Number.isFinite(v)) clean[key] = v;
              else if (typeof v === 'boolean') clean[key] = v;
              else if (typeof v === 'string') clean[key] = v.slice(0, 100);
              else if (Array.isArray(v)) clean[key] = v.filter(n => typeof n === 'number' && Number.isFinite(n)).slice(0, 80);
            });
            out.labs[k] = clean;
          }
        }
      });
    }
    if (plainObject(raw.predictions)) {
      Object.keys(raw.predictions).slice(0, 40).forEach(k => {
        if (/^(h1|review|uni):w[1-7]$/.test(k)) {
          const n = Number(raw.predictions[k]);
          if (Number.isInteger(n) && n >= 0 && n < 8) out.predictions[k] = n;
        }
      });
    }
    if (plainObject(raw.story)) {
      Object.keys(raw.story).slice(0, 30).forEach(k => {
        if (!/^(h1|review|uni):w[1-7]$/.test(k) || !plainObject(raw.story[k])) return;
        const src = raw.story[k], st = { flowVersion: src.flowVersion === 4 ? 4 : 0, step: 0, done: false, choices: {}, demos: {}, completedAt: null };
        st.step = Math.max(0, Math.min(80, Math.floor(Number(src.step) || 0)));
        st.done = src.done === true;
        st.completedAt = cleanString(src.completedAt, 40) || null;
        if (plainObject(src.choices)) {
          Object.keys(src.choices).slice(0, 40).forEach(id => {
            const n = Number(src.choices[id]);
            if (/^[a-z0-9-]{1,30}$/.test(id) && Number.isInteger(n) && n >= 0 && n < 8) st.choices[id] = n;
          });
        }
        if (plainObject(src.demos)) {
          Object.keys(src.demos).slice(0, 30).forEach(id => {
            if (/^[a-z0-9-]{1,30}$/.test(id) && plainObject(src.demos[id])) {
              const a = src.demos[id];
              st.demos[id] = { v: Number.isFinite(Number(a.v)) ? Number(a.v) : 0, done: a.done === true };
            }
          });
        }
        out.story[k] = st;
      });
    }
    // 兼容旧版记录：旧预测只在 labs[wN].predChoice 中保存，且不区分路径。
    // 只把它迁移给导出记录时的当前路径，避免把同一选择误认作其他路径的预测。
    ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'].forEach(wid => {
      const old = out.labs[wid] && out.labs[wid].predChoice;
      const key = out.trackId + ':' + wid;
      if (!(key in out.predictions) && Number.isInteger(old) && old >= 0 && old < 8) out.predictions[key] = old;
    });
    if (plainObject(raw.prefs)) {
      out.prefs.reduceMotion = raw.prefs.reduceMotion === true;
      out.prefs.dyslexic = raw.prefs.dyslexic === true;
    }
    // 学习体验回声：可选自评，不是成绩，也不参与进度或掌握判定。
    // 只接受 q1–q12 的整数 1–5；其它字段、旧版四项直题格式都丢弃为“未填”。
    // 源数据和导出时使用 { answers: { qN: 1..5 }, savedAt }；展示时的空值由读层补齐。
    if (plainObject(raw.motivation) && plainObject(raw.motivation.answers)) {
      let answered = 0;
      for (let n = 1; n <= 12; n += 1) {
        const id = 'q' + n;
        const v = raw.motivation.answers[id];
        if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5) {
          out.motivation.answers[id] = v;
          answered += 1;
        }
      }
      const at = raw.motivation.savedAt;
      // 没有任何有效自评时不保留孤立的 savedAt，避免导出里出现“有时间、没内容”的快照。
      if (answered > 0 && typeof at === 'string' && at.length <= 40 && !isNaN(Date.parse(at))) out.motivation.savedAt = at;
    }
    return out;
  }

  function load() {
    const txt = safeGet();
    if (txt) {
      try { state = sanitize(JSON.parse(txt)); }
      catch (e) { state = defaultRecord(); }
    } else state = defaultRecord();
  }

  function persist() {
    state.updatedAt = nowISO();
    const ok = safeSet(JSON.stringify(state));
    return ok;
  }

  function get() { return state; }
  function update(mutator) {
    if (typeof mutator === 'function') mutator(state);
    state.updatedAt = nowISO();
    persist();
    return state;
  }
  function exportText() { return JSON.stringify(state, null, 2); }
  function importText(text) {
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) { throw new Error('文件不是有效的 JSON。'); }
    state = sanitize(parsed);
    persist();
    return state;
  }
  function resetAll() { state = defaultRecord(); persist(); return state; }
  function isMemoryOnly() { return memoryOnly; }

  load();
  window.FMStore = { get, update, exportText, importText, resetAll, isMemoryOnly, KEY, defaultRecord };
})();
