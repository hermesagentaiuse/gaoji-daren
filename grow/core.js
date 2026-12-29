// 養成系統的計算核心：不碰畫面，瀏覽器和 node 測試共用。
// 所有進度都由 state.events（流水帳）推算，沒有另外存分數或等級。
(function (root) {
  const XP = { lc: { E: 10, M: 20, H: 30 }, explain: 5, rv: 5, en: 10, rt: 10, iv: 15, mock: 40, st: 10 };
  const MIN = { lc: 35, rv: 8, en: 10, iv: 25, mock: 50 };
  const REVIEW_STEPS = [3, 14, 45];
  const RETELL_AFTER = 7;
  const LEVEL_XP = 200;
  const MAX_STEPS_PER_DAY = 2;
  const MAX_NEW_LC_PER_DAY = 2;
  const maxReviews = function (hours) { return Math.max(3, Math.floor(hours / 2)); }; // 一天最多複習幾題
  const DAYS_PER_WEEK = 5;
  const KINDS = ["lc", "rv", "en", "rt", "iv", "st", "rest", "say", "wd"];
  const WORD_STEPS = [1, 3, 7, 16, 35, 60]; // 單字連續記得幾次後，隔幾天再問
  const WORDS_PER_DAY = 20;
  const RANKS = [[0, "見習大人"], [1000, "靠譜大人"], [2400, "沉穩大人"], [4200, "高級大人"]];

  // ---- 日期：一律用當地日期字串 YYYY-MM-DD ----
  const pad = function (n) { return String(n).padStart(2, "0"); };
  const isoLocal = function (dt) { return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate()); };
  const num = function (d) { const p = d.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5; };
  const fromNum = function (n) { return new Date(n * 864e5).toISOString().slice(0, 10); };
  const addDays = function (d, n) { return fromNum(num(d) + n); };
  const diffDays = function (a, b) { return num(b) - num(a); };
  const weekday = function (d) { return (num(d) + 3) % 7; }; // 週一 = 0
  const weekStart = function (d) { return addDays(d, -weekday(d)); };
  const isDate = function (d) { return typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && fromNum(num(d)) === d; };
  const inBreak = function (d, breaks) { return breaks.some(function (b) { return d >= b[0] && d <= b[1]; }); };
  function activeDays(from, to, breaks) {
    let n = 0;
    for (let i = num(from), end = num(to); i <= end; i++) if (!inBreak(fromNum(i), breaks)) n++;
    return n;
  }

  function defaults(today) {
    return {
      v: 1,
      settings: { start: today, contentBy: "2027-05-30", target: "2027-06-30", hours: 6, breaks: [["2027-02-05", "2027-02-11"]] },
      events: [],
      gone: [], // 取消過的紀錄代號，合併時才不會從另一台裝置跑回來
    };
  }

  // ---- 由流水帳推算目前狀態 ----
  function ordered(events) {
    return events.slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.i < b.i ? -1 : a.i > b.i ? 1 : 0; });
  }
  function fold(events, cat) {
    const s = { xp: 0, skill: { lc: 0, en: 0, iv: 0, st: 0 }, lc: {}, en: {}, iv: {}, words: {}, days: {}, gained: {} };
    const add = function (e, skill, x) { s.xp += x; s.skill[skill] += x; s.gained[e.i] = x; };
    ordered(events).forEach(function (e) {
      const day = s.days[e.d] || (s.days[e.d] = { n: 0, st: 0, rest: false });
      if (e.k === "lc") {
        const p = cat.lc[e.id];
        if (!p || s.lc[e.id]) return;
        s.lc[e.id] = { d: e.d, how: e.how, step: 0, due: addDays(e.d, REVIEW_STEPS[0]) };
        add(e, "lc", XP.lc[p.diff] + (e.say ? XP.explain : 0));
      } else if (e.k === "rv") {
        const r = s.lc[e.id];
        if (!r || !r.due || e.d < r.due) return;
        r.step = e.ok ? r.step + 1 : 0;
        r.due = r.step < REVIEW_STEPS.length ? addDays(e.d, REVIEW_STEPS[r.step]) : null;
        add(e, "lc", XP.rv);
      } else if (e.k === "en") {
        if (!cat.en[e.id] || s.en[e.id]) return;
        s.en[e.id] = { d: e.d, retold: null };
        add(e, "en", XP.en);
      } else if (e.k === "rt") {
        const l = s.en[e.id];
        if (!l || l.retold || diffDays(l.d, e.d) < RETELL_AFTER) return;
        l.retold = e.d;
        add(e, "en", XP.rt);
      } else if (e.k === "iv") {
        const q = cat.iv[e.id];
        if (!q) return;
        (s.iv[e.id] || (s.iv[e.id] = [])).push(e);
        add(e, "iv", q.mock ? XP.mock : XP.iv);
      } else if (e.k === "st") {
        if (day.st < MAX_STEPS_PER_DAY) add(e, "st", XP.st);
        day.st++;
      } else if (e.k === "wd") {
        const w = s.words[e.id];
        if (!cat.words[e.id] || (w && e.d < w.due)) return;
        const step = w ? w.step : 0;
        const next = e.g === 2 ? Math.min(step + 1, WORD_STEPS.length) : e.g === 1 ? Math.max(step - 1, 1) : 0;
        s.words[e.id] = { n: (w ? w.n : 0) + 1, step: next, due: addDays(e.d, WORD_STEPS[Math.max(next - 1, 0)]), last: e.d };
      } else if (e.k === "rest") {
        day.rest = true;
        return;
      } else return;
      day.n++;
    });
    return s;
  }

  function level(xp) {
    const n = Math.floor(xp / LEVEL_XP) + 1;
    const rank = RANKS.filter(function (r) { return xp >= r[0]; }).pop()[1];
    return { n: n, rank: rank, into: xp % LEVEL_XP, need: LEVEL_XP };
  }

  function catalog(leetcode, english, interview) {
    const by = function (list) { const m = {}; list.forEach(function (x) { m[x.id] = x; }); return m; };
    const words = {};
    english.forEach(function (l) { l.vocab.forEach(function (v) { const id = l.id + ":" + v[0]; words[id] = { id: id, lesson: l, word: v[0], means: v[1] }; }); });
    return { lc: by(leetcode), en: by(english), iv: by(interview), words: words, lcList: leetcode, enList: english, ivList: interview };
  }

  // ---- 還剩多少 ----
  // 必做題以外（衝 Google、補滿 300）都算加強題，必做做完才會排
  const isCore = function (p) { return p.tier === "core"; };
  function remaining(s, cat) {
    const left = cat.lcList.filter(function (p) { return !s.lc[p.id]; });
    const core = left.filter(isCore).length;
    let reviews = 0;
    Object.keys(s.lc).forEach(function (id) { reviews += REVIEW_STEPS.length - s.lc[id].step; });
    const iv = function (mock) { return cat.ivList.filter(function (q) { return !!q.mock === mock && !s.iv[q.id]; }).length; };
    let en = 0;
    cat.enList.forEach(function (l) { const r = s.en[l.id]; en += r ? (r.retold ? 0 : 1) : 2; });
    return { core: core, extra: left.length - core, reviews: reviews, iv: iv(false), mock: iv(true), en: en };
  }

  // ---- 從目標日倒推每週份量；做不完就重新分配 ----
  // mode: ok 照進度｜buffer 用到最後一個月的緩衝｜over 時間上限內排不完｜past 目標日已過
  function weekPlan(state, cat, today) {
    const c = state.settings;
    const ws = weekStart(today);
    const from = ws < c.start && c.start <= today ? c.start : ws;
    const before = fold(state.events.filter(function (e) { return e.d < ws; }), cat);
    const rem = remaining(before, cat);
    const cap = c.hours * 60;
    const weeks = function (a, b) { return Math.max(a <= b ? activeDays(a, b, c.breaks) : 0, 1) / 7; };
    const bufferBy = addDays(c.target, -10);
    const toTarget = weeks(from, c.target);
    const mockFrom = addDays(c.contentBy, 1);
    const mockOpen = from >= mockFrom || addDays(ws, 6) >= mockFrom;

    const rate = function (deadline) {
      const w = weeks(from, deadline);
      const r = {
        lc: rem.core / w, iv: rem.iv / w, en: rem.en / toTarget,
        rv: (rem.reviews + rem.core * REVIEW_STEPS.length) / toTarget,
        mock: mockOpen ? rem.mock / weeks(from > mockFrom ? from : mockFrom, c.target) : 0,
      };
      r.load = r.lc * MIN.lc + r.rv * MIN.rv + r.iv * MIN.iv + r.en * MIN.en + r.mock * MIN.mock;
      return r;
    };

    let mode = "ok", r;
    if (from > c.target) {
      mode = "past";
      r = rate(addDays(from, 27));
    } else {
      r = rate(from <= c.contentBy ? c.contentBy : from <= bufferBy ? bufferBy : c.target);
      if (from > c.contentBy && rem.core + rem.iv > 0) mode = "buffer";
      if (r.load > cap && from <= bufferBy) { r = rate(bufferBy); mode = "buffer"; }
      if (r.load > cap) mode = "over";
    }
    const fit = Math.min(1, cap / Math.max(r.load, 1));
    const weekEnd = addDays(ws, 6);
    const share = activeDays(from, weekEnd, c.breaks) / 7;
    const quota = function (perWeek, left) { return Math.min(left, Math.ceil(perWeek * fit * share - 1e-9)); };
    const spare = Math.max(0, cap - r.load);
    const q = { lc: quota(r.lc, rem.core), iv: quota(r.iv, rem.iv), en: quota(r.en, rem.en), mock: quota(r.mock, rem.mock) };
    // 還有餘裕就提前刷：先補必做題，必做題沒了才是加強題
    const extra = Math.floor((spare * share) / (MIN.lc + REVIEW_STEPS.length * MIN.rv));
    q.lc = Math.min(rem.core, q.lc + extra);
    q.extra = rem.core ? 0 : Math.min(rem.extra, extra);

    const week = { lc: 0, extra: 0, iv: 0, mock: 0, en: 0, rv: 0 };
    const beforeSeen = { lc: before.lc, iv: before.iv };
    const now = fold(state.events, cat);
    Object.keys(now.lc).forEach(function (id) { if (!beforeSeen.lc[id]) week[isCore(cat.lc[id]) ? "lc" : "extra"]++; });
    Object.keys(now.iv).forEach(function (id) { if (!beforeSeen.iv[id]) week[cat.iv[id].mock ? "mock" : "iv"]++; });
    state.events.forEach(function (e) {
      if (e.d < ws || !now.gained[e.i]) return;
      if (e.k === "en" || e.k === "rt") week.en++;
      if (e.k === "rv") week.rv++;
    });
    return {
      mode: mode, quota: q, done: week, from: ws, to: weekEnd, remaining: remaining(now, cat),
      loadHours: Math.round((r.load * fit + (rem.core + rem.extra ? extra : 0) * (MIN.lc + REVIEW_STEPS.length * MIN.rv) / Math.max(share, 1 / 7)) / 6) / 10, needHours: Math.ceil(r.load / 30) / 2,
      allHours: Math.ceil((r.load * toTarget + rem.extra * (MIN.lc + REVIEW_STEPS.length * MIN.rv)) / weeks(from, addDays(c.target, -21)) / 60),
      perWeek: { lc: r.lc * fit, iv: r.iv * fit, en: r.en * fit },
      coreByTarget: Math.min(rem.core, Math.floor(r.lc * fit * toTarget)) + (cat.lcList.filter(isCore).length - rem.core),
      onBreak: inBreak(today, c.breaks),
    };
  }

  // ---- 今天要做什麼 ----
  // 做過 3 題以上，而且至少四成卡過（看提示、看解答、複習忘記）的題型，最多兩個
  function weakTopics(events, cat) {
    const stuck = {}, solved = {}, by = {};
    events.forEach(function (e) {
      if (!cat.lc[e.id] || (e.k !== "lc" && e.k !== "rv")) return;
      if (e.k === "lc") solved[e.id] = true;
      if (e.k === "lc" ? e.how && e.how !== "self" : !e.ok) stuck[e.id] = true;
    });
    Object.keys(solved).forEach(function (id) {
      const t = cat.lc[id].topic, x = by[t] = by[t] || { topic: t, solved: 0, stuck: 0 };
      x.solved++;
      if (stuck[id]) x.stuck++;
    });
    return Object.values(by).filter(function (x) { return x.solved >= 3 && x.stuck / x.solved >= 0.4; })
      .sort(function (a, b) { return b.stuck / b.solved - a.stuck / a.solved || b.solved - a.solved; }).slice(0, 2);
  }
  function dueReviews(s, cat, today) {
    return Object.keys(s.lc).filter(function (id) { return s.lc[id].due && s.lc[id].due <= today; })
      .sort(function (a, b) { return s.lc[a].due < s.lc[b].due ? -1 : s.lc[a].due > s.lc[b].due ? 1 : cat.lc[a].num - cat.lc[b].num; });
  }
  function nextEnglish(s, cat, today) {
    const due = cat.enList.filter(function (l) { const r = s.en[l.id]; return r && !r.retold && diffDays(r.d, today) >= RETELL_AFTER; });
    const fresh = cat.enList.filter(function (l) { return !s.en[l.id]; });
    const newCount = Object.keys(s.en).length;
    const retold = Object.keys(s.en).filter(function (id) { return s.en[id].retold; }).length;
    if (due.length && (!fresh.length || newCount - retold > RETELL_AFTER)) return { kind: "rt", id: due[0].id };
    return fresh.length ? { kind: "en", id: fresh[0].id } : null;
  }
  // 把單字從句子裡挖掉；變化形（deploys、deployed、gets stuck）也要挖得到
  function cloze(text, word) {
    const esc = function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
    const sentences = text.match(/.+?[.?!](?=\s|$)/g), parts = word.split(" "), rest = parts.slice(1).map(function (x) { return "\\s+" + esc(x); }).join("");
    const tries = ["\\b" + esc(word) + "\\w*", "\\b" + esc(parts[0].slice(0, 4)) + "\\w*" + rest];
    for (const t of tries) {
      const re = new RegExp(t, "i"), hit = sentences.find(function (x) { return re.test(x); });
      if (hit) return { before: hit.slice(0, hit.search(re)).trim(), word: hit.match(re)[0], after: hit.slice(hit.search(re) + hit.match(re)[0].length).trim() };
    }
    return null;
  }
  // 今天要複習的單字：到期的先問，再加讀過但還沒問過的，一天最多 20 個
  function dueWords(s, cat, today) {
    const ids = Object.keys(cat.words).filter(function (id) { return s.en[cat.words[id].lesson.id]; });
    const doneToday = ids.filter(function (id) { return s.words[id] && s.words[id].last === today; }).length;
    const due = ids.filter(function (id) { return s.words[id] && s.words[id].due <= today; })
      .sort(function (a, b) { return s.words[a].due < s.words[b].due ? -1 : s.words[a].due > s.words[b].due ? 1 : s.words[a].step - s.words[b].step; });
    const fresh = ids.filter(function (id) { return !s.words[id]; });
    return due.concat(fresh).slice(0, Math.max(0, WORDS_PER_DAY - doneToday));
  }
  function minutes(t, cat) {
    if (t.kind === "iv" || t.k === "iv") return cat.iv[t.id].mock ? MIN.mock : MIN.iv;
    return MIN[{ rt: "en" }[t.kind || t.k] || t.kind || t.k] || 0;
  }
  function todayTasks(state, cat, today) {
    const p = weekPlan(state, cat, today);
    const s = fold(state.events, cat);
    const mine = state.events.filter(function (e) { return e.d === today && s.gained[e.i]; });
    const done = mine.filter(function (e) { return e.k !== "st"; }).map(function (e) { return { kind: e.k, id: e.id, done: true }; });
    const todo = [];
    if (p.onBreak) return { todo: todo, done: done, plan: p };
    const count = function (test) { return mine.filter(test).length; };
    const pace = Math.min(1, (weekday(today) + 1) / 6);
    const owed = function (quota, doneWeek, doneToday, max) {
      const expected = Math.ceil(quota * pace - 1e-9);
      return Math.max(0, Math.min(expected - (doneWeek - doneToday), max) - doneToday);
    };
    if (!count(function (e) { return e.k === "en" || e.k === "rt"; })) {
      const n = nextEnglish(s, cat, today);
      if (n) todo.push(n);
    }
    const reviewsLeft = Math.max(0, maxReviews(state.settings.hours) - count(function (e) { return e.k === "rv"; }));
    dueReviews(s, cat, today).slice(0, reviewsLeft).forEach(function (id) { todo.push({ kind: "rv", id: id }); });

    const candidates = [];
    const offer = function (list, kind, n, quota, doneWeek) {
      list.slice(0, n).forEach(function (x, i) { candidates.push({ task: { kind: kind, id: x.id }, share: (doneWeek + i) / quota }); });
    };
    const newLc = function (core, key) {
      const doneToday = count(function (e) { return e.k === "lc" && isCore(cat.lc[e.id]) === core; });
      offer(cat.lcList.filter(function (x) { return isCore(x) === core && !s.lc[x.id]; }), "lc",
        owed(p.quota[key], p.done[key], doneToday, MAX_NEW_LC_PER_DAY), p.quota[key], p.done[key]);
    };
    newLc(true, "lc");
    if (!p.remaining.core) newLc(false, "extra");
    [false, true].forEach(function (mock) {
      const key = mock ? "mock" : "iv";
      const doneToday = count(function (e) { return e.k === "iv" && !!cat.iv[e.id].mock === mock; });
      offer(cat.ivList.filter(function (q) { return !!q.mock === mock && !s.iv[q.id]; }), "iv",
        owed(p.quota[key], p.done[key], doneToday, 1), p.quota[key], p.done[key]);
    });

    // 一天不超過每週時間的五分之一；這週落後最多的先排
    const limit = Math.max(MIN.mock + MIN.en, state.settings.hours * 60 / DAYS_PER_WEEK);
    let used = mine.concat(todo).reduce(function (n, x) { return n + minutes(x, cat); }, 0);
    candidates.sort(function (a, b) { return a.share - b.share; }).forEach(function (c) {
      const m = minutes(c.task, cat);
      if (used + m > limit) return;
      used += m;
      todo.push(c.task);
    });
    return { todo: todo, done: done, plan: p };
  }

  // ---- 存檔檢查、備份、合併 ----
  const text = function (v, max) { return typeof v === "string" ? v.slice(0, max) : undefined; };
  function cleanEvent(e) {
    if (!e || typeof e !== "object" || typeof e.i !== "string" || !e.i || !isDate(e.d) || KINDS.indexOf(e.k) === -1) return null;
    const o = { i: e.i.slice(0, 40), d: e.d, k: e.k };
    if (["lc", "rv", "en", "rt", "iv", "wd"].indexOf(e.k) !== -1) {
      if (typeof e.id !== "string") return null;
      o.id = e.id.slice(0, 40);
    }
    if (e.k === "lc") { o.how = ["self", "hint", "answer"].indexOf(e.how) === -1 ? "self" : e.how; if (e.say) o.say = text(e.say, 2000); }
    if (e.k === "rv") o.ok = !!e.ok;
    if (e.k === "wd") o.g = [0, 1, 2].indexOf(e.g) === -1 ? 0 : e.g;
    if (e.k === "iv") {
      if (Array.isArray(e.r)) o.r = e.r.slice(0, 8).map(function (x) { return Math.max(0, Math.min(4, +x || 0)); });
      if (Number.isFinite(e.sec)) o.sec = Math.max(0, Math.round(e.sec));
    }
    if (e.t !== undefined && text(e.t, 6000)) o.t = text(e.t, 6000);
    return o;
  }
  function clean(raw, today) {
    const s = defaults(today);
    if (!raw || typeof raw !== "object" || raw.v !== 1 || !Array.isArray(raw.events)) return null;
    const c = raw.settings || {};
    ["start", "contentBy", "target"].forEach(function (k) { if (isDate(c[k])) s.settings[k] = c[k]; });
    if (s.settings.contentBy > s.settings.target) s.settings.contentBy = s.settings.target;
    if (Number.isFinite(c.hours)) s.settings.hours = Math.max(1, Math.min(40, c.hours));
    if (Array.isArray(c.breaks)) s.settings.breaks = c.breaks.filter(function (b) { return Array.isArray(b) && isDate(b[0]) && isDate(b[1]) && b[0] <= b[1]; }).map(function (b) { return [b[0], b[1]]; });
    if (Number.isFinite(c.hair)) s.settings.hair = Math.abs(Math.round(c.hair)) % 3;
    if (Number.isFinite(c.at)) s.settings.at = c.at;
    if (Array.isArray(raw.gone)) s.gone = raw.gone.filter(function (i) { return typeof i === "string"; }).map(function (i) { return i.slice(0, 40); });
    const seen = {};
    s.gone.forEach(function (i) { seen[i] = true; });
    raw.events.forEach(function (e) {
      const o = cleanEvent(e);
      if (o && !seen[o.i]) { seen[o.i] = true; s.events.push(o); }
    });
    return s;
  }
  function merge(mine, theirs) {
    const gone = Array.from(new Set(mine.gone.concat(theirs.gone))).sort(), seen = {};
    gone.forEach(function (i) { seen[i] = true; });
    const events = ordered(mine.events.concat(theirs.events)).filter(function (e) { const had = seen[e.i]; seen[e.i] = true; return !had; });
    const a = mine.settings.at || 0, b = theirs.settings.at || 0;
    // 設定用比較晚改的；都沒改過就用紀錄多的那台，兩台算出來的結果才會一樣
    const order = a - b || mine.events.length - theirs.events.length || (JSON.stringify(mine.settings) < JSON.stringify(theirs.settings) ? 1 : -1);
    const settings = order > 0 ? mine.settings : theirs.settings;
    return { v: 1, settings: settings, events: events, gone: gone };
  }
  function drop(state, test) {
    state.events.filter(test).forEach(function (e) { state.gone.push(e.i); });
    state.events = state.events.filter(function (e) { return !test(e); });
  }
  let seq = 0;
  function newId(now) { return now.getTime().toString(36).padStart(9, "0") + (seq++ % 1296).toString(36).padStart(2, "0") + Math.random().toString(36).slice(2, 6); }

  root.GROW_CORE = {
    cloze: cloze, dueWords: dueWords, drop: drop, WORD_STEPS: WORD_STEPS, WORDS_PER_DAY: WORDS_PER_DAY,
    XP: XP, MIN: MIN, REVIEW_STEPS: REVIEW_STEPS, RETELL_AFTER: RETELL_AFTER, LEVEL_XP: LEVEL_XP, RANKS: RANKS,
    isoLocal: isoLocal, addDays: addDays, diffDays: diffDays, weekday: weekday, weekStart: weekStart, isDate: isDate, activeDays: activeDays,
    defaults: defaults, fold: fold, level: level, catalog: catalog, remaining: remaining, weekPlan: weekPlan,
    weakTopics: weakTopics, dueReviews: dueReviews, nextEnglish: nextEnglish, todayTasks: todayTasks, clean: clean, merge: merge, newId: newId,
  };
})(typeof window !== "undefined" ? window : globalThis);
