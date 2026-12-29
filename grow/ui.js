// 養成系統的畫面：首頁養成區、#/career 計畫、#/leetcode、#/english、#/interview
(function () {
  const C = window.GROW_CORE, LC = window.GROW_LEETCODE, EN = window.GROW_ENGLISH, IV = window.GROW_INTERVIEW, ROOM = window.GROW_ROOM, LAB = window.GROW_LAB;
  const VERSION = new URL(document.currentScript.src).searchParams.get("v");
  const cat = C.catalog(LC.list, EN.list, IV.list);
  const KEY = "gaoji-daren-grow", BACKUP_KEY = "gaoji-daren-grow-backup";
  const DIFF = { E: "簡單", M: "中等", H: "困難" };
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
  function change(fn) {
    if (storageOk) state = load(); // 另一個分頁可能剛寫過
    const before = fold().xp;
    fn(state);
    write(state);
    const after = fold().xp;
    const reached = ROOM.REWARDS.filter(function (r) { return r[0] > before && r[0] <= after; }).pop();
    const up = C.level(after).n > C.level(before).n;
    fresh = reached || null;
    gift = after > before ? "＋" + (after - before) + " 分。" + (up ? "升到等級 " + C.level(after).n + "！" : "") + (reached ? "你得到了" + reached[2] + "。" : "") : "";
    redraw();
    fresh = null;
    if (gift) toast(gift);
  }
  const record = function (k, id, extra) { change(function (s) { s.events.push(Object.assign({ i: C.newId(new Date()), d: today(), k: k }, id ? { id: id } : {}, extra)); }); };
  const fold = function () { return C.fold(state.events, cat); };
  window.addEventListener("storage", function (e) { if (e.key !== KEY) return; state = load(); if (!document.querySelector(".page textarea")) redraw(); });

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
    const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().find(function (x) { return /^en[-_]US/.test(x.lang); });
    u.lang = "en-US";
    u.rate = rate || 1;
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  const BACKUP_DAYS = 14;
  function backupNote(d) {
    if (state.events.length < 20) return "";
    let last = null;
    try { last = localStorage.getItem(BACKUP_KEY); } catch (e) { return ""; }
    if (last && C.diffDays(last, d) < BACKUP_DAYS) return "";
    return '<p class="g-note">' + (last ? "上次備份是 " + md(last) : "進度還沒備份過") + '，清掉瀏覽器資料就會不見。<a class="g-link" href="#/career">去備份</a></p>';
  }
  const warn = function () { return storageOk ? "" : '<p class="g-note g-warn">這個瀏覽器現在不能存檔，關掉分頁紀錄就會消失。</p>'; };
  const taskInfo = function (t) {
    if (t.kind === "lc") { const p = cat.lc[t.id]; return { icon: "💻", label: "LeetCode 新題", title: p.num + ". " + p.title, href: "#/leetcode/" + t.id, min: C.MIN.lc }; }
    if (t.kind === "rv") { const p = cat.lc[t.id]; return { icon: "🔁", label: "複習", title: p.num + ". " + p.title, href: "#/leetcode/" + t.id, min: C.MIN.rv }; }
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
    const parts = [["LeetCode 新題", p.done.lc, p.quota.lc], ["英文", p.done.en, p.quota.en], ["面試練習", p.done.iv, p.quota.iv], ["模擬面試", p.done.mock, p.quota.mock], ["衝 Google 加強題", p.done.sprint, p.quota.sprint]];
    return parts.filter(function (x) { return x[2] || x[1]; }).map(function (x) { return '<li><span>' + x[0] + "</span>" + bar(x[1], x[2]) + "<b>" + x[1] + " / " + x[2] + "</b></li>"; }).join("");
  }
  const lines = function (s) {
    const core = LC.list.filter(function (p) { return p.tier === "core"; });
    return [
      ["💻", "LeetCode 必做", core.filter(function (p) { return s.lc[p.id]; }).length, core.length, "#/leetcode"],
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
      return '<li class="' + (x.done ? "done" : "") + '"><a href="' + i.href + '"><span class="g-ico">' + i.icon + '</span><span><small>' + esc(i.label) + "</small>" + esc(i.title) + "</span><em>" + (x.done ? "完成" : i.min + " 分") + "</em></a></li>";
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
      if (act === "unrest") change(function (st) { st.events = st.events.filter(function (x) { return !(x.k === "rest" && x.d === d); }); });
      if (act === "hair") change(function (st) { st.settings.hair = ((st.settings.hair || 0) + 1) % 3; });
    };
  }

  // ---- 計畫頁 ----
  function renderCareer(box) {
    const s = fold(), p = C.weekPlan(state, cat, today()), c = state.settings, L = C.level(s.xp);
    let last = null;
    try { last = localStorage.getItem(BACKUP_KEY); } catch (e) { storageOk = false; }
    const field = function (id, label, type, value, extra) { return '<label>' + label + '<input id="' + id + '" type="' + type + '" value="' + esc(value) + '" ' + (extra || "") + "></label>"; };
    box.innerHTML = '<div class="page">' + head("🎯 外商之路", "一個方向：在 " + c.target.replace(/-/g, "/") + " 前，準備好外商軟體工程師或 SRE 的英文面試，最高目標是 Google。") + warn() +
      '<section class="g-card"><h3>這週（' + md(p.from) + "–" + md(p.to) + '）</h3><ul class="g-lines g-quota">' + weekLine(p) + "</ul><p>" + esc(planText(p)) + "</p>" +
      '<p class="g-note">這樣一週大約 ' + p.loadHours + " 小時，已經包含複習。每週一重新計算一次，週中不會突然變多。</p></section>" +
      '<section class="g-card"><h3>三個階段</h3><ol class="g-stages"><li><b>現在到 ' + md(c.contentBy) + "：打底</b>每天一課英文，每週穩定刷新題，分項練面試。</li><li><b>" + md(C.addDays(c.contentBy, 1)) + " 到 " + md(c.target) + "：模擬</b>6 場完整模擬，複習忘掉的題目，也是補進度的緩衝。</li><li><b>行有餘力：衝 Google</b>必做題做完後，會自動排進 50 題加強題。</li></ol>" +
      '<p class="g-note">75 題必做是基本功，做完能應付大多數外商的程式面試。Google 的題目通常更難，想以它為目標，加強題也要排進來。SRE 除了寫程式，還會考 Linux、網路、故障排查和要算出機器數量的系統設計，這些都放在英文面試和每日英文裡。</p></section>' +
      '<section class="g-card"><h3>調整計畫</h3><form id="g-set" class="g-form">' + field("g-hours", "每週能花幾小時", "number", c.hours, 'min="1" max="40" step="0.5" required') + field("g-content", "新題和分項練習做完的日子", "date", c.contentBy, "required") + field("g-target", "目標日", "date", c.target, "required") +
      '<fieldset><legend>不排任務的日子，例如過年、口試</legend><ul id="g-breaks">' + c.breaks.map(function (b, i) { return "<li>" + b[0].replace(/-/g, "/") + " 到 " + b[1].replace(/-/g, "/") + ' <button type="button" data-del="' + i + '">拿掉</button></li>'; }).join("") + "</ul>" +
      '<div class="g-row"><input type="date" id="g-b1" aria-label="休息開始"><span>到</span><input type="date" id="g-b2" aria-label="休息結束"><button type="button" id="g-badd">加入</button></div></fieldset>' +
      '<div class="g-row"><button class="g-main">儲存並重新分配</button><span id="g-setmsg" role="status"></span></div></form></section>' +
      '<section class="g-card"><h3>等級怎麼算</h3><p>現在是等級 ' + L.n + "「" + L.rank + "」，共 " + s.xp + ' 分。每 200 分升一級，漏掉不扣分。</p><table class="g-table"><tr><th>做什麼</th><th>得分</th></tr><tr><td>LeetCode 新題（簡單／中等／困難）</td><td>10／20／30</td></tr><tr><td>同一題用英文寫下解法</td><td>5</td></tr><tr><td>到期的複習</td><td>5</td></tr><tr><td>每日英文、一週後重講</td><td>各 10</td></tr><tr><td>英文面試分項練習</td><td>15</td></tr><tr><td>完整模擬面試</td><td>40</td></tr><tr><td>2 分鐘小步（一天最多算兩次）</td><td>10</td></tr></table><p class="g-note">稱號：' + C.RANKS.map(function (r) { return r[1] + " " + r[0] + " 分"; }).join("、") + "。兩條線都照計畫做完，剛好會升上高級大人。</p></section>" +
      '<section class="g-card"><h3>備份，或搬到另一台裝置</h3><p>進度只存在這個瀏覽器，手機和電腦不會自動同步。在另一台匯入備份時會<b>合併</b>，兩邊做過的都會留著。錄音不在備份裡。</p><div class="g-row"><button type="button" id="g-dl" class="g-main">下載備份檔</button><button type="button" id="g-copy">複製進度碼</button><label class="g-file">匯入備份檔<input type="file" id="g-up" accept=".json,application/json"></label></div><textarea id="g-code" rows="3" aria-label="進度碼" placeholder="也可以把進度碼貼在這裡"></textarea><div class="g-row"><button type="button" id="g-load">匯入上面的進度碼</button><span id="g-bmsg" role="status">' + (last ? "上次備份：" + esc(last) : "還沒有備份過") + '</span></div><p class="g-note">iPhone 的 Safari 可能會清掉很久沒打開的網站紀錄，建議每兩週備份一次。</p></section></div>';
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
      change(function (st) { const m = C.merge(st, next); st.events = m.events; st.settings = m.settings; });
      toast("匯入完成，多了 " + (state.events.length - n) + " 筆紀錄。");
    };
    const encode = function (x) { return btoa(Array.from(new TextEncoder().encode(x), function (b) { return String.fromCharCode(b); }).join("")); };
    const decode = function (x) { return new TextDecoder().decode(Uint8Array.from(atob(x.trim()), function (ch) { return ch.charCodeAt(0); })); };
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
  let lcTier = "core";
  function renderLeetcode(box, openId) {
    const s = fold(), d = today(), due = C.dueReviews(s, cat, d);
    const open = cat.lc[openId];
    if (open) lcTier = open.tier;
    const item = function (p) {
      const r = s.lc[p.id], isDue = r && r.due && r.due <= d, isOpen = open === p;
      const status = r ? (isDue ? "該複習了" : r.due ? "下次複習 " + md(r.due) : "學會了") : "";
      let html = '<li id="' + p.id + '" class="g-prob' + (r ? " done" : "") + (isOpen ? " open" : "") + '"><a class="g-prob-head" href="#/leetcode' + (isOpen ? "" : "/" + p.id) + '"><b>' + p.num + '</b><span>' + esc(p.title) + '</span><i class="g-d' + p.diff + '">' + DIFF[p.diff] + "</i><em" + (isDue ? ' class="due"' : "") + ">" + status + "</em></a>";
      if (isOpen) {
        html += '<div class="g-prob-body"><div class="g-row"><a class="btn" target="_blank" rel="noopener" href="' + p.url + '">到 LeetCode 作答 ↗</a><details><summary>卡住了，看提示</summary><p>' + esc(p.hint) + '</p></details></div><div id="g-lab" class="g-lab"></div>';
        if (!r) {
          html += '<form id="g-lc"><fieldset><legend>怎麼做出來的</legend><div class="g-row">' + Object.keys(HOW).map(function (h, i) { return '<label class="g-pick"><input type="radio" name="how" value="' + h + '"' + ((LAB.seen(p.id) ? h === "answer" : !i) ? " checked" : "") + ">" + HOW[h] + "</label>"; }).join("") + '</div></fieldset><label>用英文寫一兩句解法（選填，＋5 分，面試時就是這樣講）<textarea name="say" rows="3" maxlength="2000" placeholder="I used a hash map to …"></textarea></label><button class="g-main">做完了，記下來</button></form>';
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
    const list = LC.list.filter(function (p) { return p.tier === lcTier; });
    const weak = C.weakTopics(state.events, cat);
    const topicName = function (id) { return LC.topics.find(function (t) { return t.id === id; }).name; };
    const solved = function (l) { return l.filter(function (p) { return s.lc[p.id]; }).length; };
    const tab = function (id, name) { const l = LC.list.filter(function (p) { return p.tier === id; }); return '<button type="button" data-tier="' + id + '" aria-pressed="' + (lcTier === id) + '">' + name + " " + solved(l) + "/" + l.length + "</button>"; };
    box.innerHTML = '<div class="page">' + head("💻 LeetCode 刷題", "做完按一下，系統會在第 3、14、45 天提醒你複習。") + warn() +
      (due.length ? '<section class="g-card"><h3>該複習的 ' + due.length + ' 題</h3><ul class="g-tasks">' + due.slice(0, 6).map(function (id) { const p = cat.lc[id]; return '<li><a href="#/leetcode/' + id + '"><span class="g-ico">🔁</span><span>' + p.num + ". " + esc(p.title) + "</span><em>複習</em></a></li>"; }).join("") + "</ul>" + (due.length > 6 ? '<p class="g-note">先做這幾題，剩下的明天再說。</p>' : "") + "</section>" : "") +
      (weak.length ? '<section class="g-card"><h3>最近比較卡的題型</h3><ul class="g-plain">' + weak.map(function (w) { return "<li><b>" + topicName(w.topic) + "</b>：做過 " + w.solved + " 題，" + w.stuck + " 題看過提示、解答或複習時忘了</li>"; }).join("") + '</ul><p class="g-note">複習時先挑這幾類，把解法用自己的話講一遍。</p></section>' : "") +
      '<div class="g-tabs">' + tab("core", "必做") + tab("sprint", "衝 Google") + "</div>" +
      LC.topics.map(function (t) {
        const l = list.filter(function (p) { return p.topic === t.id; });
        if (!l.length) return "";
        const has = open && open.topic === t.id, first = !open && l.some(function (p) { return !s.lc[p.id]; }) && t.id === (list.find(function (p) { return !s.lc[p.id]; }) || {}).topic;
        return '<details class="g-topic"' + (has || first ? " open" : "") + "><summary>" + t.name + "<span>" + solved(l) + " / " + l.length + "</span></summary><ul>" + l.map(item).join("") + "</ul></details>";
      }).join("") + "</div>";
    box.onclick = function (e) {
      const t = e.target.closest("button");
      if (!t) return;
      if (t.dataset.tier) { lcTier = t.dataset.tier; if (open) location.hash = "#/leetcode"; else redraw(); }
      if (t.dataset.rv) record("rv", open.id, { ok: t.dataset.rv === "1" });
      if (t.dataset.undo) undo(t.dataset.undo);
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
    change(function (st) { st.events = st.events.filter(function (x) { return x.i !== id; }); });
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

  // ---- 每日英文 ----
  function renderEnglish(box, id) {
    const s = fold(), d = today(), l = cat.en[id];
    if (!l) {
      const next = C.nextEnglish(s, cat, d);
      const doneToday = state.events.some(function (e) { return e.d === d && s.gained[e.i] && (e.k === "en" || e.k === "rt"); });
      box.innerHTML = '<div class="page">' + head("🗣️ 每日英文", "每天一篇面試用得到的短文：聽、讀、開口講。一週後不看文章，用自己的話再講一次。") + warn() +
        (next ? '<section class="g-card g-cta"><div><small>' + (doneToday ? "今天做完了，想多做就繼續" : next.kind === "rt" ? "今天：重講" : "今天的短文") + "</small><h3>" + esc(cat.en[next.id].title) + '</h3></div><a class="btn" href="#/english/' + next.id + '">開始，約 10 分鐘</a></section>' : '<section class="g-card">60 篇都做完了。</section>') +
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
      '<section class="g-card"><h3>2. 這篇的字和句型</h3><dl class="g-vocab">' + l.vocab.map(function (v) { return '<div><dt lang="en">' + esc(v[0]) + "</dt><dd>" + esc(v[1]) + "</dd></div>"; }).join("") + '</dl><p class="g-frame"><b lang="en">' + esc(l.frame[0]) + "</b><small>" + esc(l.frame[1]) + "</small></p></section>" +
      '<section class="g-card"><h3>3. 開口講 1 到 2 分鐘</h3><p class="g-ask" lang="en">' + esc(l.ask) + "</p>" + recorderHtml + "</section>" +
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
      speak(l.text, +b.dataset.say);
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
    box.innerHTML = '<div class="page">' + head(esc(q.title), q.stageName + " · 建議 " + q.min + " 分鐘", ["#/interview", "英文面試練習"]) + warn() +
      '<section class="g-card">' + ask + '<div class="g-row"><button type="button" data-say="1">▶ 聽面試官唸</button>' + (q.prompts.length > 1 ? '<button type="button" id="g-next">下一題（共 ' + q.prompts.length + " 題）</button>" : "") + '</div><p class="g-note">在考什麼：' + esc(q.tests) + "</p><details><summary>回答骨架</summary><ol>" + q.steps.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ol></details><details><summary>可以直接用的句子</summary><ul lang="en">' + q.phrases.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></details></section>" +
      '<section class="g-card"><h3>開始講</h3>' + recorderHtml + "</section>" +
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
  window.GROW = {
    home: function (box) { show(box, function () { renderHome(box); }); },
    page: function (box, name, id) {
      box.innerHTML = "";
      const wrap = document.createElement("div");
      box.appendChild(wrap);
      show(wrap, function () { PAGES[name](wrap, id); });
      const target = name === "leetcode" && id && document.getElementById(id);
      if (target) target.scrollIntoView({ block: "start", behavior: "instant" });
    },
  };
})();
