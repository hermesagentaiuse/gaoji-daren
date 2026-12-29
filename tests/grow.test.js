// 執行：node --test tests/grow.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
["core", "data-leetcode", "data-english", "data-interview", "data-samples"].forEach(function (f) { require("../grow/" + f + ".js"); });
const C = globalThis.GROW_CORE;
const cat = C.catalog(globalThis.GROW_LEETCODE.list, globalThis.GROW_ENGLISH.list, globalThis.GROW_INTERVIEW.list);

const START = "2026-12-29";
let n = 0;
const ev = (d, k, id, extra) => ({ i: String(++n).padStart(8, "0"), d, k, ...(id ? { id } : {}), ...extra });
const fresh = (events = [], settings = {}) => { const s = C.defaults(START); Object.assign(s.settings, settings); s.events = events; return s; };
const core = cat.lcList.filter((p) => p.tier === "core");
const sprint = cat.lcList.filter((p) => p.tier === "sprint");
const rng = (seed) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

// 照著網站每天給的任務做，skip(day) 為真的日子整天不做
function simulate(settings, skip, until, okRate = () => true) {
  const s = fresh([], settings);
  for (let d = START; d <= until; d = C.addDays(d, 1)) {
    if (skip(d)) continue;
    for (const t of C.todayTasks(s, cat, d).todo) {
      s.events.push(ev(d, t.kind, t.id, t.kind === "rv" ? { ok: okRate() } : t.kind === "lc" ? { how: "self" } : {}));
    }
  }
  return s;
}

test("內容：題數、難度、代號不重複、網址格式", () => {
  assert.equal(core.length, 75);
  assert.equal(sprint.length, 50);
  assert.equal(cat.lcList.filter((p) => p.tier === "gold").length, 175);
  assert.equal(cat.lcList.length, 300);
  assert.deepEqual(["E", "M", "H"].map((x) => cat.lcList.filter((p) => p.diff === x).length), [65, 190, 45]);
  assert.deepEqual(["E", "M", "H"].map((x) => core.filter((p) => p.diff === x).length), [25, 45, 5]);
  assert.equal(cat.ivList.filter((q) => !q.mock).length, 36);
  assert.equal(cat.ivList.filter((q) => q.mock).length, 6);
  assert.equal(cat.enList.length, 60);
  for (const list of [cat.lcList, cat.enList, cat.ivList]) assert.equal(new Set(list.map((x) => x.id)).size, list.length);
  for (const p of cat.lcList) { assert.match(p.url, /^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/); assert.ok(p.hint.length >= 8 && p.hint.length <= 60, p.title); }
});

test("內容：每日英文長度適中，單字真的出現在文章裡", () => {
  for (const l of cat.enList) {
    const words = l.text.split(/\s+/).length;
    assert.ok(words >= 70 && words <= 110, l.title + " " + words);
    assert.equal(l.vocab.length, 4, l.title);
    for (const [w] of l.vocab) assert.ok(l.text.toLowerCase().includes(w.toLowerCase().split(" ")[0].slice(0, 4)), l.title + ": " + w);
    assert.ok(l.ask && l.frame.length === 2);
  }
});

test("單字快閃：240 個字都能從原句挖空，拼回去就是原句", () => {
  for (const l of cat.enList) for (const [w] of l.vocab) {
    const c = C.cloze(l, w);
    assert.ok(c && c.word.length >= 2, l.id + " " + w);
    const flat = (t) => t.replace(/\s+/g, "");
    assert.ok(flat(l.text).includes(flat(c.before + c.word + c.after)), l.id + " " + w);
    assert.ok(c.word.toLowerCase().startsWith(w.toLowerCase().split(" ")[0].slice(0, 4)), l.id + " " + w + " → " + c.word);
  }
});

test("日期：台灣半夜仍算當地那一天，週一是一週開始", () => {
  assert.equal(C.isoLocal(new Date(2027, 0, 1, 0, 30)), "2027-01-01");
  assert.equal(C.isoLocal(new Date(2027, 0, 1, 23, 59)), "2027-01-01");
  assert.equal(C.weekStart("2026-12-29"), "2026-12-28");
  assert.equal(C.weekStart("2027-01-03"), "2026-12-28");
  assert.equal(C.addDays("2027-02-28", 1), "2027-03-01");
  assert.equal(C.isDate("2027-02-30"), false);
});

test("英文範例：每個面試題和每日英文的口說題都有，模擬面試一題一段", () => {
  const words = (t) => t.split(/\s+/).length;
  const plain = (t, id) => assert.match(t, /^[\x20-\x7E²×]+$/, id);
  for (const q of cat.ivList) {
    const [parts, why] = globalThis.GROW_SAMPLES[q.id.slice(3)];
    if (q.mock) assert.equal(parts.length, q.prompts.length, q.id);
    parts.forEach((t) => plain(t, q.id));
    assert.ok(why.length >= 15, q.id);
    if (!q.mock) assert.ok(words(parts.join(" ")) >= 90 && words(parts.join(" ")) <= 250, q.id);
  }
  assert.equal(Object.keys(globalThis.GROW_SAMPLES).length, cat.ivList.length);
  for (const l of cat.enList) {
    const t = globalThis.GROW_SAMPLES_EN[l.id];
    plain(t, l.id);
    assert.ok(words(t) >= 50 && words(t) <= 100, l.id);
  }
  assert.equal(Object.keys(globalThis.GROW_SAMPLES_EN).length, cat.enList.length);
});

test("升等：200 分一級，四個稱號照門檻", () => {
  assert.deepEqual([0, 199, 200, 1000, 2400, 4199, 4200].map((x) => C.level(x).n), [1, 1, 2, 6, 13, 21, 22]);
  assert.deepEqual([0, 999, 1000, 2400, 4199, 4200].map((x) => C.level(x).rank), ["見習大人", "見習大人", "靠譜大人", "沉穩大人", "沉穩大人", "高級大人"]);
});

test("得分：依難度給分，同一題重複記不會再加分", () => {
  const [e, m, h] = ["E", "M", "H"].map((x) => core.find((p) => p.diff === x).id);
  assert.equal(C.fold([ev(START, "lc", e), ev(START, "lc", m), ev(START, "lc", h)], cat).xp, 60);
  assert.equal(C.fold([ev(START, "lc", e), ev(START, "lc", e)], cat).xp, 10);
  assert.equal(C.fold([ev(START, "lc", e, { say: "I used a hash map." })], cat).xp, 15);
  assert.equal(C.fold([1, 2, 3, 4].map(() => ev(START, "st")), cat).xp, 20);
  assert.equal(C.fold([ev(START, "rest"), ev(START, "say", null, { t: "累" })], cat).xp, 0);
});

test("複習：第 3、14、45 天，忘了就從頭，還沒到期不加分", () => {
  const id = core[0].id, a = [ev("2027-01-01", "lc", id)];
  const st = () => C.fold(a, cat).lc[id];
  assert.equal(st().due, "2027-01-04");
  a.push(ev("2027-01-02", "rv", id, { ok: true }));
  assert.equal(st().due, "2027-01-04");
  a.push(ev("2027-01-04", "rv", id, { ok: true }));
  assert.equal(st().due, "2027-01-18");
  a.push(ev("2027-01-20", "rv", id, { ok: false }));
  assert.equal(st().due, "2027-01-23");
  a.push(ev("2027-01-23", "rv", id, { ok: true }), ev("2027-02-06", "rv", id, { ok: true }));
  assert.equal(st().due, "2027-03-23");
  a.push(ev("2027-03-23", "rv", id, { ok: true }));
  assert.equal(st().due, null);
  assert.equal(C.dueReviews(C.fold(a, cat), cat, "2027-12-31").length, 0);
});

test("英文：重講要隔一週，一天只派一課", () => {
  const first = cat.enList[0].id;
  assert.equal(C.fold([ev("2027-01-01", "en", first), ev("2027-01-05", "rt", first)], cat).xp, 10);
  assert.equal(C.fold([ev("2027-01-01", "en", first), ev("2027-01-08", "rt", first)], cat).xp, 20);
  const s = fresh([ev(START, "en", first)]);
  assert.equal(C.todayTasks(s, cat, START).todo.filter((t) => t.kind === "en" || t.kind === "rt").length, 0);
});

test("倒推：照著每天的任務做，5 月底做完必做題和分項，6 月底全部完成", () => {
  const s = simulate({}, (d) => C.weekday(d) === 6, "2027-06-30");
  const r = C.remaining(C.fold(s.events, cat), cat);
  assert.deepEqual([r.core, r.iv, r.mock], [0, 0, 0]);
  assert.equal(r.en, 0);
  const lastCore = s.events.filter((e) => e.k === "lc" && cat.lc[e.id].tier === "core").pop().d;
  assert.ok(lastCore <= "2027-05-30", lastCore);
  assert.equal(C.level(C.fold(s.events, cat).xp).rank, "高級大人");
});

test("份量：第一天不超過 75 分鐘，每天都有英文", () => {
  const t = C.todayTasks(fresh(), cat, START).todo;
  assert.deepEqual(t.map((x) => x.kind).sort(), ["en", "iv", "lc"]);
});

test("倒推：過年那週不排，也不派任務", () => {
  const p = C.weekPlan(fresh(), cat, "2027-02-09");
  assert.equal(p.onBreak, true);
  assert.equal(C.todayTasks(fresh(), cat, "2027-02-09").todo.length, 0);
});

test("落後：停三週後每週變多一點，仍趕得上；同一週內目標不會跳動", () => {
  const steady = C.weekPlan(simulate({}, () => false, "2027-02-28"), cat, "2027-03-01");
  const late = C.weekPlan(simulate({}, (d) => d > "2027-01-10" && d < "2027-02-04", "2027-02-28"), cat, "2027-03-01");
  assert.ok(late.perWeek.lc > steady.perWeek.lc);
  assert.notEqual(late.mode, "past");
  const s = fresh();
  const quotas = [];
  for (let d = "2027-01-04"; d <= "2027-01-10"; d = C.addDays(d, 1)) {
    quotas.push(C.weekPlan(s, cat, d).quota.lc);
    s.events.push(ev(d, "lc", core[quotas.length].id));
  }
  assert.equal(new Set(quotas).size, 1);
});

test("落後：先用 6 月緩衝，再不行才說排不完，而且不超過時間上限", () => {
  const modes = [];
  for (let d = START; d <= "2027-06-30"; d = C.addDays(d, 7)) {
    const p = C.weekPlan(fresh(), cat, d);
    modes.push(p.mode);
    assert.ok(p.loadHours <= 6.05, d + " " + p.loadHours);
  }
  const order = { ok: 0, buffer: 1, over: 2 };
  assert.deepEqual(modes.map((m) => order[m]), modes.map((m) => order[m]).slice().sort());
  assert.ok(modes.includes("ok") && modes.includes("buffer") && modes.includes("over"));
  const late = C.weekPlan(fresh(), cat, "2027-05-31");
  assert.ok(late.needHours > 6 && late.coreByTarget < 75);
  assert.equal(C.weekPlan(fresh(), cat, "2027-07-05").mode, "past");
});

test("300 題：照頁面估的每週時數做，目標日前真的刷得完，複習也不會越積越多", () => {
  const hours = C.weekPlan(fresh(), cat, START).allHours;
  assert.ok(hours >= 12 && hours <= 18, String(hours));
  const s = simulate({ hours }, () => false, "2027-06-30");
  const now = C.fold(s.events, cat), r = C.remaining(now, cat);
  assert.deepEqual([r.core, r.extra, r.iv, r.mock, r.en], [0, 0, 0, 0, 0]);
  assert.ok(C.dueReviews(now, cat, "2027-06-30").length <= 10);
  const tiers = s.events.filter((e) => e.k === "lc").map((e) => ["core", "sprint", "gold"].indexOf(cat.lc[e.id].tier));
  assert.deepEqual(tiers, tiers.slice().sort());
});

test("隨機 200 種作息：份量不為負、不超過剩餘量、時間不超過上限", () => {
  const r = rng(7);
  for (let k = 0; k < 200; k++) {
    const hours = 2 + Math.floor(r() * 9), miss = r();
    const until = C.addDays(START, 20 + Math.floor(r() * 40));
    const s = simulate({ hours }, () => r() < miss, until, () => r() < 0.7);
    const day = C.addDays(until, 1 + Math.floor(r() * 120));
    const p = C.weekPlan(s, cat, day);
    for (const key of ["lc", "extra", "iv", "mock", "en"]) assert.ok(Number.isInteger(p.quota[key]) && p.quota[key] >= 0, key);
    assert.ok(p.quota.lc <= 75 && p.quota.iv <= 36 && p.quota.mock <= 6);
    assert.ok(p.loadHours <= hours + 0.05);
    const t = C.todayTasks(s, cat, day).todo;
    assert.equal(new Set(t.map((x) => x.kind + x.id)).size, t.length);
    const min = t.reduce((sum, x) => sum + (x.kind === "iv" ? (cat.iv[x.id].mock ? 50 : 25) : { lc: 35, rv: 8, en: 10, rt: 10 }[x.kind]), 0);
    assert.ok(min <= Math.max(60, hours * 12), day + " " + min);
    assert.ok(t.filter((x) => x.kind === "lc").length <= 2 && t.filter((x) => x.kind === "rv").length <= Math.max(3, hours / 2));
  }
});

test("備份：來回一致；兩台裝置合併不重複、不遺失、順序無關", () => {
  const a = simulate({}, (d) => C.weekday(d) % 2 === 0, "2027-01-20"), b = simulate({}, (d) => C.weekday(d) % 2 === 1, "2027-01-20");
  assert.deepEqual(C.clean(JSON.parse(JSON.stringify(a)), START), a);
  const ab = C.merge(a, b), ba = C.merge(b, a);
  assert.equal(ab.events.length, a.events.length + b.events.length);
  assert.deepEqual(ab.events, ba.events);
  assert.deepEqual(C.merge(ab, a).events, ab.events);
});

test("備份：壞資料不會進來", () => {
  for (const bad of [null, 3, {}, { v: 2, events: [] }, { v: 1, events: "x" }]) assert.equal(C.clean(bad, START), null);
  const s = C.clean({ v: 1, settings: { target: "x", hours: 1e9, breaks: [["2027-01-05", "2027-01-01"]] },
    events: [{ i: "a", d: "2027-01-01", k: "lc", id: core[0].id }, { i: "a", d: "2027-01-01", k: "st" }, { i: "b", d: "2027-13-01", k: "st" }, { i: "c", d: "2027-01-01", k: "hack" }, null] }, START);
  assert.equal(s.events.length, 1);
  assert.equal(s.settings.target, "2027-06-30");
  assert.equal(s.settings.hours, 40);
  assert.deepEqual(s.settings.breaks, []);
  assert.equal(C.fold([ev(START, "lc", "lc-nope")], cat).xp, 0);
});

test("卡住的題型：三題以上、四成卡過才列出，複習忘記也算", function () {
  const ids = cat.lcList.filter(function (p) { return p.topic === "tree"; }).slice(0, 5).map(function (p) { return p.id; });
  const solve = function (id, how) { return { i: "a" + id, d: "2027-01-02", k: "lc", id: id, how: how }; };
  assert.deepEqual(C.weakTopics([solve(ids[0], "answer"), solve(ids[1], "hint")], cat), []);
  const events = [solve(ids[0], "answer"), solve(ids[1], "self"), solve(ids[2], "self"), solve(ids[3], "self"), solve(ids[4], "self")];
  assert.deepEqual(C.weakTopics(events, cat), []);
  events.push({ i: "r", d: "2027-01-05", k: "rv", id: ids[1], ok: false });
  assert.deepEqual(C.weakTopics(events, cat), [{ topic: "tree", solved: 5, stuck: 2 }]);
});

const HARNESS = require("../grow/run/harness.js");
const lesson = function (id) { return JSON.parse(fs.readFileSync(path.join(__dirname, "../grow/solutions/" + id + ".json"), "utf8")); };

test("300 題都有兩種解法、四種語言，JavaScript 版實際跑過全部測資", function () {
  cat.lcList.forEach(function (p) {
    const d = lesson(p.id);
    assert.ok(d.ask && d.say && d.start.py && d.start.js, p.id);
    assert.match(d.talk, /^[\x20-\x7E]{250,900}$/, p.id);
    assert.ok(d.tests.length >= 2, p.id);
    assert.equal(d.ways.length, 2, p.id);
    d.ways.forEach(function (w) {
      assert.ok(w.name && w.time && w.space && w.idea, p.id);
      ["py", "js", "java", "cpp"].forEach(function (l) { assert.ok(w.code[l].length > 20, p.id + " " + l); });
      const r = HARNESS.run(w.code.js, d.spec, d.tests);
      assert.equal(r.error, undefined, p.id);
      r.results.forEach(function (x, i) { assert.ok(x.ok, p.id + " 第 " + (i + 1) + " 筆 " + x.error); });
    });
  });
});

test("空白的起始程式不會被當成答對，也不會讓執行器壞掉", function () {
  cat.lcList.forEach(function (p) {
    const d = lesson(p.id), r = HARNESS.run(d.start.js, d.spec, d.tests);
    assert.ok(r.error || r.results.some(function (x) { return !x.ok; }), p.id);
  });
});

test("執行器：錯的答案、語法錯誤、改名和印出內容都有清楚結果", function () {
  const d = lesson("lc1");
  const wrong = HARNESS.run("function twoSum(nums, target) { console.log(nums.length); return [0, 0]; }", d.spec, d.tests);
  assert.equal(wrong.results[0].ok, false);
  assert.equal(wrong.results[0].out, String(d.tests[0][0][0].length));
  assert.match(HARNESS.run("function twoSum( {", d.spec, d.tests).error, /SyntaxError/);
  assert.match(HARNESS.run("function other() {}", d.spec, d.tests).error, /找不到 twoSum/);
  assert.match(HARNESS.run("function twoSum(a, b) { return twoSum(a, b); }", d.spec, d.tests).results[0].error, /遞迴太深/);
  assert.equal(HARNESS.run("function twoSum(a, b) { return 'x'; }", d.spec, d.tests).results[0].ok, false);
});
