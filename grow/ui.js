// 養成系統的畫面：首頁養成區、#/career 計畫、#/leetcode、#/english、#/interview
(function () {
  const C = window.GROW_CORE, LC = window.GROW_LEETCODE, EN = window.GROW_ENGLISH, IV = window.GROW_INTERVIEW, ROOM = window.GROW_ROOM, LAB = window.GROW_LAB, QR = window.GROW_QR;
  const VERSION = new URL(document.currentScript.src).searchParams.get("v");
  const cat = C.catalog(LC.list, EN.list, IV.list);
  const KEY = "gaoji-daren-grow", BACKUP_KEY = "gaoji-daren-grow-backup";
  const SAMPLES = window.GROW_SAMPLES, SAMPLES_EN = window.GROW_SAMPLES_EN, WORDS = window.GROW_WORDS, PATTERNS = window.GROW_PATTERNS;
  const DIFF = { E: "Easy", M: "Medium", H: "Hard" };
  const diffTag = function (p) { return '<i class="g-diff g-d' + p.diff + '">' + DIFF[p.diff] + "</i>"; };
  const HOW = { self: "自己解出來", hint: "看了提示", answer: "看了解答" };
  const SMALL = ["站起來伸展一下", "慢慢喝完一杯水", "深呼吸 2 分鐘", "寫下今天做得不錯的一件事", "把桌面清出一小塊", "大聲唸一句英文", "想一題做過的 LeetCode，用一句話講解法", "把運動鞋擺到門口", "寫下明天最重要的一件事", "傳一句問候給朋友"];
  const esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  const today = function () { return C.isoLocal(new Date()); };
  const md = function (d) { return +d.slice(5, 7) + "/" + +d.slice(8); };

  // ---- 存檔 ----
  let storageOk = true, state = load();
  let gift = "", fresh = null, redraw = function () {};
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return (raw && C.clean(JSON.parse(raw), today())) || C.defaults(today());
    } catch (e) { storageOk = false; return C.defaults(today()); }
  }
  function write(next) {
    try { localStorage.setItem(KEY, JSON.stringify(next)); storageOk = true; } catch (e) { storageOk = false; }
    state = next;
  }
  // 改進度的唯一入口；不重畫畫面
  function save(fn) {
    if (storageOk) state = load(); // 另一個分頁可能剛寫過
    const old = JSON.stringify(state.settings);
    fn(state);
    if (JSON.stringify(state.settings) !== old) state.settings.at = Date.now(); // 兩台都改過設定時，用比較晚改的
    write(state);
    SYNC.changed();
  }
  function change(fn) {
    if (storageOk) state = load();
    const before = fold().xp;
    save(fn);
    const after = fold().xp;
    const reached = ROOM.REWARDS.filter(function (r) { return r[0] > before && r[0] <= after; }).pop();
    const up = C.level(after).n > C.level(before).n;
    fresh = reached || null;
    gift = after > before ? "＋" + (after - before) + " 分。" + (up ? "升到等級 " + C.level(after).n + "！" : "") + (reached ? "你得到了" + reached[2] + "。" : "") : "";
    redraw();
    fresh = null;
    if (gift) toast(gift);
  }
  const entry = function (k, id, extra) { return Object.assign({ i: C.newId(new Date()), d: today(), k: k }, id ? { id: id } : {}, extra); };
  const record = function (k, id, extra) { change(function (s) { s.events.push(entry(k, id, extra)); }); };
  const fold = function () { return C.fold(state.events, cat); };
  // 別的分頁或別台裝置帶來新進度：正在打字、複習單字時先不重畫
  const refresh = function () { if (!document.querySelector(".page textarea, .g-word")) redraw(); };
  window.addEventListener("storage", function (e) { if (e.key !== KEY) return; state = load(); refresh(); });

  // ---- 同步 ----
  const SYNC = window.GROW_SYNC.create({
    fetch: function (url, o) { return fetch(url, o); },
    storage: { getItem: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, setItem: function (k, v) { localStorage.setItem(k, v); }, removeItem: function (k) { localStorage.removeItem(k); } },
    take: function (raw) {
      const theirs = raw && C.clean(raw, today());
      if (raw && !theirs) return null;
      if (storageOk) state = load();
      const before = JSON.stringify(state), next = theirs ? C.merge(state, theirs) : state, text = JSON.stringify(next);
      if (text !== before) { write(next); refresh(); }
      return { text: text, changed: !theirs || text !== JSON.stringify(theirs) };
    },
    onStatus: function () { const el = document.getElementById("g-syncnow"); if (el) el.textContent = syncText(); },
  });
  function syncText() {
    const x = SYNC.status();
    return x.busy ? "同步中…" : x.error ? x.error : x.at ? "已同步，" + new Date(x.at).toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }) : "還沒同步過";
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) SYNC.leaving(); else SYNC.back(); });
  window.addEventListener("online", function () { SYNC.now(); });

  function toast(msg) {
    let t = document.getElementById("g-toast");
    if (!t) { t = document.createElement("div"); t.id = "g-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg;
    t.className = "on";
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.className = ""; }, 4000);
  }

  // ---- 共用小零件 ----
  const bar = function (now, all) { return '<span class="g-bar"><i style="width:' + (all ? Math.min(100, now / all * 100) : 0) + '%"></i></span>'; };
  const head = function (title, sub, back) {
    return '<div class="page-head">' + (back ? '<a class="back-link" href="' + back[0] + '">← ' + esc(back[1]) + "</a>" : "") + "<h2>" + title + '</h2><p class="page-sub">' + sub + "</p></div>";
  };
  function speak(text, rate) {
    if (!window.speechSynthesis) { toast("這個瀏覽器不能朗讀。"); return; }
    speechSynthesis.cancel();
    const v = speechSynthesis.getVoices().find(function (x) { return /^en[-_]US/.test(x.lang); });
    [].concat(text).forEach(function (part) {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = "en-US";
      u.rate = rate || 1;
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    });
  }
  const BACKUP_DAYS = 14;
  function backupNote(d) {
    if (state.events.length < 20 || (SYNC.repo() && !SYNC.status().error)) return "";
    let last = null;
    try { last = localStorage.getItem(BACKUP_KEY); } catch (e) { return ""; }
    if (last && C.diffDays(last, d) < BACKUP_DAYS) return "";
    return '<p class="g-note">' + (last ? "上次備份是 " + md(last) : "進度還沒備份過") + '，清掉瀏覽器資料就會不見。<a class="g-link" href="#/career">去設定同步或備份</a></p>';
  }
  const warn = function () { return storageOk ? "" : '<p class="g-note g-warn">這個瀏覽器現在不能存檔，關掉分頁紀錄就會消失。</p>'; };
  const taskInfo = function (t) {
    if (t.kind === "lc") { const p = cat.lc[t.id]; return { icon: "💻", label: "LeetCode 新題", tag: diffTag(p), title: p.num + ". " + p.title, href: "#/leetcode/" + t.id, min: C.MIN.lc }; }
    if (t.kind === "rv") { const p = cat.lc[t.id]; return { icon: "🔁", label: "複習", tag: diffTag(p), title: p.num + ". " + p.title, href: "#/leetcode/" + t.id, min: C.MIN.rv }; }
    if (t.kind === "en") return { icon: "🗣️", label: "每日英文", title: cat.en[t.id].title, href: "#/english/" + t.id, min: C.MIN.en };
    if (t.kind === "rt") return { icon: "🗣️", label: "用自己的話重講", title: cat.en[t.id].title, href: "#/english/" + t.id, min: C.MIN.en };
    if (t.kind === "iv") { const q = cat.iv[t.id]; return { icon: "🎤", label: q.stageName, title: q.title, href: "#/interview/" + t.id, min: q.mock ? C.MIN.mock : C.MIN.iv }; }
    return null;
  };
  function planText(p) {
    const c = state.settings;
    if (p.onBreak) return "這幾天排了休息，不派任務。想做還是可以做，照樣算分。";
    if (p.mode === "past") return "目標日已經過了。東西都還在，到「計畫」頁選一個新的日期就會重新分配。";
    if (p.mode === "over") return "照每週 " + c.hours + " 小時，到 " + md(c.target) + " 大約能做完 " + p.coreByTarget + " 題必做。想全部做完，要每週約 " + p.needHours + " 小時，或把目標日往後移。兩種都可以在「計畫」頁改。";
    if (p.mode === "buffer") return "前面少做的，已經分到 6 月的緩衝裡。照現在的份量，" + md(c.target) + " 前還是做得完。";
    return "照現在的份量，" + md(c.contentBy) + " 前做完必做題和分項練習，剩下的時間留給模擬面試。";
  }
  function weekLine(p) {
    const parts = [["LeetCode 新題", p.done.lc, p.quota.lc], ["英文", p.done.en, p.quota.en], ["面試練習", p.done.iv, p.quota.iv], ["模擬面試", p.done.mock, p.quota.mock], ["加強題", p.done.extra, p.quota.extra]];
    return parts.filter(function (x) { return x[2] || x[1]; }).map(function (x) { return '<li><span>' + x[0] + "</span>" + bar(x[1], x[2]) + "<b>" + x[1] + " / " + x[2] + "</b></li>"; }).join("");
  }
  const lines = function (s) {
    const core = LC.list.filter(function (p) { return p.tier === "core"; });
    const all = LC.list.filter(function (p) { return s.lc[p.id]; }).length;
    return [
      ["💻", "LeetCode 必做", core.filter(function (p) { return s.lc[p.id]; }).length, core.length, "#/leetcode"],
      ["🏆", "黃金 300 題", all, LC.list.length, "#/leetcode"],
      ["🗣️", "每日英文", Object.keys(s.en).reduce(function (n, k) { return n + (s.en[k].retold ? 2 : 1); }, 0), EN.list.length * 2, "#/english"],
      ["🎤", "英文面試", Object.keys(s.iv).length, IV.list.length, "#/interview"],
    ];
  };

  // ---- 首頁 ----
  let smallSkip = 0, showSmall = false;
  function renderHome(box) {
    const d = today(), s = fold(), t = C.todayTasks(state, cat, d), L = C.level(s.xp);
    const rank = C.RANKS.map(function (r) { return r[1]; }).indexOf(L.rank);
    const next = ROOM.REWARDS.find(function (r) { return r[0] > s.xp; });
    const day = s.days[d] || { n: 0, rest: false };
    const left = C.diffDays(d, state.settings.target);
    const small = SMALL[(C.diffDays("2026-01-01", d) + smallSkip) % SMALL.length];
    const total = t.todo.reduce(function (n, x) { return n + taskInfo(x).min; }, 0);
    const row = function (x) {
      const i = taskInfo(x);
      return '<li class="' + (x.done ? "done" : "") + '"><a href="' + i.href + '"><span class="g-ico">' + i.icon + '</span><span><small>' + esc(i.label) + (i.tag || "") + "</small>" + esc(i.title) + "</span><em>" + (x.done ? "完成" : i.min + " 分") + "</em></a></li>";
    };
    let last = 0;
    const week = [6, 5, 4, 3, 2, 1, 0].map(function (n) {
      const k = C.addDays(d, -n), x = s.days[k], on = x && x.n;
      if (on) last++;
      const word = on ? "有做" : x && x.rest ? "休息" : "沒有紀錄";
      return '<div><b role="img" aria-label="' + md(k) + " " + word + '" class="' + (on ? "on" : x && x.rest ? "rest" : "") + '">' + (on ? "修" : x && x.rest ? "休" : "") + "</b>" + (n ? "日一二三四五六"[(C.weekday(k) + 1) % 7] : "今天") + "</div>";
    }).join("");
    const heading = t.todo.length ? "今天做這幾件" : day.n ? "今天的都做完了" : t.plan.onBreak ? "這幾天休息" : "今天沒有排任務";
    box.innerHTML = '<section class="g-panel" aria-label="養成進度"><div class="g-hero"><div class="g-room"><button type="button" data-act="hair">換髮型</button></div><div class="g-now">' +
      '<p class="g-note">目標：外商軟體工程師／SRE' + (left >= 0 ? "，還有 " + left + " 天" : "") + "</p><h2>" + heading + "</h2>" +
      (gift ? '<p class="g-gift">' + esc(gift) + "</p>" : "") +
      '<ul class="g-tasks">' + t.todo.map(row).join("") + t.done.map(row).join("") + "</ul>" +
      (t.todo.length ? '<p class="g-note">大約 ' + total + " 分鐘。做一件也算數，沒做完會自動重新分配。</p>" : "") +
      (wordCount(s).due ? wordsLink(s) : "") +
      (day.rest && !day.n ? '<p class="g-box">今天休息。不扣分，明天再來。 <button type="button" data-act="unrest">還是想做</button></p>' :
        showSmall ? '<div class="g-box"><b>那就做一件 2 分鐘的：</b><p class="g-small">' + esc(small) + '</p><div class="g-row"><button type="button" class="g-main" data-act="small">做完了</button><button type="button" data-act="swap">換一件</button><button type="button" data-act="rest">今天休息</button></div></div>' :
          '<div class="g-row"><button type="button" data-act="tired">今天沒力氣</button><a class="g-link" href="#/career">看整個計畫</a></div>') +
      warn() + backupNote(d) + "</div></div>" +
      '<div class="g-level"><div><strong>等級 ' + L.n + "　" + L.rank + "</strong><span>" + s.xp + " 分</span></div>" + bar(L.into, L.need) +
      "<p>" + (next ? "再 " + (next[0] - s.xp) + " 分，得到" + next[2] : "房間都齊了，再 " + (L.need - L.into) + " 分升下一級") + "。分數只加不扣。</p></div>" +
      '<div class="g-two"><div><h3>三條技能線</h3><ul class="g-lines">' + lines(s).map(function (x) { return '<li><a href="' + x[4] + '"><span>' + x[0] + " " + x[1] + "</span>" + bar(x[2], x[3]) + "<b>" + x[2] + " / " + x[3] + "</b></a></li>"; }).join("") + "</ul></div>" +
      "<div><h3>最近 7 天做了 " + last + ' 天</h3><div class="g-week">' + week + '</div><p class="g-note">' + esc(planText(t.plan)) + "</p></div></div></section>";
    ROOM.draw(box.querySelector(".g-room"), s.xp, rank, state.settings.hair, fresh);
    box.onclick = function (e) {
      const act = e.target.dataset && e.target.dataset.act;
      if (!act) return;
      if (act === "tired") { showSmall = true; redraw(); }
      if (act === "swap") { smallSkip++; redraw(); }
      if (act === "small") { showSmall = false; record("st", null, { t: small }); }
      if (act === "rest") { showSmall = false; record("rest"); }
      if (act === "unrest") change(function (st) { C.drop(st, function (x) { return x.k === "rest" && x.d === d; }); });
      if (act === "hair") change(function (st) { st.settings.hair = ((st.settings.hair || 0) + 1) % 3; });
    };
  }

  // ---- 計畫頁 ----
  let scanned = ""; // 從另一台的 QR 碼帶進來、還沒按「接上」的鑰匙
  const NEW_REPO = "https://github.com/new?name=gaoji-progress&visibility=private&description=" + encodeURIComponent("自我修養網站的進度");
  const NEW_TOKEN = "https://github.com/settings/personal-access-tokens/new?name=gaoji-progress&expires_in=366&contents=write&description=" + encodeURIComponent("只給自我修養網站同步進度用");
  function syncHtml() {
    const repo = SYNC.repo(), got = scanned && SYNC.open(scanned);
    if (got) return '<section class="g-card" id="g-sync"><h3>要把這台接上同步嗎？</h3><p>進度會存到 <b>' + esc(got.repo) + "</b>。這台原本的紀錄會合併進去，不會不見。不認得這個名稱就不要接。</p><div class=\"g-row\"><button type=\"button\" class=\"g-main\" data-sync=\"accept\">接上</button><button type=\"button\" data-sync=\"refuse\">不要</button><span id=\"g-syncmsg\" role=\"status\"></span></div></section>";
    if (repo) return '<section class="g-card" id="g-sync"><h3>手機和電腦同步</h3><p><span id="g-syncnow" role="status">' + esc(syncText()) + '</span></p><p class="g-note">存在你的私人倉庫 ' + esc(repo) + '。打開網站和記下進度時會自動同步。</p><div class="g-row"><button type="button" class="g-main" data-sync="show">接上另一台裝置</button><button type="button" data-sync="now">立刻同步</button><button type="button" data-sync="stop">這台停止同步</button></div><div id="g-qr"></div></section>';
    return '<section class="g-card" id="g-sync"><h3>手機和電腦同步</h3><p>設定一次大約 3 分鐘，之後兩邊會自動同步。進度存在你自己的 GitHub 私人倉庫，別人看不到。</p><ol class="g-setup">' +
      '<li><a href="' + NEW_REPO + '" target="_blank" rel="noopener">建立私人倉庫 ↗</a><small>名稱已經填好。確認選的是 Private，再按 Create repository。</small></li>' +
      '<li><a href="' + NEW_TOKEN + '" target="_blank" rel="noopener">建立鑰匙 ↗</a><small>Repository access 選 Only select repositories，再選 gaoji-progress。權限已經填好，按 Generate token，然後複製那串字。</small></li>' +
      '<li>貼到這裡<form id="g-syncform" class="g-form"><label>倉庫（帳號/倉庫名稱）<input id="g-repo" placeholder="你的帳號/gaoji-progress" autocapitalize="off" autocomplete="off" spellcheck="false" required></label><label>鑰匙<input id="g-token" type="password" autocomplete="off" placeholder="github_pat_…" required></label><div class="g-row"><button class="g-main">接上</button><span id="g-syncmsg" role="status"></span></div></form></li></ol>' +
      '<p class="g-note">鑰匙只存在這台裝置，而且只能動這一個倉庫。電腦接好後，手機掃一下就能接上，不用再打一次。</p></section>';
  }
  function mountSync(box) {
    const el = box.querySelector("#g-sync"), got = scanned && SYNC.open(scanned);
    const drawSync = function () { scanned = ""; el.outerHTML = syncHtml(); mountSync(box); };
    const link = function (repo, token) {
      const msg = el.querySelector("#g-syncmsg");
      msg.textContent = "連線中…";
      SYNC.connect(repo, token).then(function (ok) { toast(ok ? "接上了，進度已經同步。" : SYNC.status().error); drawSync(); }, function (e) { if (!e.plain) console.error(e); msg.textContent = e.plain ? e.message : "沒有接上，再試一次。"; });
    };
    const form = el.querySelector("form");
    if (form) form.onsubmit = function (e) { e.preventDefault(); link(el.querySelector("#g-repo").value, el.querySelector("#g-token").value); };
    el.onclick = function (e) {
      const act = e.target.dataset && e.target.dataset.sync;
      if (act === "accept") link(got.repo, got.token);
      if (act === "refuse") drawSync();
      if (act === "now") SYNC.now();
      if (act === "stop" && confirm("這台不再同步。這台和倉庫裡的紀錄都會留著。確定嗎？")) { SYNC.stop(); drawSync(); }
      if (act === "show") {
        const at = el.querySelector("#g-qr");
        at.innerHTML = at.innerHTML ? "" : '<div class="g-qr">' + QR.svg(location.origin + location.pathname + "#/career/k-" + SYNC.pass()) + "</div><p>用另一台的相機掃這張圖，打開後按「接上」。</p><p class=\"g-note g-warn\">這張圖等於鑰匙，不要截圖或傳給別人。</p>";
      }
    };
  }
  function renderCareer(box) {
    const s = fold(), p = C.weekPlan(state, cat, today()), c = state.settings, L = C.level(s.xp);
    let last = null;
    try { last = localStorage.getItem(BACKUP_KEY); } catch (e) { storageOk = false; }
    const field = function (id, label, type, value, extra) { return '<label>' + label + '<input id="' + id + '" type="' + type + '" value="' + esc(value) + '" ' + (extra || "") + "></label>"; };
    box.innerHTML = '<div class="page">' + head("🎯 外商之路", "一個方向：在 " + c.target.replace(/-/g, "/") + " 前，準備好外商軟體工程師或 SRE 的英文面試，最高目標是 Google。") + warn() +
      '<section class="g-card"><h3>這週（' + md(p.from) + "–" + md(p.to) + '）</h3><ul class="g-lines g-quota">' + weekLine(p) + "</ul><p>" + esc(planText(p)) + "</p>" +
      '<p class="g-note">這樣一週大約 ' + p.loadHours + " 小時，已經包含複習。每週一重新計算一次，週中不會突然變多。</p></section>" +
      '<section class="g-card"><h3>三個階段</h3><ol class="g-stages"><li><b>現在到 ' + md(c.contentBy) + "：打底</b>每天一課英文，每週穩定刷新題，分項練面試。</li><li><b>" + md(C.addDays(c.contentBy, 1)) + " 到 " + md(c.target) + "：模擬</b>6 場完整模擬，複習忘掉的題目，也是補進度的緩衝。</li><li><b>行有餘力：衝 Google</b>必做題做完後，會接著排 50 題 Google 常見的加強題，再來是補滿黃金 300 題的 175 題。</li></ol>" +
      '<p class="g-note">75 題必做是基本功，做完能應付大多數外商的程式面試。Google 的題目通常更難，想以它為目標，加強題也要排進來。' + (p.remaining.extra && p.mode !== "past" ? "300 題全部刷完是額外目標：要在 " + md(c.target) + " 前做到，連同英文和複習，每週大約要 " + p.allHours + " 小時。時間不夠時，先把必做題練熟比較重要。" : "") + '</p><p class="g-note">SRE 除了寫程式，還會考 Linux、網路、故障排查和要算出機器數量的系統設計，這些都放在英文面試和每日英文裡。</p></section>' +
      '<section class="g-card"><h3>調整計畫</h3><form id="g-set" class="g-form">' + field("g-hours", "每週能花幾小時", "number", c.hours, 'min="1" max="40" step="0.5" required') + field("g-content", "新題和分項練習做完的日子", "date", c.contentBy, "required") + field("g-target", "目標日", "date", c.target, "required") +
      '<fieldset><legend>不排任務的日子，例如過年、口試</legend><ul id="g-breaks">' + c.breaks.map(function (b, i) { return "<li>" + b[0].replace(/-/g, "/") + " 到 " + b[1].replace(/-/g, "/") + ' <button type="button" data-del="' + i + '">拿掉</button></li>'; }).join("") + "</ul>" +
      '<div class="g-row"><input type="date" id="g-b1" aria-label="休息開始"><span>到</span><input type="date" id="g-b2" aria-label="休息結束"><button type="button" id="g-badd">加入</button></div></fieldset>' +
      '<div class="g-row"><button class="g-main">儲存並重新分配</button><span id="g-setmsg" role="status"></span></div></form></section>' +
      '<section class="g-card"><h3>等級怎麼算</h3><p>現在是等級 ' + L.n + "「" + L.rank + "」，共 " + s.xp + ' 分。每 200 分升一級，漏掉不扣分。</p><table class="g-table"><tr><th>做什麼</th><th>得分</th></tr><tr><td>LeetCode 新題（Easy／Medium／Hard）</td><td>10／20／30</td></tr><tr><td>同一題用英文寫下解法</td><td>5</td></tr><tr><td>到期的複習</td><td>5</td></tr><tr><td>每日英文、一週後重講</td><td>各 10</td></tr><tr><td>英文面試分項練習</td><td>15</td></tr><tr><td>完整模擬面試</td><td>40</td></tr><tr><td>2 分鐘小步（一天最多算兩次）</td><td>10</td></tr></table><p class="g-note">稱號：' + C.RANKS.map(function (r) { return r[1] + " " + r[0] + " 分"; }).join("、") + "。兩條線都照計畫做完，剛好會升上高級大人。</p></section>" +
      '' + syncHtml() + '<section class="g-card"><h3>手動備份</h3><p>不想用同步，也可以自己下載備份，再到另一台匯入。匯入時會<b>合併</b>，兩邊做過的都會留著。錄音和寫到一半的程式不會同步，也不在備份裡。</p><div class="g-row"><button type="button" id="g-dl" class="g-main">下載備份檔</button><button type="button" id="g-copy">複製進度碼</button><label class="g-file">匯入備份檔<input type="file" id="g-up" accept=".json,application/json"></label></div><textarea id="g-code" rows="3" aria-label="進度碼" placeholder="也可以把進度碼貼在這裡"></textarea><div class="g-row"><button type="button" id="g-load">匯入上面的進度碼</button><span id="g-bmsg" role="status">' + (last ? "上次備份：" + esc(last) : "還沒有備份過") + '</span></div><p class="g-note">iPhone 的 Safari 可能會清掉很久沒打開的網站紀錄，沒有接同步的話，建議每兩週備份一次。</p></section></div>';
    mountSync(box);
    const $ = function (id) { return document.getElementById(id); };
    $("g-set").onsubmit = function (e) {
      e.preventDefault();
      const content = $("g-content").value, target = $("g-target").value;
      if (content > target) { $("g-setmsg").textContent = "做完的日子要在目標日之前。"; return; }
      change(function (st) { Object.assign(st.settings, { hours: +$("g-hours").value, contentBy: content, target: target }); });
      toast("已重新分配。");
    };
    $("g-badd").onclick = function () {
      const a = $("g-b1").value, b = $("g-b2").value;
      if (!a || !b || a > b) { $("g-setmsg").textContent = "請選開始和結束的日子。"; return; }
      change(function (st) { st.settings.breaks.push([a, b]); st.settings.breaks.sort(); });
    };
    $("g-breaks").onclick = function (e) { const i = e.target.dataset.del; if (i !== undefined) change(function (st) { st.settings.breaks.splice(+i, 1); }); };
    const saved = function (msg) { try { localStorage.setItem(BACKUP_KEY, today()); } catch (e) { storageOk = false; } $("g-bmsg").textContent = msg; };
    const bring = function (textValue) {
      let next = null;
      try { next = C.clean(JSON.parse(textValue), today()); } catch (e) { next = null; }
      if (!next) { $("g-bmsg").textContent = "這份備份讀不出來，原本的紀錄沒有變。"; return; }
      const n = state.events.length;
      change(function (st) { const m = C.merge(st, next); Object.assign(st, m); });
      toast("匯入完成，多了 " + (state.events.length - n) + " 筆紀錄。");
    };
    const encode = window.GROW_SYNC.encode, decode = window.GROW_SYNC.decode;
    $("g-dl").onclick = function () {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: "application/json" }));
      a.download = "gaoji-daren-" + today() + ".json";
      a.click();
      URL.revokeObjectURL(a.href);
      saved("已下載備份檔。");
    };
    $("g-copy").onclick = function () {
      const code = encode(JSON.stringify(state));
      $("g-code").value = code;
      navigator.clipboard.writeText(code).then(function () { saved("已複製，到另一台貼上。"); }, function () { $("g-code").select(); $("g-bmsg").textContent = "請手動複製框裡的進度碼。"; });
    };
    $("g-load").onclick = function () { let t = ""; try { t = decode($("g-code").value); } catch (e) { t = ""; } bring(t); };
    $("g-up").onchange = function (e) { const f = e.target.files[0]; if (f) f.text().then(bring); };
  }

  // ---- LeetCode ----
  const STAGES = [["前 5 分鐘", "問清楚題目", "Before I start, can I check a few things about the input?"], ["5 到 15 分鐘", "先講暴力解，再講更好的", "The simple way would be … We can do better by …"], ["15 到 35 分鐘", "邊寫邊說每一步的理由", "I'm using a … here because …"], ["最後 10 分鐘", "拿小例子走一遍，講複雜度", "Let me trace through a small example."]];
  let lcTier = "core", lcDiff = "", drawn = null;
  const FOUND_MAX = 8;
  const clueHtml = function (id) {
    const p = PATTERNS[id];
    return '<details class="g-clues"><summary>看到什麼線索，會想到這一類</summary><dl>' + p.clues.map(function (c) { return "<div><dt>" + esc(c[0]) + "</dt><dd>" + esc(c[1]) + "</dd></div>"; }).join("") + '</dl><p>面試時說明理由：<span lang="en">' + esc(p.say) + "</span></p></details>";
  };
  function find(word) {
    const w = word.trim().toLowerCase();
    if (!w) return [];
    if (/^\d+$/.test(w)) return LC.list.filter(function (p) { return String(p.num).indexOf(w) === 0; }).sort(function (a, b) { return a.num - b.num; });
    return LC.list.filter(function (p) { return (p.title.toLowerCase() + " " + p.topicName).indexOf(w) >= 0; });
  }
  function renderLeetcode(box, openId) {
    const s = fold(), d = today(), due = C.dueReviews(s, cat, d);
    const open = cat.lc[openId];
    if (!open) drawn = null;
    const blind = open && drawn === open.id;
    if (open && lcTier !== "all") lcTier = open.tier;
    if (open && lcDiff && lcDiff !== open.diff) lcDiff = "";
    const item = function (p) {
      const r = s.lc[p.id], isDue = r && r.due && r.due <= d, isOpen = open === p;
      const status = r ? (isDue ? "該複習了" : r.due ? "下次複習 " + md(r.due) : "學會了") : "";
      let html = '<li id="' + p.id + '" class="g-prob' + (r ? " done" : "") + (isOpen ? " open" : "") + '"><a class="g-prob-head" href="#/leetcode' + (isOpen ? "" : "/" + p.id) + '"><b>' + p.num + '</b><span>' + esc(p.title) + '</span>' + diffTag(p) + "<em" + (isDue ? ' class="due"' : "") + ">" + status + "</em></a>";
      if (isOpen) {
        html += '<div class="g-prob-body"><div class="g-row"><a class="btn" target="_blank" rel="noopener" href="' + p.url + '">到 LeetCode 作答 ↗</a><details><summary>卡住了，看提示</summary><p>' + esc(p.hint) + '</p></details></div><div id="g-lab" class="g-lab"></div>';
        if (!r) {
          html += '<form id="g-lc"><fieldset><legend>怎麼做出來的</legend><div class="g-row">' + Object.keys(HOW).map(function (h, i) { return '<label class="g-pick"><input type="radio" name="how" value="' + h + '"' + ((LAB.seen(p.id) ? h === "answer" : !i) ? " checked" : "") + ">" + HOW[h] + "</label>"; }).join("") + '</div></fieldset><label>用英文寫一兩句解法（選填，＋5 分，範例在「最優解」裡）<textarea name="say" rows="3" maxlength="2000" placeholder="I used a hash map to …"></textarea></label><button class="g-main">做完了，記下來</button></form>';
        } else {
          const e = state.events.find(function (x) { return x.k === "lc" && x.id === p.id; });
          html += '<p class="g-note">' + md(r.d) + " 完成，" + HOW[r.how || "self"] + "。</p>" + (e && e.say ? '<blockquote lang="en">' + esc(e.say) + "</blockquote>" : "");
          if (isDue) html += '<div class="g-box"><b>不看筆記，先在腦中講一遍解法和複雜度。</b><div class="g-row"><button type="button" class="g-main" data-rv="1">記得</button><button type="button" data-rv="0">忘了，三天後再來</button></div></div>';
          const mine = state.events.filter(function (x) { return x.id === p.id && x.d === d && (x.k === "lc" || x.k === "rv"); }).pop();
          if (mine) html += '<button type="button" class="g-undo" data-undo="' + esc(mine.i) + '">按錯了，取消今天這筆</button>';
        }
        html += "</div>";
      }
      return html + "</li>";
    };
    const inTier = function (id) { return LC.list.filter(function (p) { return id === "all" || p.tier === id; }); };
    const list = inTier(lcTier).filter(function (p) { return !lcDiff || p.diff === lcDiff; });
    const weak = C.weakTopics(state.events, cat);
    const topicName = function (id) { return LC.topics.find(function (t) { return t.id === id; }).name; };
    const solved = function (l) { return l.filter(function (p) { return s.lc[p.id]; }).length; };
    const tab = function (id, name) { const l = inTier(id); return '<button type="button" data-tier="' + id + '" aria-pressed="' + (lcTier === id) + '">' + name + " " + solved(l) + "/" + l.length + "</button>"; };
    const pick = function (id, name) { const l = inTier(lcTier).filter(function (p) { return !id || p.diff === id; }); return '<button type="button" data-diff="' + id + '" class="g-pickdiff' + (id ? " g-d" + id : "") + '" aria-pressed="' + (lcDiff === id) + '">' + name + " " + solved(l) + "/" + l.length + "</button>"; };
    if (blind) {
      box.innerHTML = '<div class="page">' + head("⏱️ 45 分鐘實戰", "跟真的面試一樣：不告訴你是哪一類，全程用英文講出來。", ["#/leetcode", "LeetCode 刷題"]) + warn() +
        '<section class="g-card"><ol class="g-stages">' + STAGES.map(function (x) { return "<li><b>" + x[0] + "：" + x[1] + '</b><span lang="en">' + x[2] + "</span></li>"; }).join("") + "</ol>" + recorderHtml + '<div class="g-row"><button type="button" data-draw="1">換一題</button><button type="button" data-draw="0">結束，回題單</button></div></section>' +
        '<ul class="g-topic g-one">' + item(open) + "</ul></div>";
      mountRecorder(open.id, 45);
    } else box.innerHTML = '<div class="page">' + head("💻 LeetCode 刷題", "做完按一下，系統會在第 3、14、45 天提醒你複習。") + warn() +
      '<div class="g-find"><input type="search" id="g-find" placeholder="找題號、英文題名或題型" aria-label="找題目" autocomplete="off"><button type="button" data-draw="1">⏱️ 抽一題實戰</button></div><ul id="g-found" class="g-tasks"></ul>' +
      (due.length ? '<section class="g-card"><h3>該複習的 ' + due.length + ' 題</h3><ul class="g-tasks">' + due.slice(0, 6).map(function (id) { const p = cat.lc[id]; return '<li><a href="#/leetcode/' + id + '"><span class="g-ico">🔁</span><span>' + p.num + ". " + esc(p.title) + "</span><em>" + diffTag(p) + " 複習</em></a></li>"; }).join("") + "</ul>" + (due.length > 6 ? '<p class="g-note">先做這幾題，剩下的明天再說。</p>' : "") + "</section>" : "") +
      (weak.length ? '<section class="g-card"><h3>最近比較卡的題型</h3><ul class="g-plain">' + weak.map(function (w) { return "<li><b>" + topicName(w.topic) + "</b>：做過 " + w.solved + " 題，" + w.stuck + " 題看過提示、解答或複習時忘了</li>"; }).join("") + '</ul><p class="g-note">複習時先挑這幾類，把解法用自己的話講一遍。</p></section>' : "") +
      '<div class="g-tabs">' + tab("core", "必做") + tab("sprint", "衝 Google") + tab("gold", "補滿 300") + tab("all", "全部") + '</div><div class="g-tabs g-diffs" role="group" aria-label="照難度篩選">' + pick("", "全部難度") + pick("E", DIFF.E) + pick("M", DIFF.M) + pick("H", DIFF.H) + "</div>" +
      LC.topics.map(function (t) {
        const l = list.filter(function (p) { return p.topic === t.id; });
        if (!l.length) return "";
        const has = open && open.topic === t.id, first = !open && l.some(function (p) { return !s.lc[p.id]; }) && t.id === (list.find(function (p) { return !s.lc[p.id]; }) || {}).topic;
        return '<details class="g-topic"' + (has || first ? " open" : "") + "><summary>" + t.name + "<span>" + solved(l) + " / " + l.length + "</span></summary>" + clueHtml(t.id) + "<ul>" + l.map(item).join("") + "</ul></details>";
      }).join("") + "</div>";
    box.onclick = function (e) {
      const t = e.target.closest("button");
      if (!t) return;
      if (t.dataset.draw === "0") { drawn = null; location.hash = "#/leetcode"; }
      if (t.dataset.draw === "1") {
        const pool = list.filter(function (p) { return p !== open; }), fresh = pool.filter(function (p) { return !s.lc[p.id]; }), from = fresh.length ? fresh : pool;
        if (!from.length) { toast("這個範圍沒有題目可以抽。"); return; }
        drawn = from[Math.floor(Math.random() * from.length)].id;
        location.hash = "#/leetcode/" + drawn;
      }
      if (t.dataset.diff !== undefined) { lcDiff = t.dataset.diff; if (open) location.hash = "#/leetcode"; else redraw(); }
      if (t.dataset.tier) { lcTier = t.dataset.tier; if (open) location.hash = "#/leetcode"; else redraw(); }
      if (t.dataset.rv) record("rv", open.id, { ok: t.dataset.rv === "1" });
      if (t.dataset.undo) undo(t.dataset.undo);
    };
    const search = document.getElementById("g-find");
    if (search) search.oninput = function () {
      const hits = find(search.value);
      document.getElementById("g-found").innerHTML = hits.slice(0, FOUND_MAX).map(function (p) { return '<li><a href="#/leetcode/' + p.id + '"><span class="g-ico">' + (s.lc[p.id] ? "✓" : "💻") + "</span><span>" + p.num + ". " + esc(p.title) + "</span><em>" + diffTag(p) + " " + p.topicName + "</em></a></li>"; }).join("") +
        (search.value.trim() && !hits.length ? '<li class="g-note">300 題裡沒有這一題。</li>' : hits.length > FOUND_MAX ? '<li class="g-note">還有 ' + (hits.length - FOUND_MAX) + " 題，多打幾個字縮小範圍。</li>" : "");
    };
    const form = document.getElementById("g-lc"), lab = document.getElementById("g-lab");
    if (lab) LAB.mount(lab, open, {
      version: VERSION, toast: toast, speak: speak,
      onSeen: function () { const f = document.getElementById("g-lc"); if (f) f.how.value = "answer"; },
      onPass: function (at) {
        const f = document.getElementById("g-lc");
        if (!f) return;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "g-main";
        b.textContent = "把這題記成完成";
        b.onclick = function (e) { e.stopPropagation(); f.scrollIntoView({ block: "center" }); f.say.focus({ preventScroll: true }); };
        at.appendChild(b);
      },
    });
    if (form) form.onsubmit = function (e) {
      e.preventDefault();
      const say = form.say.value.trim();
      record("lc", open.id, Object.assign({ how: form.how.value }, say ? { say: say } : {}));
    };
  }
  function undo(id) {
    const e = state.events.find(function (x) { return x.i === id; });
    if (!e || ((e.t || e.say) && !confirm("這筆有你寫的內容，取消後會一起刪掉。確定嗎？"))) return;
    change(function (st) { C.drop(st, function (x) { return x.i === id; }); });
    toast("已取消。");
  }

  // ---- 錄音（只存在這個瀏覽器的 IndexedDB）----
  const audio = {
    open: function () {
      return new Promise(function (ok, no) {
        const r = indexedDB.open("gaoji-daren-grow-audio", 1);
        r.onupgradeneeded = function () { r.result.createObjectStore("clips", { keyPath: "key" }).createIndex("item", "item"); };
        r.onsuccess = function () { ok(r.result); };
        r.onerror = function () { no(r.error); };
      });
    },
    run: function (mode, fn) {
      return audio.open().then(function (db) {
        return new Promise(function (ok, no) {
          const tx = db.transaction("clips", mode), req = fn(tx.objectStore("clips"));
          tx.oncomplete = function () { db.close(); ok(req.result); };
          tx.onerror = tx.onabort = function () { db.close(); no(tx.error); };
        });
      });
    },
    list: function (item) { return audio.run("readonly", function (st) { return st.index("item").getAll(item); }); },
    add: function (item, blob) { return audio.run("readwrite", function (st) { return st.put({ key: item + "|" + new Date().toISOString(), item: item, blob: blob }); }); },
    remove: function (key) { return audio.run("readwrite", function (st) { return st.delete(key); }); },
  };
  let live = null, clockTimer = 0, urls = [], refreshClips = function () {};
  function stopAll() {
    clearInterval(clockTimer);
    if (live) { live.rec.stop(); live = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    urls.forEach(URL.revokeObjectURL);
    urls = [];
  }
  const recorderHtml = '<div class="g-rec"><div class="g-row"><button type="button" class="g-main" id="g-rec">● 開始錄音</button><span class="g-clock" id="g-clock">00:00</span></div><p class="g-note" id="g-recmsg" role="status">錄音只存在這個瀏覽器，不會上傳。</p><ul id="g-clips"></ul></div>';
  function mountRecorder(item, limitMin) {
    const btn = document.getElementById("g-rec"), msg = document.getElementById("g-recmsg"), clock = document.getElementById("g-clock"), clips = document.getElementById("g-clips");
    const show = function () {
      audio.list(item).then(function (l) {
        if (!clips.isConnected) return;
        clips.innerHTML = "";
        l.reverse().forEach(function (c) {
          const li = document.createElement("li"), url = URL.createObjectURL(c.blob);
          urls.push(url);
          li.innerHTML = "<small>" + esc(new Date(c.key.split("|")[1]).toLocaleString("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })) + '</small><audio controls src="' + url + '"></audio><button type="button">刪除</button>';
          li.querySelector("button").onclick = function () { if (confirm("刪掉這段錄音？")) audio.remove(c.key).then(show); };
          clips.appendChild(li);
        });
      }, function () { msg.textContent = "這個瀏覽器不能保存錄音，但還是可以計時練習。"; });
    };
    const tick = function (from) {
      clearInterval(clockTimer);
      const draw = function () {
        const sec = Math.floor((Date.now() - from) / 1000);
        clock.textContent = String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
        clock.classList.toggle("over", sec > limitMin * 60);
        clock.dataset.sec = sec;
      };
      draw();
      clockTimer = setInterval(draw, 500);
    };
    btn.onclick = function () {
      if (live) { live.rec.stop(); return; }
      if (clock.dataset.on === "1") { clearInterval(clockTimer); clock.dataset.on = ""; btn.textContent = "● 重新開始"; return; }
      const timerOnly = function (why) { msg.textContent = why; clock.dataset.on = "1"; btn.textContent = "■ 停止計時"; tick(Date.now()); };
      if (!navigator.mediaDevices || !window.MediaRecorder) return timerOnly("這個瀏覽器不能錄音，先用計時練習。");
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        const rec = new MediaRecorder(stream), chunks = [], me = { rec: rec };
        if (!btn.isConnected) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        live = me;
        rec.ondataavailable = function (e) { chunks.push(e.data); };
        rec.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); });
          clearInterval(clockTimer);
          if (live === me) live = null;
          btn.textContent = "● 再錄一次";
          audio.add(item, new Blob(chunks, { type: rec.mimeType })).then(function () { msg.textContent = "錄好了，聽一次自己講的。"; refreshClips(); }, function () { msg.textContent = "空間不夠，這段沒有存起來。"; });
        };
        rec.start();
        btn.textContent = "■ 停止";
        msg.textContent = "錄音中，建議 " + limitMin + " 分鐘內講完。";
        tick(Date.now());
      }, function () { timerOnly("沒有麥克風權限，改成只計時。"); });
    };
    refreshClips = show;
    show();
    return function () { return +clock.dataset.sec || 0; };
  }

  function aiPrompt(question, answer) {
    return "You are an interviewer at a large international tech company. I am a master's student in Taiwan preparing for software engineer and SRE interviews.\n\nQuestion:\n" + question + "\n\nMy answer (transcript):\n" + answer + "\n\nPlease: 1) score structure, content, English and fluency from 1 to 4 with one reason each; 2) fix the three most important English mistakes and explain them in Traditional Chinese; 3) rewrite my answer so it sounds natural but keeps my own facts; 4) ask me one follow-up question.";
  }
  function copyText(t) { navigator.clipboard.writeText(t).then(function () { toast("已複製，貼到 Claude 或其他 AI 就能批改。"); }, function () { window.prompt("請手動複製：", t); }); }

  const sayRow = function (of) { return '<div class="g-row"><button type="button" data-of="' + of + '" data-say="1">▶ 聽範例</button><button type="button" data-of="' + of + '" data-say="0.75">▶ 慢一點</button><button type="button" data-of="' + of + '" data-say="0">■ 停</button></div>'; };

  // ---- 每日英文 ----
  const GRADES = [[2, "記得", "g-main"], [1, "有點模糊", ""], [0, "忘了", ""]];
  let round = null; // 這一輪：{ day, queue, total, asked }，切到別頁再回來會接著做
  function wordCount(s) {
    const known = Object.keys(s.words).filter(function (id) { return s.words[id].step >= 4; }).length;
    return { due: C.dueWords(s, cat, today()).length, known: known, read: Object.keys(s.en).length * 4 };
  }
  // 每個字兩句：短文原句和另一句例句。第 1、3、5… 次問原句，其他次問例句
  function sentences(w, asked) {
    const both = [{ c: C.cloze(w.lesson.text, w.word), zh: WORDS[w.id].zh }, { c: C.cloze(WORDS[w.id].more, w.word), zh: WORDS[w.id].moreZh }];
    return asked % 2 ? both.reverse() : both;
  }
  function sentenceHtml(c, shown) {
    return '<p class="g-ask" lang="en">' + esc(c.before) + " " + (shown ? "<mark>" + esc(c.word) + "</mark>" : '<span class="g-blank" role="img" aria-label="空格"></span>') + (/^\w/.test(c.after) ? " " : "") + esc(c.after) + "</p>";
  }
  function pairHtml(x, i) {
    return '<div class="g-pair">' + (i ? "<small>另一句</small>" : "") + sentenceHtml(x.c, true) + "<p>" + esc(x.zh) + '</p><button type="button" data-word="hear" data-n="' + i + '">▶ 聽這句</button></div>';
  }
  function renderWords(box) {
    const d = today();
    if (!round || round.day !== d || !round.queue.length) { const s = fold(), ids = C.dueWords(s, cat, d), first = {}; ids.forEach(function (id) { first[id] = s.words[id] ? s.words[id].n : 0; }); round = { first: first, day: d, queue: ids, total: ids.length, asked: {} }; }
    const pair = function () { const w = cat.words[round.queue[0]]; return w && sentences(w, round.first[w.id]); };
    const finished = function () {
      const s = fold(), n = wordCount(s), next = Object.keys(s.words).map(function (id) { return s.words[id].due; }).sort()[0];
      if (!n.read) return '<section class="g-card"><p>先讀完一篇每日英文，單字就會出現在這裡。</p><p><a class="btn" href="#/english">去讀今天的短文</a></p></section>';
      return '<section class="g-card"><h3>今天的單字複習完了</h3><p>讀過 ' + n.read + " 個字，已經記牢 " + n.known + " 個。" + (next > d ? "下次複習：" + md(next) + "。" : "其他的明天再問。") + '</p><p><a class="btn" href="#/english">回每日英文</a></p></section>';
    };
    const draw = function (shown) {
      const w = cat.words[round.queue[0]], two = pair();
      box.innerHTML = '<div class="page">' + head("🔤 單字快閃", "看句子想一下空格裡是什麼，再看答案。記得的會越隔越久才問，忘了的明天再問。", ["#/english", "每日英文"]) + warn() +
        (!w ? finished() :
          '<section class="g-card g-word"><p class="g-note">還剩 ' + round.queue.length + " 個</p><h3>" + esc(w.means) + (shown ? '　<b lang="en">' + esc(w.word) + "</b>" : "") + "</h3>" +
            (shown ? pairHtml(two[0], 0) + '<div class="g-row">' + GRADES.map(function (g) { return '<button type="button" class="' + g[2] + '" data-grade="' + g[0] + '">' + g[1] + "</button>"; }).join("") + "</div>" + pairHtml(two[1], 1) :
              sentenceHtml(two[0].c, false) + '<div class="g-row"><button type="button" class="g-main" data-word="show">看答案</button></div>') + "</section>") + "</div>";
      if (shown !== undefined) box.querySelector(".page").style.animation = "none"; // 換字時不要整頁重新淡入
      const main = box.querySelector("button.g-main");
      if (main && shown !== undefined) main.focus({ preventScroll: true });
    };
    box.onclick = function (e) {
      const b = e.target.closest("button"), act = b && b.dataset.word, id = round.queue[0];
      if (act === "show") draw(true);
      if (act === "hear") { const c = pair()[+b.dataset.n].c; speak(c.before + " " + c.word + " " + c.after); }
      if (b && b.dataset.grade !== undefined) {
        const g = +b.dataset.grade;
        if (!round.asked[id]) save(function (s) { s.events.push(entry("wd", id, { g: g })); }); // 同一輪再問到不重複記
        round.asked[id] = true;
        round.queue.shift();
        if (g === 0) round.queue.push(id);
        draw(false);
      }
    };
    draw();
  }
  function wordsLink(s) {
    const n = wordCount(s);
    return n.read ? '<p class="g-words-link"><a class="g-link" href="#/english/words">🔤 單字快閃：' + (n.due ? "今天有 " + n.due + " 個字要複習" : "今天複習完了，記牢 " + n.known + " 個") + "</a></p>" : "";
  }
  function renderEnglish(box, id) {
    if (id === "words") { renderWords(box); return; }
    const s = fold(), d = today(), l = cat.en[id];
    if (!l) {
      const next = C.nextEnglish(s, cat, d);
      const doneToday = state.events.some(function (e) { return e.d === d && s.gained[e.i] && (e.k === "en" || e.k === "rt"); });
      box.innerHTML = '<div class="page">' + head("🗣️ 每日英文", "每天一篇面試用得到的短文：聽、讀、開口講。一週後不看文章，用自己的話再講一次。") + warn() +
        (next ? '<section class="g-card g-cta"><div><small>' + (doneToday ? "今天做完了，想多做就繼續" : next.kind === "rt" ? "今天：重講" : "今天的短文") + "</small><h3>" + esc(cat.en[next.id].title) + '</h3></div><a class="btn" href="#/english/' + next.id + '">開始，約 10 分鐘</a></section>' : '<section class="g-card">60 篇都做完了。</section>') +
        wordsLink(s) +
        EN.groups.map(function (g) {
          const items = EN.list.filter(function (x) { return x.group === g.id; });
          return '<details class="g-topic"><summary>' + g.name + "<span>" + items.filter(function (x) { return s.en[x.id]; }).length + " / " + items.length + "</span></summary><ul>" + items.map(function (x) {
            const r = s.en[x.id], state2 = !r ? "" : r.retold ? "講過兩次" : C.diffDays(r.d, d) >= C.RETELL_AFTER ? "可以重講了" : md(C.addDays(r.d, C.RETELL_AFTER)) + " 重講";
            return '<li class="g-prob' + (r ? " done" : "") + '"><a class="g-prob-head" href="#/english/' + x.id + '"><b>' + x.no + "</b><span>" + esc(x.title) + "</span><em>" + state2 + "</em></a></li>";
          }).join("") + "</ul></details>";
        }).join("") + "</div>";
      return;
    }
    const r = s.en[l.id], retell = !!r && !r.retold && C.diffDays(r.d, d) >= C.RETELL_AFTER;
    const mine = state.events.filter(function (e) { return e.id === l.id && (e.k === "en" || e.k === "rt"); });
    const todays = mine.filter(function (e) { return e.d === d; }).pop();
    const article = '<div class="g-article" lang="en"><p>' + esc(l.text) + '</p><div class="g-row"><button type="button" data-say="1">▶ 正常速度</button><button type="button" data-say="0.75">▶ 慢一點</button><button type="button" data-say="0">■ 停</button></div></div>';
    box.innerHTML = '<div class="page">' + head(esc(l.title), "第 " + l.no + " 篇 · " + l.groupName, ["#/english", "每日英文"]) + warn() +
      (retell ? '<section class="g-card"><h3>1. 先不看文章，用這幾個字重講一遍</h3><p class="g-words" lang="en">' + l.vocab.map(function (v) { return "<b>" + esc(v[0]) + "</b>"; }).join("") + '</p><details><summary>真的想不起來，看文章</summary>' + article + "</details></section>" :
        '<section class="g-card"><h3>1. 聽一遍，再跟著唸</h3>' + article + "</section>") +
      '<section class="g-card"><h3>2. 這篇的字和句型</h3><dl class="g-vocab">' + l.vocab.map(function (v) { return '<div><dt lang="en">' + esc(v[0]) + "</dt><dd>" + esc(v[1]) + '<p lang="en">' + esc(WORDS[l.id + ":" + v[0]].more) + "</p><small>" + esc(WORDS[l.id + ":" + v[0]].moreZh) + "</small></dd></div>"; }).join("") + '</dl><p class="g-frame"><b lang="en">' + esc(l.frame[0]) + "</b><small>" + esc(l.frame[1]) + "</small></p></section>" +
      '<section class="g-card"><h3>3. 開口講 1 到 2 分鐘</h3><p class="g-ask" lang="en">' + esc(l.ask) + "</p>" + recorderHtml + '<details><summary>講完再看範例回答</summary><div class="g-sample"><p class="g-note">故事是編的，換成你自己的經歷。</p><p lang="en">' + esc(SAMPLES_EN[l.id]) + "</p>" + sayRow("sample") + "</div></details></section>" +
      '<section class="g-card"><h3>4. 寫下你剛剛講的（選填）</h3><textarea id="g-text" rows="4" maxlength="6000" lang="en" aria-label="你的回答"></textarea><div class="g-row">' +
      (!r || retell ? '<button type="button" class="g-main" id="g-done">' + (retell ? "重講完了" : "今天這篇完成") + "</button>" : '<span class="g-note">' + (r.retold ? "這篇已經講過兩次了。" : md(C.addDays(r.d, C.RETELL_AFTER)) + " 之後可以回來重講。") + "</span>") +
      '<button type="button" id="g-ai">複製給 AI 批改</button>' + (todays ? '<button type="button" class="g-undo" data-undo="' + esc(todays.i) + '">取消今天這筆</button>' : "") + "</div>" +
      mine.filter(function (e) { return e.t; }).map(function (e) { return "<blockquote lang=\"en\"><small>" + md(e.d) + "</small>" + esc(e.t) + "</blockquote>"; }).join("") + "</section></div>";
    mountRecorder(l.id, 2);
    const ta = document.getElementById("g-text");
    const done = document.getElementById("g-done");
    if (done) done.onclick = function () { const t = ta.value.trim(); record(retell ? "rt" : "en", l.id, t ? { t: t } : {}); };
    document.getElementById("g-ai").onclick = function () { const t = ta.value.trim() || (mine.filter(function (e) { return e.t; }).pop() || {}).t; if (t) copyText(aiPrompt(l.ask, t)); else { ta.focus(); toast("先寫下你講的內容。"); } };
    box.onclick = function (e) {
      const b = e.target.closest("button");
      if (b && b.dataset.undo) undo(b.dataset.undo);
      if (!b || b.dataset.say === undefined) return;
      if (b.dataset.say === "0") { if (window.speechSynthesis) speechSynthesis.cancel(); return; }
      speak(b.dataset.of === "sample" ? SAMPLES_EN[l.id] : l.text, +b.dataset.say);
    };
  }

  // ---- 英文面試 ----
  function renderInterview(box, id) {
    const s = fold(), q = cat.iv[id];
    if (!q) {
      box.innerHTML = '<div class="page">' + head("🎤 英文面試練習", "從自我介紹、行為題、技術問答、系統設計，一路練到完整模擬。軟體工程師和 SRE 的題目都有。") + warn() +
        IV.stages.map(function (st) {
          const items = IV.list.filter(function (x) { return x.stage === st.id; }), n = items.filter(function (x) { return s.iv[x.id]; }).length;
          const current = n < items.length && IV.list.find(function (x) { return !s.iv[x.id]; }).stage === st.id;
          return '<details class="g-topic"' + (current ? " open" : "") + "><summary>" + st.name + "<span>" + n + " / " + items.length + "</span></summary><ul>" + items.map(function (x) {
            const h = s.iv[x.id];
            return '<li class="g-prob' + (h ? " done" : "") + '"><a class="g-prob-head" href="#/interview/' + x.id + '"><b>' + (h ? "✓" : "・") + "</b><span>" + esc(x.title) + "</span><em>" + (h ? "練過 " + h.length + " 次" : (x.mock ? 45 : x.min) + " 分") + "</em></a></li>";
          }).join("") + "</ul></details>";
        }).join("") + "</div>";
      return;
    }
    const past = (s.iv[q.id] || []).slice().reverse();
    const ask = q.prompts.length > 1 ? '<ol class="g-prompts" lang="en">' + q.prompts.map(function (p, i) { return "<li" + (i ? " hidden" : "") + ">" + esc(p) + "</li>"; }).join("") + "</ol>" : '<p class="g-ask" lang="en">' + esc(q.prompts[0]) + "</p>";
    const sample = SAMPLES[q.id.slice(3)];
    const sampleHtml = '<details class="g-samples"><summary>' + (q.mock ? "整場講完，再看範例回答" : "看範例回答") + '</summary><div class="g-sample"><p class="g-note">故事是編的，換成你自己的經歷。先自己講一次再看，進步比較快。</p>' +
      (q.mock ? sample[0].map(function (x, i) { return '<h4 lang="en">' + esc(q.prompts[i]) + '</h4><p lang="en">' + esc(x) + "</p>" + sayRow(i); }).join("") :
        sample[0].map(function (x) { return '<p lang="en">' + esc(x) + "</p>"; }).join("") + sayRow("all")) +
      '<p class="g-box"><b>好在哪裡：</b>' + esc(sample[1]) + "</p></div></details>";
    box.innerHTML = '<div class="page">' + head(esc(q.title), q.stageName + " · 建議 " + q.min + " 分鐘", ["#/interview", "英文面試練習"]) + warn() +
      '<section class="g-card">' + ask + '<div class="g-row"><button type="button" data-say="1">▶ 聽面試官唸</button>' + (q.prompts.length > 1 ? '<button type="button" id="g-next">下一題（共 ' + q.prompts.length + " 題）</button>" : "") + '</div><p class="g-note">在考什麼：' + esc(q.tests) + "</p><details><summary>回答骨架</summary><ol>" + q.steps.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ol></details><details><summary>可以直接用的句子</summary><ul lang="en">' + q.phrases.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></details></section>" +
      '<section class="g-card"><h3>開始講</h3>' + recorderHtml + sampleHtml + "</section>" +
      '<section class="g-card"><h3>記下來</h3><form id="g-iv" class="g-form"><label>你講了什麼，或下次要改什麼<textarea name="t" rows="5" maxlength="6000"></textarea></label><fieldset><legend>自評：1 還不行，4 可以上場</legend>' +
      IV.rubric.map(function (r, i) { return '<div class="g-rate"><span><b>' + r.name + "</b><small>" + r.hint + "</small></span><div>" + [1, 2, 3, 4].map(function (n) { return '<label><input type="radio" name="r' + i + '" value="' + n + '" required><span>' + n + "</span></label>"; }).join("") + "</div></div>"; }).join("") +
      '</fieldset><div class="g-row"><button class="g-main">練完了，存起來</button><button type="button" id="g-ai">複製給 AI 批改</button></div></form></section>' +
      (past.length ? '<section class="g-card"><h3>練過 ' + past.length + ' 次</h3><ul class="g-past">' + past.map(function (e) { return "<li><b>" + md(e.d) + "</b>" + (e.r ? IV.rubric.map(function (r, i) { return "<span>" + r.name + " " + e.r[i] + "</span>"; }).join("") : "") + (e.sec ? "<span>" + Math.floor(e.sec / 60) + " 分 " + e.sec % 60 + " 秒</span>" : "") + (e.t ? "<p>" + esc(e.t) + "</p>" : "") + (e.d === today() ? '<button type="button" class="g-undo" data-undo="' + esc(e.i) + '">取消這筆</button>' : "") + "</li>"; }).join("") + "</ul></section>" : "") + "</div>";
    const more = document.getElementById("g-next");
    if (more) more.onclick = function () {
      const rest = box.querySelectorAll(".g-prompts li[hidden]");
      rest[0].hidden = false;
      if (rest.length === 1) more.remove();
    };
    const seconds = mountRecorder(q.id, q.min);
    const form = document.getElementById("g-iv");
    form.onsubmit = function (e) {
      e.preventDefault();
      const t = form.t.value.trim(), sec = seconds();
      record("iv", q.id, Object.assign({ r: IV.rubric.map(function (_, i) { return +form["r" + i].value; }) }, sec ? { sec: sec } : {}, t ? { t: t } : {}));
    };
    document.getElementById("g-ai").onclick = function () { const t = form.t.value.trim() || (past.find(function (e) { return e.t; }) || {}).t; if (t) copyText(aiPrompt(q.prompts.join("\n"), t)); else { form.t.focus(); toast("先寫下你講的內容。"); } };
    box.onclick = function (e) {
      const b = e.target.closest("button");
      if (b && b.dataset.undo) undo(b.dataset.undo);
      if (!b || !b.dataset.say) return;
      if (b.dataset.say === "0") { if (window.speechSynthesis) speechSynthesis.cancel(); return; }
      if (b.dataset.of) { speak(b.dataset.of === "all" ? sample[0] : sample[0][+b.dataset.of], +b.dataset.say); return; }
      const shown = box.querySelectorAll(".g-prompts li:not([hidden])");
      speak(shown.length ? shown[shown.length - 1].textContent : q.prompts[0]);
    };
  }

  // ---- 給 app.js 用的入口 ----
  const PAGES = { career: renderCareer, leetcode: renderLeetcode, english: renderEnglish, interview: renderInterview };
  function show(box, fn) {
    stopAll();
    gift = "";
    window.scrollTo({ top: 0, behavior: "instant" });
    redraw = function () { if (box.isConnected) { stopAll(); box.onclick = null; box.classList.add("g-still"); fn(); } };
    fn();
  }
  window.addEventListener("hashchange", stopAll, true);
  SYNC.now();

  window.GROW = {
    home: function (box) { show(box, function () { renderHome(box); }); },
    page: function (box, name, id) {
      if (name === "career" && /^k-/.test(id)) {
        scanned = id.slice(2);
        history.replaceState(null, "", location.pathname + location.search + "#/career"); // 鑰匙不留在網址列
      }
      box.innerHTML = "";
      const wrap = document.createElement("div");
      box.appendChild(wrap);
      show(wrap, function () { PAGES[name](wrap, id); });
      const target = name === "leetcode" && id && drawn !== id && document.getElementById(id);
      if (target) target.scrollIntoView({ block: "start", behavior: "instant" });
    },
  };
})();
