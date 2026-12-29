// 執行：node --test tests/grow.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
["core", "data-leetcode", "data-english", "data-interview", "data-samples", "data-words", "sync", "qr"].forEach(function (f) { require("../grow/" + f + ".js"); });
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
    const c = C.cloze(l.text, w);
    assert.ok(c && c.word.length >= 2, l.id + " " + w);
    const flat = (t) => t.replace(/\s+/g, "");
    assert.ok(flat(l.text).includes(flat(c.before + c.word + c.after)), l.id + " " + w);
    assert.ok(c.word.toLowerCase().startsWith(w.toLowerCase().split(" ")[0].slice(0, 4)), l.id + " " + w + " → " + c.word);
  }
});

test("單字例句：每個字都有原句中文、一句新例句和它的中文，空格挖的是整個字", () => {
  const W = globalThis.GROW_WORDS;
  assert.deepEqual(Object.keys(W).sort(), Object.keys(cat.words).sort());
  for (const [id, x] of Object.entries(W)) {
    const w = cat.words[id];
    assert.match(x.more, /^[\x20-\x7E]+[.?]$/, id);
    assert.ok(x.more.split(" ").length <= 17, id);
    for (const zh of [x.zh, x.moreZh]) assert.match(zh, /[\u4e00-\u9fff].*[。？]$/, id);
    for (const text of [w.lesson.text, x.more]) {
      const c = C.cloze(text, w.word);
      assert.ok(c && text.includes((c.before + " " + c.word).trim()), `${id} 挖到別的字中間`);
    }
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

test("取消的紀錄：另一台合併後也會消失，不會跑回來", () => {
  const e = ev("2027-01-04", "lc", core[0].id, { how: "self" });
  const pc = fresh([e]), phone = fresh([e, ev("2027-01-05", "lc", core[1].id, { how: "self" })]);
  C.drop(pc, (x) => x.i === e.i);
  for (const m of [C.merge(pc, phone), C.merge(phone, pc)]) assert.deepEqual(m.events.map((x) => x.id), [core[1].id]);
  assert.equal(C.clean({ ...phone, gone: [e.i] }, START).events.length, 1);
});

test("設定：兩台都改過時用比較晚改的，順序無關", () => {
  const a = fresh([ev("2027-01-04", "rest")], { hours: 10, at: 5 }), b = fresh([], { hours: 20, at: 9 });
  assert.equal(C.merge(a, b).settings.hours, 20);
  assert.equal(C.merge(b, a).settings.hours, 20);
  const x = fresh([], { hours: 3 }), y = fresh([], { hours: 4 });
  assert.deepEqual(C.merge(x, y).settings, C.merge(y, x).settings);
});

test("單字：記得越隔越久，模糊退一步，忘了明天再問", () => {
  const lesson = cat.enList[0].id, id = Object.keys(cat.words).find((k) => k.startsWith(lesson + ":"));
  const s = fresh([ev("2027-01-04", "en", lesson)]);
  const word = () => C.fold(s.events, cat).words[id];
  const answer = (d, g) => { s.events.push(ev(d, "wd", id, { g })); return word().due; };
  assert.equal(answer("2027-01-04", 2), "2027-01-05");
  assert.equal(answer("2027-01-04", 2), "2027-01-05", "還沒到期，重複記不算");
  assert.equal(answer("2027-01-05", 2), "2027-01-08");
  assert.equal(answer("2027-01-08", 2), "2027-01-15");
  assert.equal(answer("2027-01-15", 1), "2027-01-18");
  assert.equal(answer("2027-01-18", 0), "2027-01-19");
  assert.equal(C.fold(s.events, cat).xp, C.XP.en, "單字不算分");
  assert.ok(Object.keys(cat.words).length === 240 && Object.keys(cat.words).every((k) => k.length <= 40));
  assert.deepEqual(C.clean(JSON.parse(JSON.stringify(s)), START).events, s.events);
});

test("單字：每天做一課，半年下來每天最多 20 個，不會越積越多", () => {
  const rand = rng(7), s = fresh();
  let late = 0, most = 0;
  for (let i = 0, d = START; i < 180; i++, d = C.addDays(d, 1)) {
    if (cat.enList[i]) s.events.push(ev(d, "en", cat.enList[i].id));
    const ids = C.dueWords(C.fold(s.events, cat), cat, d);
    most = Math.max(most, ids.length);
    ids.forEach((id) => s.events.push(ev(d, "wd", id, { g: rand() < 0.75 ? 2 : rand() < 0.5 ? 1 : 0 })));
    const f = C.fold(s.events, cat);
    assert.equal(C.dueWords(f, cat, d).length, Math.min(C.WORDS_PER_DAY - ids.length, 0) || 0);
    late = Object.values(f.words).filter((w) => C.diffDays(w.due, d) > 7).length;
  }
  const f = C.fold(s.events, cat);
  assert.ok(most <= 20 && late === 0, `${most} ${late}`);
  assert.equal(Object.keys(f.words).length, 240);
});

// 假的 GitHub：只實作同步用到的三個網址，行為照官方文件
function github({ repoPrivate = true, big = false } = {}) {
  const g = { file: null, sha: 0, puts: 0, before: null, fail: null, history: [] };
  const reply = (status, data, headers = {}) => ({ status, ok: status < 300, headers: { get: (k) => headers[k] || null }, json: async () => data });
  g.fetch = async (url, o = {}) => {
    if (g.fail) return g.fail();
    assert.equal(o.headers.Authorization, "Bearer " + "t".repeat(40));
    const p = url.replace("https://api.github.com/repos/me/gaoji-progress", "");
    if (p === url) return reply(404, {});
    if (p === "") return reply(200, { private: repoPrivate, full_name: "me/gaoji-progress" });
    const wrap = (x) => x.replace(/.{60}/g, "$&\n");
    if (p.startsWith("/git/blobs/")) return reply(200, { sha: String(g.sha), encoding: "base64", content: wrap(g.file) });
    if (o.method !== "PUT") return g.file === null ? reply(404, {}) : reply(200, { sha: String(g.sha), encoding: big ? "none" : "base64", content: big ? "" : wrap(g.file) });
    if (g.before) { const f = g.before; g.before = null; await f(); }
    const b = JSON.parse(o.body);
    if ((b.sha || null) !== (g.file === null ? null : String(g.sha))) return reply(409, {});
    g.file = b.content; g.sha++; g.puts++;
    return reply(200, {});
  };
  g.read = () => JSON.parse(globalThis.GROW_SYNC.decode(g.file));
  return g;
}
function device(server, events = []) {
  const box = new Map(), me = { state: fresh(events) };
  me.sync = globalThis.GROW_SYNC.create({
    fetch: server.fetch,
    storage: { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) },
    take: (raw) => {
      const theirs = raw && C.clean(raw, START);
      if (raw && !theirs) return null;
      me.state = C.clean(JSON.parse(JSON.stringify(theirs ? C.merge(me.state, theirs) : me.state)), START);
      const text = JSON.stringify(me.state);
      return { text, changed: !theirs || text !== JSON.stringify(theirs) };
    },
    onStatus: () => {},
  });
  me.join = () => me.sync.connect("https://github.com/me/gaoji-progress.git", " " + "t".repeat(40) + "\n");
  return me;
}
const ids = (s) => s.events.map((e) => e.i).sort();

for (const big of [false, true]) test("同步：兩台都有紀錄，同步後一樣，沒變就不再寫入" + (big ? "（檔案超過 1 MB）" : ""), async () => {
  const g = github({ big }), a = ev("2027-01-04", "lc", core[0].id, { how: "self", say: "中文也要正常 é 🎤" }), b = ev("2027-01-04", "wd", Object.keys(cat.words)[0], { g: 2 });
  const pc = device(g, [a]), phone = device(g, [b]);
  assert.ok(await pc.join() && await phone.join() && await pc.sync.now());
  assert.deepEqual(ids(pc.state), [a.i, b.i].sort());
  assert.deepEqual(pc.state, phone.state);
  assert.deepEqual(g.read(), pc.state);
  const puts = g.puts;
  await pc.sync.now(); await phone.sync.now(); await pc.sync.now();
  assert.equal(g.puts, puts, "沒有新東西就不寫");
});

test("同步：兩台同時寫入，誰都不會蓋掉誰；取消的也會同步", async () => {
  const g = github(), pc = device(g, [ev("2027-01-04", "rest")]), phone = device(g);
  await pc.join(); await phone.join();
  const x = ev("2027-01-05", "rest"), y = ev("2027-01-06", "rest");
  pc.state.events.push(x); phone.state.events.push(y);
  g.before = () => phone.sync.now();
  assert.ok(await pc.sync.now());
  await phone.sync.now();
  assert.equal(g.read().events.length, 3);
  assert.deepEqual(pc.state, phone.state);
  C.drop(phone.state, (e) => e.i === x.i);
  await phone.sync.now(); await pc.sync.now(); await phone.sync.now();
  assert.ok(!ids(pc.state).includes(x.i) && !ids(g.read()).includes(x.i));
});

test("同步：倉庫公開、鑰匙過期、斷網、雲端檔案壞掉，都講清楚而且不丟資料", async () => {
  await assert.rejects(device(github({ repoPrivate: false })).join(), /公開/);
  const g = github(), pc = device(g, [ev("2027-01-04", "rest")]);
  await assert.rejects(pc.sync.connect("沒有斜線", "t".repeat(40)), /帳號/);
  await assert.rejects(pc.sync.connect("me/other", "t".repeat(40)), /找不到/);
  await assert.rejects(pc.sync.connect("me/gaoji-progress", "短"), /不完整/);
  await pc.join();
  const reply = (status, h = {}) => () => ({ status, ok: false, headers: { get: (k) => h[k] || null }, json: async () => ({}) });
  for (const [fail, word] of [[reply(401), /過期/], [reply(403), /寫入/], [reply(403, { "x-ratelimit-remaining": "0" }), /頻繁/], [reply(502), /502/], [() => { throw new TypeError("network"); }, /網路/]]) {
    g.fail = fail;
    assert.equal(await pc.sync.now(), false);
    assert.match(pc.sync.status().error, word);
    assert.equal(pc.state.events.length, 1);
  }
  g.fail = null;
  for (const broken of ["不是 JSON", '{"v":9}', '{"v":1']) {
    g.file = globalThis.GROW_SYNC.encode(broken);
    const puts = g.puts;
    assert.equal(await pc.sync.now(), false);
    assert.match(pc.sync.status().error, /不覆蓋/);
    assert.equal(g.puts, puts);
  }
});

test("同步：QR 碼內容帶得過去，圖的大小正確", () => {
  const S = globalThis.GROW_SYNC.create({ storage: { getItem: () => JSON.stringify({ repo: "me/gaoji.pro_x-1", token: "github_pat_" + "A1_".repeat(27) }) }, onStatus() {} });
  assert.deepEqual(S.open(S.pass()), { repo: "me/gaoji.pro_x-1", token: "github_pat_" + "A1_".repeat(27) });
  assert.ok(!S.pass().includes("/"));
  assert.equal(S.open("亂寫"), null);
  const g = globalThis.GROW_QR.make("x".repeat(200));
  assert.equal(g.length, 9 * 4 + 17);
  assert.ok(g.every((row) => row.every((c) => c === 0 || c === 1)));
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
