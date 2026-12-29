/* 自我修養 — 前端邏輯
 * 路由：#/home | #/cat/<id> | #/finance/<id>
 * 右側內容隨 sidebar 點擊切換；財務站點用 iframe 內嵌，不跳走。
 */
(function () {
  const CFG = window.SITE_CONFIG || { categories: [], financeLinks: [] };
  const content = document.getElementById("content");
  const catNav = document.getElementById("category-nav");
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menu-toggle");

  // ---- header 設定 ----
  document.getElementById("site-name").textContent = CFG.siteName || "自我修養";
  document.getElementById("site-tagline").textContent = CFG.tagline || "";
  document.getElementById("owner-name").textContent = CFG.owner || "";
  document.title = CFG.siteName || document.title;

  // ---- 打卡進度（Cookie 持久化 400 天，關瀏覽器重開還在；過大自動退回 localStorage）----
  const STORE_KEY = "gaoji-daren-checkins";
  const DAYS = 400;
  function cookieWrite(name, value) {
    try {
      document.cookie = name + "=" + encodeURIComponent(value) +
        ";max-age=" + DAYS * 86400 + ";path=/;SameSite=Lax";
      return document.cookie.indexOf(name + "=") !== -1;
    } catch (e) { return false; }
  }
  function cookieRead(name) {
    const t = name + "=";
    const parts = document.cookie ? document.cookie.split("; ") : [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].indexOf(t) === 0) {
        try { return decodeURIComponent(parts[i].slice(t.length)); } catch (e) { return null; }
      }
    }
    return null;
  }
  function loadCheckins() {
    try {
      const c = cookieRead(STORE_KEY);
      if (c) return JSON.parse(c) || {};
    } catch (e) {}
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveCheckins(d) {
    const json = JSON.stringify(d);
    if (json.length < 3500 && cookieWrite(STORE_KEY, json)) {
      try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    } else {
      document.cookie = STORE_KEY + "=;max-age=0;path=/;SameSite=Lax";
      try { localStorage.setItem(STORE_KEY, json); } catch (e) {}
    }
  }

  // ---- 渲染 sidebar ----
  function buildNav() {
    catNav.innerHTML = "";
    homeLink(catNav);
    if (CFG.sections && CFG.sections.length) {
      const open = loadOpenGroups();
      navGroups().forEach(function (g) {
        const li = document.createElement("li");
        li.className = "nav-group";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "nav-group-toggle";
        btn.textContent = g.icon + " " + g.title;
        const ul = document.createElement("ul");
        ul.className = "nav-sub";
        ul.id = "nav-group-" + g.id;
        btn.setAttribute("aria-controls", ul.id);
        g.sections.forEach(function (s) {
          ul.appendChild(navItem(sectionHref(s), s.icon + " " + s.title, s.id));
        });
        li.dataset.group = g.id;
        li.appendChild(btn);
        li.appendChild(ul);
        setGroupOpen(li, open.indexOf(g.id) !== -1);
        btn.addEventListener("click", function () {
          setGroupOpen(li, li.classList.contains("collapsed"));
          saveOpenGroups();
        });
        catNav.appendChild(li);
      });
      return;
    }
    // 後相容：無 sections 時退回扁平清單
    (CFG.categories || []).forEach(function (cat) {
      catNav.appendChild(navItem("#/cat/" + cat.id, cat.icon + " " + cat.title, cat.id));
    });
    const SL = CFG.stockLearning;
    if (SL) catNav.appendChild(navItem("#/stocks", SL.icon + " " + SL.title, SL.id));
    const BL = CFG.bookLearning;
    if (BL) catNav.appendChild(navItem("#/books", BL.icon + " " + BL.title, BL.id));
    const BO = CFG.boyinLearning;
    if (BO) catNav.appendChild(navItem("#/boyin", BO.icon + " " + BO.title, BO.id));
    const AM = CFG.amtLearning;
    if (AM) catNav.appendChild(navItem("#/amt", AM.icon + " " + AM.title, AM.id));
    (CFG.gameLinks || []).forEach(function (g) {
      catNav.appendChild(navItem("#/game/" + g.id, g.icon + " " + g.title, g.id));
    });
    (CFG.financeLinks || []).forEach(function (f) {
      catNav.appendChild(navItem("#/finance/" + f.id, f.icon + " " + f.title, f.id));
    });
  }

  function sectionHref(s) {
    return s.type === "group" ? "#/section/" + s.id : s.route;
  }

  // 依 CFG.navGroups 把 sections 分組；沒被列進任何組的 section 放進「其他」，新加的入口不會消失
  function navGroups() {
    const byId = {};
    CFG.sections.forEach(function (s) { byId[s.id] = s; });
    const used = {};
    const groups = (CFG.navGroups || []).map(function (g) {
      const secs = g.items.map(function (id) { return byId[id]; }).filter(Boolean);
      secs.forEach(function (s) { used[s.id] = true; });
      return { id: g.id, icon: g.icon, title: g.title, sections: secs };
    }).filter(function (g) { return g.sections.length; });
    const rest = CFG.sections.filter(function (s) { return !used[s.id]; });
    if (rest.length) groups.push({ id: "other", icon: "🗂️", title: "其他", sections: rest });
    return groups;
  }

  const NAV_OPEN_KEY = "gaoji-daren-nav-open";
  function loadOpenGroups() {
    try { return JSON.parse(localStorage.getItem(NAV_OPEN_KEY)) || []; } catch (e) { return []; }
  }
  function saveOpenGroups() {
    const ids = [].map.call(catNav.querySelectorAll(".nav-group:not(.collapsed)"), function (li) { return li.dataset.group; });
    try { localStorage.setItem(NAV_OPEN_KEY, JSON.stringify(ids)); } catch (e) {}
  }
  function setGroupOpen(li, open) {
    li.classList.toggle("collapsed", !open);
    li.querySelector(".nav-group-toggle").setAttribute("aria-expanded", open ? "true" : "false");
  }

  // ---- 大項目入口頁：#/section/<id>（點進去是子分類清單）----
  function renderSection(secId) {
    const sec = (CFG.sections || []).find(function (s) { return s.id === secId; });
    if (!sec || sec.type !== "group") return renderNotFound();
    const checkins = loadCheckins();
    let gTotal = 0, gDone = 0;
    (sec.children || []).forEach(function (cid) {
      const cat = (CFG.categories || []).find(function (c) { return c.id === cid; });
      if (!cat) return;
      gTotal += cat.items.length;
      gDone += cat.items.filter(function (_, i) { return checkins[cat.id + ":" + i]; }).length;
    });
    const pct = gTotal ? Math.round((gDone / gTotal) * 100) : 0;
    let html = '<div class="page"><div class="hero">';
    html += '<h2>' + esc(sec.icon) + " " + esc(sec.title) + '</h2>';
    if (sec.desc) html += '<p class="hero-sub">' + esc(sec.desc) + '</p>';
    html += '<div class="progress-card"><div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
    html += '<p class="progress-text">已打卡 <b>' + gDone + '</b> / ' + gTotal + ' 項（' + pct + '%）</p></div>';
    html += '</div><div class="card-grid">';
    (sec.children || []).forEach(function (cid) {
      const cat = (CFG.categories || []).find(function (c) { return c.id === cid; });
      if (!cat) return;
      const cdone = cat.items.filter(function (_, i) { return checkins[cat.id + ":" + i]; }).length;
      html += '<a class="card" href="#/cat/' + cat.id + '">';
      html += '<span class="card-icon">' + esc(cat.icon) + '</span>';
      html += '<span class="card-title">' + esc(cat.title) + '</span>';
      html += '<span class="card-meta">' + cdone + " / " + cat.items.length + " 項</span>";
      html += '</a>';
    });
    html += '</div></div>';
    content.innerHTML = html;
  }

  function homeLink(ul) {
    ul.appendChild(navItem("#/home", "🏠 總覽", "home"));
  }

  function navItem(href, label, id) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    a.dataset.route = href;
    a.dataset.id = id;
    li.appendChild(a);
    return li;
  }

  function highlightActive(hash) {
    document.querySelectorAll(".nav-list a").forEach(function (a) {
      const r = a.dataset.route;
      let on = r === hash;
      if (!on && r.startsWith("#/cat/")) {
        on = hash === r || hash.startsWith(r + "/"); // 詳情頁也点亮所屬分類
        if (!on && hash.startsWith("#/section/")) {
          // 大項目頁高亮其 sidebar 入口
          const sec = (CFG.sections || []).find(function (s) { return s.type === "group" && (s.children || []).indexOf(r.slice("#/cat/".length)) !== -1; });
          on = !!sec && hash === "#/section/" + sec.id;
        }
      }
      if (!on && r.startsWith("#/section/") && hash.startsWith("#/cat/")) {
        const sec = (CFG.sections || []).find(function (s) { return "#/section/" + s.id === r; });
        const catId = hash.slice("#/cat/".length).split("/")[0];
        on = !!sec && (sec.children || []).indexOf(catId) !== -1;
      }
      if (!on && r === "#/stocks") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && r === "#/books") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && r === "#/world") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && r === "#/boyin") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && r === "#/amt") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && r === "#/research") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && r === "#/highschool") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && r === "#/college") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && r === "#/ddia") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && r === "#/food") {
        on = hash === r || hash.startsWith(r + "/");
      }
      if (!on && GROW_PAGES.indexOf(r.slice(2)) !== -1) {
        on = hash.startsWith(r + "/");
      }
      if (!on && r.startsWith("#/game/")) {
        on = hash === r || hash.startsWith(r + "/");
      }
      a.classList.toggle("active", on);
    });
    catNav.querySelectorAll(".nav-group").forEach(function (li) {
      if (li.querySelector("a.active")) setGroupOpen(li, true);
    });
  }

  // ---- 頁面渲染 ----
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderHome() {
    let html = '<div class="page home"><div id="grow-home"></div><div class="hero">';
    html += '<h2>\uD83C\uDFE0 總覽</h2>';
    html += '<p class="hero-sub">' + esc(CFG.tagline || "") + '</p>';
    html += '</div>';
    navGroups().forEach(function (g) {
      html += '<section class="home-group"><h3 class="home-group-title">' + esc(g.icon) + " " + esc(g.title) + '</h3>';
      html += '<div class="card-grid home-grid">';
      g.sections.forEach(function (s) {
        html += '<a class="card" href="' + sectionHref(s) + '">';
        html += '<span class="card-icon">' + esc(s.icon) + '</span>';
        html += '<span class="card-title">' + esc(s.title) + '</span>';
        if (s.meta) html += '<span class="card-meta">' + esc(s.meta) + '</span>';
        html += '</a>';
      });
      html += '</div></section>';
    });
    html += '</div>';
    content.innerHTML = html;
    if (window.GROW) window.GROW.home(document.getElementById("grow-home"));
  }

  // ---- 養成系統：檔案在 grow/，在這裡載入就不必改每天會被排程更新的 index.html ----
  const GROW_PAGES = ["career", "leetcode", "english", "interview"];
  const GROW_VERSION = "20261230b";
  function loadGrow() {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "grow/grow.css?v=" + GROW_VERSION;
    document.head.appendChild(css);
    const files = ["core", "data-leetcode", "data-english", "data-interview", "data-samples", "data-words", "data-patterns", "room", "lab", "qr", "sync", "ui"];
    files.forEach(function (name, i) {
      const s = document.createElement("script");
      s.src = "grow/" + name + ".js?v=" + GROW_VERSION;
      s.async = false;
      if (i === files.length - 1) s.onload = function () { if (growPage() || (location.hash || "#/home") === "#/home") route(); };
      s.onerror = function () { if (growPage()) content.innerHTML = '<div class="page"><p>這一頁沒有載入成功，請重新整理。</p></div>'; };
      document.head.appendChild(s);
    });
  }
  function growPage() {
    const p = location.hash.slice(2).split("/");
    return GROW_PAGES.indexOf(p[0]) === -1 ? null : { name: p[0], id: p[1] };
  }

  function renderCategory(catId) {
    const cat = (CFG.categories || []).find(function (c) { return c.id === catId; });
    if (!cat) return renderNotFound();
    const checkins = loadCheckins();

    const parentSec = (CFG.sections || []).find(function (s) { return s.type === "group" && (s.children || []).indexOf(catId) !== -1; });
    let html = '<div class="page"><div class="page-head">';
    if (parentSec) html += '<p class="page-sub"><a href="#/section/' + parentSec.id + '" style="color:inherit;text-decoration:none">← ' + esc(parentSec.icon + " " + parentSec.title) + '</a></p>';
    html += '<h2>' + esc(cat.icon) + " " + esc(cat.title) + '</h2>';
    html += '<p class="page-sub">做到一項、打卡一項。點條目標題可看「如何做到」學習指南。</p></div><ul class="checklist">';

    cat.items.forEach(function (item, i) {
      const key = cat.id + ":" + i;
      const checked = !!checkins[key];
      html += '<li class="check-item' + (checked ? " done" : "") + '">';
      html += '<div class="check-row">';
      html += '<label class="check-label"><input type="checkbox" data-key="' + esc(key) + '"' + (checked ? " checked" : "") + " />";
      html += '<span class="check-text"><a class="learn-link" href="#/cat/' + cat.id + "/" + i + '">' + esc(item.text) + '</a></span></label>';
      html += '<a class="learn-btn" href="#/cat/' + cat.id + "/" + i + '" title="學習如何做到">如何做到 →</a>';
      html += '</div>';
      if (item.note) html += '<p class="check-note">📌 ' + esc(item.note) + '</p>';
      html += '</li>';
    });

    html += '</ul></div>';
    content.innerHTML = html;

    content.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      cb.addEventListener("change", function () {
        const d = loadCheckins();
        if (cb.checked) d[cb.dataset.key] = true; else delete d[cb.dataset.key];
        saveCheckins(d);
        cb.closest(".check-item").classList.toggle("done", cb.checked);
      });
    });
  }

  // ---- 學習指南詳情頁：#/cat/<catId>/<itemIndex> ----
  const learnCache = {};
  const toolsLoaded = {}; // catId -> true

  function loadToolScript(catId, cb) {
    if (toolsLoaded[catId]) return cb(true);
    const s = document.createElement("script");
    s.src = "learn/tools/" + encodeURIComponent(catId) + ".js";
    s.onload = function () { toolsLoaded[catId] = true; cb(true); };
    s.onerror = function () { toolsLoaded[catId] = false; cb(false); };
    document.head.appendChild(s);
  }

  function mountTool(catId, idx) {
    const slot = document.getElementById("tool-slot");
    const note = document.getElementById("tool-note");
    if (!slot) return;
    loadToolScript(catId, function (ok) {
      const fn = ok && window.LEARN_TOOLS && window.LEARN_TOOLS[catId] && window.LEARN_TOOLS[catId][String(idx)];
      if (!fn) { if (note) note.hidden = false; return; }
      try {
        const st = window.TOOLKIT.makeStorage(catId + ":" + idx);
        fn(slot, { key: catId + ":" + idx, get: st.get, set: st.set, del: st.del, storage: st });
      } catch (e) {
        if (note) { note.textContent = "工具載入失敗：" + e.message; note.hidden = false; }
      }
    });
  }

  function renderLearn(catId, idx) {
    const cat = (CFG.categories || []).find(function (c) { return c.id === catId; });
    if (!cat || !cat.items[idx]) return renderNotFound();
    const item = cat.items[idx];
    const key = cat.id + ":" + idx;
    const checkins = loadCheckins();
    const checked = !!checkins[key];

    function paint(guides) {
      const g = guides && guides[idx];
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/cat/' + cat.id + '">← 返回「' + esc(cat.title) + '」</a>';
      html += '<h2>' + esc(cat.icon) + " " + esc(item.text) + '</h2></div>';

      // 打卡列
      html += '<div class="learn-checkrow"><label><input type="checkbox" data-key="' + esc(key) + '"' + (checked ? " checked" : "") + " />";
      html += '<span>我已經做到了</span></label></div>';

      if (!g) {
        html += '<p class="hint">📖 這份學習指南還在撰寫中，請稍後再試。</p></div>';
        content.innerHTML = html;
        bindLearnCheck();
        return;
      }

      html += '<section class="learn-block"><h3>為什麼必會</h3><p>' + esc(g.intro) + '</p></section>';
      html += '<section class="learn-block"><h3>如何做到</h3><ol class="step-list">';
      (g.steps || []).forEach(function (s) { html += '<li>' + esc(s) + '</li>'; });
      html += '</ol>';
      if (g.time) html += '<p class="learn-time">⏱ ' + esc(g.time) + '</p>';
      html += '</section>';

      if ((g.pitfalls || []).length) {
        html += '<section class="learn-block"><h3>常見地雷</h3><ul class="pitfall-list">';
        g.pitfalls.forEach(function (p) { html += '<li>⚠️ ' + esc(p) + '</li>'; });
        html += '</ul></section>';
      }

      if ((g.resources || []).length) {
        html += '<section class="learn-block"><h3>進階資源</h3><ul class="resource-list">';
        g.resources.forEach(function (r) {
          html += '<li>📚 ';
          if (r.url) html += '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.title) + ' ↗</a>';
          else html += esc(r.title);
          html += '</li>';
        });
        html += '</ul></section>';
      }

      html += '<section class="learn-block"><h3>🛠 輔助工具</h3><div id="tool-slot"></div>' +
        '<p class="tool-note" id="tool-note" hidden>這個項目的輔助工具開發中 — 一項一項來，不著急。</p></section>';

      // 上一項 / 下一項
      html += '<nav class="learn-nav">';
      if (idx > 0) html += '<a href="#/cat/' + cat.id + "/" + (idx - 1) + '">← 上一項</a>';
      if (idx < cat.items.length - 1) html += '<a href="#/cat/' + cat.id + "/" + (idx + 1) + '">下一項 →</a>';
      html += '</nav></div>';

      content.innerHTML = html;
      bindLearnCheck();
      mountTool(catId, idx);
    }

    function bindLearnCheck() {
      const cb = content.querySelector('.learn-checkrow input[type="checkbox"]');
      if (!cb) return;
      cb.addEventListener("change", function () {
        const d = loadCheckins();
        if (cb.checked) d[cb.dataset.key] = true; else delete d[cb.dataset.key];
        saveCheckins(d);
      });
    }

    if (learnCache[catId]) return paint(learnCache[catId]);

    content.innerHTML = '<div class="page"><p class="hint">📖 載入學習指南中…</p></div>';
    fetch("learn/" + encodeURIComponent(catId) + ".json?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) { learnCache[catId] = data; paint(data); })
      .catch(function () { paint(null); });
  }

  // ---- 股市教學：#/stocks（主題總覽）→ #/stocks/<topic>（清單）→ #/stocks/<topic>/<vid>（單篇筆記）----
  const stocksCache = {};

  function stockData(cb) {
    if (stocksCache.data) return cb(stocksCache.data);
    content.innerHTML = '<div class="page"><p class="hint">📈 載入股市教學中…</p></div>';
    fetch("learn/stocks.json?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { stocksCache.data = d; cb(d); })
      .catch(function () {
        content.innerHTML = '<div class="page"><p class="hint">教學資料載入失敗，請重新整理重試。</p></div>';
      });
  }

  function videoCard(v) {
    let h = '<a class="card card-stock" href="#/stocks/' + encodeURIComponent(v.topic) + "/" + encodeURIComponent(v.vid) + '">';
    h += '<span class="card-title">' + esc(v.title) + '</span>';
    h += '<span class="card-meta">' + (v.key_points || []).length + " 個重點</span>";
    h += '</a>';
    return h;
  }

  function renderStocks() {
    const SL = CFG.stockLearning;
    stockData(function (data) {
      let html = '<div class="page"><div class="hero">';
      html += '<h2>' + esc(SL.icon) + " " + esc(SL.title) + '</h2>';
      html += '<p class="hero-sub">' + esc(SL.source || "") + '　<a href="' + esc(SL.playlistUrl || "#") + '" target="_blank" rel="noopener">原始 playlist ↗</a></p>';
      html += '</div><div class="card-grid">';
      const topics = data.topics || [];
      topics.forEach(function (t) {
        html += '<a class="card" href="#/stocks/' + encodeURIComponent(t.name) + '">';
        html += '<span class="card-icon">' + esc(t.icon || "📈") + '</span>';
        html += '<span class="card-title">' + esc(t.name) + '</span>';
        html += '<span class="card-meta">' + t.count + " 篇教學</span>";
        html += '</a>';
      });
      html += '</div>';
      if ((data.no_subs || []).length) {
        html += '<p class="hint">⚠️ ' + data.no_subs.length + ' 支影片無公開字幕，僅收錄於目錄。</p>';
      }
      html += '</div>';
      content.innerHTML = html;
    });
  }

  function renderStockTopic(topicName) {
    const SL = CFG.stockLearning;
    stockData(function (data) {
      const videos = (data.videos || []).filter(function (v) { return v.topic === topicName; });
      if (!videos.length) return renderNotFound();
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/stocks">← 返回「' + esc(SL.title) + '」</a>';
      html += '<h2>📌 ' + esc(topicName) + '</h2>';
      html += '<p class="page-sub">共 ' + videos.length + ' 篇，點標題看重點整理。</p></div>';
      html += '<div class="card-grid">' + videos.map(videoCard).join("") + '</div></div>';
      content.innerHTML = html;
    });
  }

  function renderStockVideo(topicName, vid) {
    const SL = CFG.stockLearning;
    stockData(function (data) {
      const list = (data.videos || []).filter(function (v) { return v.topic === topicName; });
      const i = list.findIndex(function (v) { return v.vid === vid; });
      if (i === -1) return renderNotFound();
      const v = list[i];
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/stocks/' + encodeURIComponent(topicName) + '">← 返回「' + esc(topicName) + '」</a>';
      html += '<h2>' + esc(v.title) + '</h2>';
      html += '<p class="page-sub">理周教育學苑 · 朱家泓　<a href="https://youtu.be/' + esc(v.vid) + '" target="_blank" rel="noopener">看原片 ↗</a></p></div>';

      html += '<section class="learn-block"><h3>🎯 主題</h3><p>' + esc(v.topic) + '</p></section>';
      html += '<section class="learn-block"><h3>📖 重點整理</h3><ol class="step-list">';
      (v.key_points || []).forEach(function (p) { html += '<li>' + esc(p) + '</li>'; });
      html += '</ol></section>';
      if ((v.actionable_rules || []).length) {
        html += '<section class="learn-block"><h3>✅ 操作鐵則（背下來）</h3><ul class="pitfall-list">';
        v.actionable_rules.forEach(function (p) { html += '<li>⚔️ ' + esc(p) + '</li>'; });
        html += '</ul></section>';
      }
      html += '<nav class="learn-nav">';
      if (i > 0) html += '<a href="#/stocks/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i - 1].vid) + '">← 上一篇</a>';
      if (i < list.length - 1) html += '<a href="#/stocks/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i + 1].vid) + '">下一篇 →</a>';
      html += '</nav></div>';
      content.innerHTML = html;
    });
  }

  // ---- 古籍夜讀：#/books（主題總覽）→ #/books/<topic>（清單）→ #/books/<topic>/<vid>（單篇筆記）----
  const booksCache = {};

  function bookData(cb) {
    if (booksCache.data) return cb(booksCache.data);
    content.innerHTML = '<div class="page"><p class="hint">📜 載入古籍夜讀中…</p></div>';
    fetch("learn/books.json?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { booksCache.data = d; cb(d); })
      .catch(function () {
        content.innerHTML = '<div class="page"><p class="hint">古籍資料載入失敗，請重新整理重試。</p></div>';
      });
  }

  function bookCard(v) {
    let h = '<a class="card card-stock" href="#/books/' + encodeURIComponent(v.topic) + "/" + encodeURIComponent(v.vid) + '">';
    h += '<span class="card-title">《' + esc(v.book) + '》' + esc(v.title) + '</span>';
    h += '<span class="card-meta">' + (v.date ? esc(v.date) + "　" : "") + esc(v.author_era || "") + "　" + (v.key_points || []).length + " 個重點</span>";
    h += "</a>";
    return h;
  }

  function renderBooks() {
    const BL = CFG.bookLearning;
    bookData(function (data) {
      let html = '<div class="page"><div class="hero">';
      html += "<h2>" + esc(BL.icon) + " " + esc(BL.title) + "</h2>";
      html += '<p class="hero-sub">' + esc(BL.source || "") + "　已整理 " + (data.analyzed || 0) + " / " + (data.total || 0) +
              ' 篇　<a href="' + esc(BL.playlistUrl || "#") + '" target="_blank" rel="noopener">原始頻道 ↗</a></p>';
      html += '</div><div class="card-grid">';
      (data.topics || []).forEach(function (t) {
        html += '<a class="card" href="#/books/' + encodeURIComponent(t.name) + '">';
        html += '<span class="card-icon">' + esc(t.icon || "📚") + "</span>";
        html += '<span class="card-title">' + esc(t.name) + "</span>";
        html += '<span class="card-meta">' + t.count + " 篇</span>";
        html += "</a>";
      });
      html += "</div></div>";
      content.innerHTML = html;
    });
  }

  // ---- 主題清單排序工具：📅 最早優先 / 📅 最新優先 / 🧑‍🏫 來賓（有來賓的區塊）----
  function parseTopicSort(topicName) {
    const m = topicName.match(/^(.+)\?s=(date|date_desc|guest)$/);
    return m ? { topic: m[1], mode: m[2] } : { topic: topicName, mode: "date" };
  }
  function sortTopicVideos(videos, mode) {
    const arr = videos.slice();
    const byDate = function (a, b) {
      const da = a.date || "9999-99-99", db = b.date || "9999-99-99";
      if (da !== db) return da < db ? -1 : 1;
      return 0;
    };
    if (mode === "guest") {
      arr.sort(function (a, b) {
        const ga = a.guest || "~~~", gb = b.guest || "~~~";
        if (ga !== gb) return ga < gb ? -1 : 1;
        return byDate(a, b);
      });
    } else if (mode === "date_desc") {
      arr.sort(function (a, b) { return -byDate(a, b); });
    } else {
      arr.sort(byDate);
    }
    return arr;
  }
  function sortBar(routeBase, topic, mode, hasGuest) {
    const link = function (m, label) {
      const on = (mode || "date") === m;
      return '<a href="' + routeBase + encodeURIComponent(topic + "?s=" + m) + '" style="margin-right:14px;' +
        (on ? "font-weight:700;" : "opacity:.55;") + '">' + label + "</a>";
    };
    let h = '<div style="margin:-4px 0 14px">';
    h += link("date", "📅 最早優先");
    h += link("date_desc", "📅 最新優先");
    if (hasGuest) h += link("guest", "🧑‍🏫 依來賓");
    h += "</div>";
    return h;
  }

  function renderBookTopic(topicName) {
    const BL = CFG.bookLearning;
    bookData(function (data) {
      const ps = parseTopicSort(topicName);
      const videos = sortTopicVideos((data.videos || []).filter(function (v) { return v.topic === ps.topic; }), ps.mode);
      if (!videos.length) return renderNotFound();
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/books">← 返回「' + esc(BL.title) + '」</a>';
      html += "<h2>📌 " + esc(ps.topic) + "</h2>";
      html += '<p class="page-sub">共 ' + videos.length + " 篇，點標題看重點整理。</p></div>";
      html += sortBar("#/books/", ps.topic, ps.mode, false);
      html += '<div class="card-grid">' + videos.map(bookCard).join("") + "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderBookVideo(topicName, vid) {
    bookData(function (data) {
      const list = (data.videos || []).filter(function (v) { return v.topic === topicName; });
      const i = list.findIndex(function (v) { return v.vid === vid; });
      if (i === -1) return renderNotFound();
      const v = list[i];
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/books/' + encodeURIComponent(topicName) + '">← 返回「' + esc(topicName) + '」</a>';
      html += "<h2>《" + esc(v.book) + "》" + esc(v.title) + "</h2>";
      html += '<p class="page-sub">' + (v.date ? "📅 " + esc(v.date) + "　" : "") + esc(v.author_era || "") + "　枕書夜話　<a href=\"https://youtu.be/" + esc(v.vid) + '" target="_blank" rel="noopener">看原片 ↗</a></p></div>';
      if (v.intro) html += '<section class="learn-block"><h3>📖 篇引言</h3><p>' + esc(v.intro) + "</p></section>";
      html += '<section class="learn-block"><h3>🎯 重點整理</h3><ol class="step-list">';
      (v.key_points || []).forEach(function (p) { html += "<li>" + esc(p) + "</li>"; });
      html += "</ol></section>";
      if (v.analysis) html += '<section class="learn-block"><h3>🔍 深度解析</h3><p>' + esc(v.analysis) + "</p></section>";
      if ((v.actionable || []).length) {
        html += '<section class="learn-block"><h3>✅ 實踐要點（做起來）</h3><ul class="pitfall-list">';
        v.actionable.forEach(function (p) { html += "<li>⚔️ " + esc(p) + "</li>"; });
        html += "</ul></section>";
      }
      if ((v.quotes || []).length) {
        html += '<section class="learn-block"><h3>💬 片中金句</h3>';
        v.quotes.forEach(function (q) { html += "<blockquote>「" + esc(q) + "」</blockquote>"; });
        html += "</section>";
      }
      html += '<nav class="learn-nav">';
      if (i > 0) html += '<a href="#/books/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i - 1].vid) + '">← 上一篇</a>';
      if (i < list.length - 1) html += '<a href="#/books/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i + 1].vid) + '">下一篇 →</a>';
      html += "</nav></div>";
      content.innerHTML = html;
    });
  }

  // ---- 世界歷史·故事館：#/world（洲）→ #/world/<洲>（時代）→ #/world/<洲>/<時代>（國家）→ #/world/<洲>/<時代>/<id>（故事）----
  const worldCache = {};
  const AUTH_BADGE = { "正史": "✅ 正史", "野史": "⚠️ 野史", "爭議": "❓ 爭議" };

  function worldData(cb) {
    if (worldCache.data) return cb(worldCache.data);
    content.innerHTML = '<div class="page"><p class="hint">🌍 載入世界歷史中…</p></div>';
    fetch("learn/world.json?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { worldCache.data = d; cb(d); })
      .catch(function () {
        content.innerHTML = '<div class="page"><p class="hint">世界歷史資料載入失敗，請重新整理重試。</p></div>';
      });
  }

  function renderWorld() {
    const WL = CFG.worldLearning;
    worldData(function (data) {
      let html = '<div class="page"><div class="hero">';
      html += "<h2>" + esc(WL.icon) + " " + esc(WL.title) + "</h2>";
      html += '<p class="hero-sub">' + esc(WL.desc || "") + "　已上線 " + (data.analyzed || 0) + " / " + (data.total || 0) + " 篇</p>";
      html += '</div><div class="card-grid">';
      (data.continents || []).forEach(function (c) {
        html += '<a class="card" href="#/world/' + encodeURIComponent(c.name) + '">';
        html += '<span class="card-icon">' + esc(c.icon || "🌍") + "</span>";
        html += '<span class="card-title">' + esc(c.name) + "</span>";
        html += '<span class="card-meta">' + c.count + " 篇</span>";
        html += "</a>";
      });
      html += "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderWorldContinent(cont) {
    const WL = CFG.worldLearning;
    worldData(function (data) {
      const list = (data.stories || []).filter(function (s) { return s.continent === cont; });
      if (!list.length) return renderNotFound();
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/world">← 返回「' + esc(WL.title) + '」</a>';
      html += "<h2>🌍 " + esc(cont) + "</h2>";
      html += '<p class="page-sub">共 ' + list.length + " 篇，先選時代大區。</p></div><div class=\"card-grid\">";
      (data.eraOrder || []).forEach(function (era) {
        const n = list.filter(function (s) { return s.era === era; }).length;
        if (!n) return;
        html += '<a class="card" href="#/world/' + encodeURIComponent(cont) + "/" + encodeURIComponent(era) + '">';
        html += '<span class="card-icon">🕰️</span>';
        html += '<span class="card-title">' + esc(era) + "（" + esc((data.eraRange || {})[era] || "") + "）</span>";
        html += '<span class="card-meta">' + n + " 篇</span></a>";
      });
      html += "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderWorldEra(cont, era) {
    worldData(function (data) {
      const list = (data.stories || []).filter(function (s) { return s.continent === cont && s.era === era; });
      if (!list.length) return renderNotFound();
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/world/' + encodeURIComponent(cont) + '">← 返回「' + esc(cont) + '」</a>';
      html += "<h2>🕰️ " + esc(cont) + "・" + esc(era) + "</h2>";
      html += '<p class="page-sub">共 ' + list.length + " 篇，選國家進入。</p></div><div class=\"card-grid\">";
      const seen = {};
      list.forEach(function (s) {
        if (seen[s.country]) return; seen[s.country] = 1;
        const n = list.filter(function (x) { return x.country === s.country; }).length;
        html += '<a class="card" href="#/world/' + encodeURIComponent(cont) + "/" + encodeURIComponent(era) + "/" + encodeURIComponent(s.country) + '">';
        html += '<span class="card-icon">🏳️</span>';
        html += '<span class="card-title">' + esc(s.country) + "</span>";
        html += '<span class="card-meta">' + n + " 篇</span></a>";
      });
      html += "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderWorldCountry(cont, era, country) {
    worldData(function (data) {
      const list = (data.stories || []).filter(function (s) { return s.continent === cont && s.era === era && s.country === country; });
      if (!list.length) return renderNotFound();
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/world/' + encodeURIComponent(cont) + "/" + encodeURIComponent(era) + '">← 返回「' + esc(era) + '」</a>';
      html += "<h2>🏳️ " + esc(country) + "・" + esc(era) + "</h2>";
      html += '<p class="page-sub">共 ' + list.length + " 篇小故事。</p></div><div class=\"card-grid\">";
      list.forEach(function (s) {
        html += '<a class="card card-stock" href="#/world/' + encodeURIComponent(cont) + "/" + encodeURIComponent(era) + "/" + encodeURIComponent(country) + "/" + encodeURIComponent(s.id) + '">';
        html += '<span class="card-title">' + esc(s.title) + "</span>";
        html += '<span class="card-meta">' + esc(s.year_label || "") + "　" + (AUTH_BADGE[s.authenticity] || "") + "</span></a>";
      });
      html += "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderWorldStory(cont, era, country, sid) {
    worldData(function (data) {
      const list = (data.stories || []).filter(function (s) { return s.continent === cont && s.era === era && s.country === country; });
      const i = list.findIndex(function (s) { return s.id === sid; });
      if (i === -1) return renderNotFound();
      const s = list[i];
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/world/' + encodeURIComponent(cont) + "/" + encodeURIComponent(era) + "/" + encodeURIComponent(country) + '">← 返回「' + esc(country) + '」</a>';
      html += "<h2>" + esc(s.title) + "</h2>";
      html += '<p class="page-sub">' + esc(s.continent) + "・" + esc(s.country) + "　" + esc(s.year_label || "") +
              "　<strong>" + (AUTH_BADGE[s.authenticity] || "") + "</strong></p></div>";
      html += '<section class="learn-block"><h3>📖 故事</h3><p>' + esc(s.story).replace(/\n/g, "<br>") + "</p></section>";
      if ((s.vernacular || []).length) {
        html += '<section class="learn-block"><h3>🗣️ 白話翻譯</h3><ul class="step-list">';
        s.vernacular.forEach(function (v) {
          html += '<li>〈' + esc(v.orig) + "〉<br><b>白話：</b>" + esc(v.modern) + "</li>";
        });
        html += "</ul></section>";
      }
      html += '<section class="learn-block"><h3>🔎 史料依據</h3><p>' + esc(s.sources) +
              (s.auth_note ? "<br>" + esc(s.auth_note) : "") + "</p></section>";
      if (s.lesson) html += '<section class="learn-block"><h3>💡 歷史的啟示</h3><p>' + esc(s.lesson) + "</p></section>";
      html += '<nav class="learn-nav">';
      if (i > 0) html += '<a href="#/world/' + encodeURIComponent(cont) + "/" + encodeURIComponent(era) + "/" + encodeURIComponent(country) + "/" + encodeURIComponent(list[i - 1].id) + '">← 上一篇</a>';
      if (i < list.length - 1) html += '<a href="#/world/' + encodeURIComponent(cont) + "/" + encodeURIComponent(era) + "/" + encodeURIComponent(country) + "/" + encodeURIComponent(list[i + 1].id) + '">下一篇 →</a>';
      html += "</nav></div>";
      content.innerHTML = html;
    });
  }

  // ---- 博音精讀：#/boyin（主題總覽）→ #/boyin/<topic>（清單）→ #/boyin/<topic>/<vid>（單篇筆記）----
  const boyinCache = {};

  function boyinData(cb) {
    if (boyinCache.data) return cb(boyinCache.data);
    content.innerHTML = '<div class="page"><p class="hint">🎙️ 載入博音精讀中…</p></div>';
    fetch("learn/boyin.json?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { boyinCache.data = d; cb(d); })
      .catch(function () {
        content.innerHTML = '<div class="page"><p class="hint">博音資料載入失敗，請重新整理重試。</p></div>';
      });
  }

  function boyinCard(v) {
    let h = '<a class="card card-stock" href="#/boyin/' + encodeURIComponent(v.topic) + "/" + encodeURIComponent(v.vid) + '">';
    h += '<span class="card-title">' + esc(v.title) + '</span>';
    h += '<span class="card-meta">' + (v.date ? esc(v.date) + "　" : "") + esc(v.guest || "") + "　" + (v.key_points || []).length + " 個重點</span>";
    h += "</a>";
    return h;
  }

  function renderBoyin() {
    const BO = CFG.boyinLearning;
    boyinData(function (data) {
      let html = '<div class="page"><div class="hero">';
      html += "<h2>" + esc(BO.icon) + " " + esc(BO.title) + "</h2>";
      html += '<p class="hero-sub">' + esc(BO.source || "") + "　已整理 " + (data.analyzed || 0) + " / " + (data.total || 0) +
              ' 集　<a href="' + esc(BO.playlistUrl || "#") + '" target="_blank" rel="noopener">原始清單 ↗</a></p>';
      html += '</div><div class="card-grid">';
      (data.topics || []).forEach(function (t) {
        html += '<a class="card" href="#/boyin/' + encodeURIComponent(t.name) + '">';
        html += '<span class="card-icon">' + esc(t.icon || "🎧") + "</span>";
        html += '<span class="card-title">' + esc(t.name) + "</span>";
        html += '<span class="card-meta">' + t.count + " 集</span>";
        html += "</a>";
      });
      html += "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderBoyinTopic(topicName) {
    const BO = CFG.boyinLearning;
    boyinData(function (data) {
      const ps = parseTopicSort(topicName);
      const videos = sortTopicVideos((data.videos || []).filter(function (v) { return v.topic === ps.topic; }), ps.mode);
      if (!videos.length) return renderNotFound();
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/boyin">← 返回「' + esc(BO.title) + '」</a>';
      html += "<h2>📌 " + esc(ps.topic) + "</h2>";
      html += '<p class="page-sub">共 ' + videos.length + " 集，點標題看重點整理。</p></div>";
      html += sortBar("#/boyin/", ps.topic, ps.mode, true);
      html += '<div class="card-grid">' + videos.map(boyinCard).join("") + "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderBoyinVideo(topicName, vid) {
    boyinData(function (data) {
      const ps = parseTopicSort(topicName);
      const list = sortTopicVideos((data.videos || []).filter(function (v) { return v.topic === ps.topic; }), ps.mode);
      const i = list.findIndex(function (v) { return v.vid === vid; });
      if (i === -1) return renderNotFound();
      const v = list[i];
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/boyin/' + encodeURIComponent(topicName) + '">← 返回「' + esc(ps.topic) + '」</a>';
      html += "<h2>" + esc(v.title) + "</h2>";
      html += '<p class="page-sub">' + (v.date ? "📅 " + esc(v.date) + "　" : "") + (v.guest ? "來賓：" + esc(v.guest) + "　" : "") + '博音 Podcast　<a href="https://youtu.be/' + esc(v.vid) + '" target="_blank" rel="noopener">聽原集 ↗</a></p></div>';
      if (v.intro) html += '<section class="learn-block"><h3>📖 集引言</h3><p>' + esc(v.intro) + "</p></section>";
      html += '<section class="learn-block"><h3>🎯 重點整理</h3><ol class="step-list">';
      (v.key_points || []).forEach(function (p) { html += "<li>" + esc(p) + "</li>"; });
      html += "</ol></section>";
      if (v.analysis) html += '<section class="learn-block"><h3>🔍 深度解析</h3><p>' + esc(v.analysis) + "</p></section>";
      if ((v.actionable || []).length) {
        html += '<section class="learn-block"><h3>✅ 實踐要點（做起來）</h3><ul class="pitfall-list">';
        v.actionable.forEach(function (p) { html += "<li>⚔️ " + esc(p) + "</li>"; });
        html += "</ul></section>";
      }
      if ((v.quotes || []).length) {
        html += '<section class="learn-block"><h3>💬 來賓金句</h3>';
        v.quotes.forEach(function (q) { html += "<blockquote>「" + esc(q) + "」</blockquote>"; });
        html += "</section>";
      }
      html += '<nav class="learn-nav">';
      if (i > 0) html += '<a href="#/boyin/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i - 1].vid) + '">← 上一集</a>';
      if (i < list.length - 1) html += '<a href="#/boyin/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i + 1].vid) + '">下一集 →</a>';
      html += "</nav></div>";
      content.innerHTML = html;
    });
  }

  // ---- 下班經濟學·財經精讀：#/amt（主題總覽）→ #/amt/<topic>（清單）→ #/amt/<topic>/<vid>（單篇筆記）----
  const amtCache = {};

  function amtData(cb) {
    if (amtCache.data) return cb(amtCache.data);
    content.innerHTML = '<div class="page"><p class="hint">📉 載入下班經濟學精讀中…</p></div>';
    fetch("learn/amt.json?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { amtCache.data = d; cb(d); })
      .catch(function () {
        content.innerHTML = '<div class="page"><p class="hint">下班經濟學資料載入失敗，請重新整理重試。</p></div>';
      });
  }

  function amtCard(v) {
    let h = '<a class="card card-stock" href="#/amt/' + encodeURIComponent(v.topic) + "/" + encodeURIComponent(v.vid) + '">';
    h += '<span class="card-title">' + esc(v.title) + '</span>';
    h += '<span class="card-meta">' + (v.date ? esc(v.date) + "　" : "") + esc(v.guest || "") + "　" + (v.key_points || []).length + " 個重點</span>";
    h += "</a>";
    return h;
  }

  function renderAmt() {
    const AM = CFG.amtLearning;
    amtData(function (data) {
      let html = '<div class="page"><div class="hero">';
      html += "<h2>" + esc(AM.icon) + " " + esc(AM.title) + "</h2>";
      html += '<p class="hero-sub">' + esc(AM.source || "") + "　已整理 " + (data.analyzed || 0) + " / " + (data.total || 0) +
              ' 集　<a href="' + esc(AM.playlistUrl || "#") + '" target="_blank" rel="noopener">原始清單 ↗</a></p>';
      html += '</div><div class="card-grid">';
      (data.topics || []).forEach(function (t) {
        html += '<a class="card" href="#/amt/' + encodeURIComponent(t.name) + '">';
        html += '<span class="card-icon">' + esc(t.icon || "💹") + "</span>";
        html += '<span class="card-title">' + esc(t.name) + "</span>";
        html += '<span class="card-meta">' + t.count + " 集</span>";
        html += "</a>";
      });
      html += "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderAmtTopic(topicName) {
    const AM = CFG.amtLearning;
    amtData(function (data) {
      const ps = parseTopicSort(topicName);
      const videos = sortTopicVideos((data.videos || []).filter(function (v) { return v.topic === ps.topic; }), ps.mode);
      if (!videos.length) return renderNotFound();
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/amt">← 返回「' + esc(AM.title) + '」</a>';
      html += "<h2>📌 " + esc(ps.topic) + "</h2>";
      html += '<p class="page-sub">共 ' + videos.length + " 集，點標題看重點整理。</p></div>";
      html += sortBar("#/amt/", ps.topic, ps.mode, true);
      html += '<div class="card-grid">' + videos.map(amtCard).join("") + "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderAmtVideo(topicName, vid) {
    amtData(function (data) {
      const ps = parseTopicSort(topicName);
      const list = sortTopicVideos((data.videos || []).filter(function (v) { return v.topic === ps.topic; }), ps.mode);
      const i = list.findIndex(function (v) { return v.vid === vid; });
      if (i === -1) return renderNotFound();
      const v = list[i];
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/amt/' + encodeURIComponent(topicName) + '">← 返回「' + esc(ps.topic) + '」</a>';
      html += "<h2>" + esc(v.title) + "</h2>";
      html += '<p class="page-sub">' + (v.date ? "📅 " + esc(v.date) + "　" : "") + (v.guest ? "來賓：" + esc(v.guest) + "　" : "") + '下班經濟學 AMT Show　<a href="https://youtu.be/' + esc(v.vid) + '" target="_blank" rel="noopener">看原集 ↗</a></p></div>';
      if (v.intro) html += '<section class="learn-block"><h3>📖 集引言</h3><p>' + esc(v.intro) + "</p></section>";
      html += '<section class="learn-block"><h3>🎯 重點整理</h3><ol class="step-list">';
      (v.key_points || []).forEach(function (p) { html += "<li>" + esc(p) + "</li>"; });
      html += "</ol></section>";
      if (v.analysis) html += '<section class="learn-block"><h3>🔍 深度解析</h3><p>' + esc(v.analysis) + "</p></section>";
      if ((v.actionable || []).length) {
        html += '<section class="learn-block"><h3>✅ 實踐要點（做起來）</h3><ul class="pitfall-list">';
        v.actionable.forEach(function (p) { html += "<li>⚔️ " + esc(p) + "</li>"; });
        html += "</ul></section>";
      }
      if ((v.quotes || []).length) {
        html += '<section class="learn-block"><h3>💬 來賓金句</h3>';
        v.quotes.forEach(function (q) { html += "<blockquote>「" + esc(q) + "」</blockquote>"; });
        html += "</section>";
      }
      html += '<nav class="learn-nav">';
      if (i > 0) html += '<a href="#/amt/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i - 1].vid) + '">← 上一集</a>';
      if (i < list.length - 1) html += '<a href="#/amt/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i + 1].vid) + '">下一集 →</a>';
      html += "</nav></div>";
      content.innerHTML = html;
    });
  }

  // ---- 研究生專區：#/research（學習地圖）→ #/research/<track>（論文清單）→ #/research/<track>/<pid>（論文卡片）----
  const researchCache = {};

  function researchData(cb) {
    if (researchCache.data) return cb(researchCache.data);
    content.innerHTML = '<div class="page"><p class="hint">🎓 載入研究生專區中…</p></div>';
    fetch("learn/research.json?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { researchCache.data = d; cb(d); })
      .catch(function () {
        content.innerHTML = '<div class="page"><p class="hint">研究資料載入失敗，請重新整理重試。</p></div>';
      });
  }

  function curatedDate(p) {
    // 已治理 = 有白話精讀層 + 完整 study_kit（有全文驗證記錄）
    if (p.easy_read && p.easy_read.length && p.study_kit && p.study_kit.source_verified) {
      return p.study_kit.source_verified.read_at || "已治理";
    }
    return null;
  }

  function paperCard(p) {
    const checkins = loadCheckins();
    const done = checkins["research:" + p.pid] ? " ✅" : "";
    const cd = curatedDate(p);
    const badge = cd ? '<span class="card-meta" style="color:#7fbf7f">📖 解讀完成 · ' + esc(String(cd)) + "</span>"
                     : '<span class="card-meta" style="color:#999">⏳ 待整理</span>';
    let h = '<a class="card card-stock" href="#/research/' + encodeURIComponent(p.topic) + "/" + encodeURIComponent(p.pid) + '">';
    h += '<span class="card-title">' + (p.level === "前沿" ? "🔥 " : "") + esc(p.title) + done + "</span>";
    h += '<span class="card-meta">' + esc(p.year || "") + "　" + esc(p.venue || "") + "　" + esc(p.level || "") + "</span>";
    h += badge;
    h += "</a>";
    return h;
  }

  function renderResearch() {
    const RL = CFG.researchLearning || { icon: "🎓", title: "研究生專區", source: "" };
    researchData(function (data) {
      const checkins = loadCheckins();
      const total = (data.papers || []).length;
      const doneN = (data.papers || []).filter(function (p) { return !!checkins["research:" + p.pid]; }).length;
      const pct = total ? Math.round(doneN * 100 / total) : 0;
      let html = '<div class="page"><div class="hero">';
      html += "<h2>" + esc(RL.icon) + " " + esc(RL.title) + "</h2>";
      html += '<p class="hero-sub">' + esc(RL.source || "") + "</p>";
      html += '<div class="progress-card"><div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
      html += '<p class="progress-text">已讀 <b>' + doneN + "</b> / " + total + " 篇（" + pct + "%）</p></div>";
      html += "</div>";
      // 今日可讀：我已治理完成（白話精讀就緒）的論文，最新優先 —— 懶得找就點最上面那張
      const curated = (data.papers || []).filter(curatedDate).sort(function (a, b) {
        return String(curatedDate(b)).localeCompare(String(curatedDate(a)));
      });
      if (curated.length) {
        html += '<section class="learn-block"><h3>📱 我整理好的 · 點開就能讀（最新優先）</h3>';
        html += '<div class="card-grid">' + curated.map(paperCard).join("") + "</div></section>";
      }
      const pending = total - curated.length;
      if (pending > 0) {
        html += '<p class="hint">⏳ 其餘 ' + pending + " 篇還沒整理，每天早上 8 點我會整理一篇好再推給你，不用自己找。</p>";
      }
      // 學習地圖（分階段路線）
      if ((data.roadmap || []).length) {
        html += '<section class="learn-block"><h3>🗺️ 學習地圖（分階段路線）</h3>';
        data.roadmap.forEach(function (st, si) {
          html += "<h4>階段 " + (si + 1) + "：" + esc(st.name) + "</h4>";
          if (st.goal) html += "<p>" + esc(st.goal) + "</p>";
          if (st.time) html += '<p class="learn-time">⏱ ' + esc(st.time) + "</p>";
          const sp = (data.papers || []).filter(function (p) { return (st.pids || []).indexOf(p.pid) !== -1; });
          if (sp.length) {
            html += '<ol class="step-list">';
            sp.forEach(function (p) {
              const cd = curatedDate(p);
              const tag = cd ? ' <span style="color:#7fbf7f;font-size:.85em">📖 ' + esc(String(cd)) + "</span>"
                              : ' <span style="color:#888;font-size:.85em">⏳ 待整理</span>';
              const chk = checkins["research:" + p.pid] ? " ✅" : "";
              html += '<li><a class="learn-link" href="#/research/' + encodeURIComponent(p.topic) + "/" + encodeURIComponent(p.pid) + '">' + esc(p.title) + "</a>" + chk + tag + "</li>";
            });
            html += "</ol>";
          }
        });
        html += "</section>";
      }
      html += '<div class="card-grid">';
      (data.tracks || []).forEach(function (t) {
        const cnt = (data.papers || []).filter(function (p) { return p.topic === t.name; }).length;
        html += '<a class="card" href="#/research/' + encodeURIComponent(t.name) + '">';
        html += '<span class="card-icon">' + esc(t.icon || "📄") + "</span>";
        html += '<span class="card-title">' + esc(t.name) + "</span>";
        html += '<span class="card-meta">' + cnt + " 篇</span>";
        html += "</a>";
      });
      html += "</div></div>";
      content.innerHTML = html;
    });
  }

  function renderResearchTrack(topicName) {
    const RL = CFG.researchLearning || { icon: "🎓", title: "研究生專區" };
    researchData(function (data) {
      const papers = (data.papers || []).filter(function (p) { return p.topic === topicName; });
      if (!papers.length) return renderNotFound();
      const t = (data.tracks || []).find(function (x) { return x.name === topicName; });
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/research">← 返回「' + esc(RL.title) + '」</a>';
      html += "<h2>" + esc((t && t.icon) || "📄") + " " + esc(topicName) + "</h2>";
      if (t && t.desc) html += '<p class="page-sub">' + esc(t.desc) + "</p>";
      html += '<p class="page-sub">共 ' + papers.length + " 篇，點標題看論文卡片。</p></div>";
      html += '<div class="card-grid">' + papers.map(paperCard).join("") + "</div></div>";
      content.innerHTML = html;
    });
  }

  function easyReadHtml(p) {
    const er = p.easy_read || [];
    if (!er.length) return "";
    let h = '<section class="learn-block"><h3>📖 從零開始的白話精讀（不用翻原文，先讀這段）</h3>';
    er.forEach(function (sec) {
      h += '<div class="learn-block" style="border-left:3px solid #7c9cbf;padding-left:12px;margin:12px 0">' +
           '<h4 style="margin:6px 0">' + esc(sec.h) + '</h4>' +
           '<p style="line-height:1.9;white-space:pre-wrap">' + esc(sec.body) + '</p></div>';
    });
    h += "</section>";
    return h;
  }

  function studyKitHtml(p) {
    const k = p.study_kit;
    let h = "";
    if (k.source_verified) {
      const sv = k.source_verified;
      h += '<section class="learn-block"><h3>✅ 全文驗證</h3><p>' + esc(sv.method || "") +
        "　·　" + esc(String(sv.pages || "")) + " 頁 / " + esc(String(sv.chars || "")) +
        " 字元　·　" + esc(sv.read_at || "") + "</p><p><em>" + esc(sv.note || "") + "</em></p></section>";
    }
    if ((k.pre_read_questions || []).length) {
      h += '<section class="learn-block"><h3>❓ 讀前先想（SQ3R 提問）</h3><ol class="step-list">';
      k.pre_read_questions.forEach(function (q) { h += "<li>" + esc(q) + "</li>"; });
      h += "</ol></section>";
    }
    if (k.pass1_five_c) {
      const f = k.pass1_five_c;
      h += '<section class="learn-block"><h3>🗂️ 第一遍 · 5C 速覽（10 分鐘）</h3>';
      [["category", "類型"], ["context", "脈絡"], ["correctness", "正確性"], ["contributions", "貢獻"], ["clarity", "清晰度"]].forEach(function (pr) {
        if (f[pr[0]]) h += "<p><strong>" + pr[1] + "：</strong>" + esc(f[pr[0]]) + "</p>";
      });
      h += "</section>";
    }
    if ((k.pass2_sections || []).length) {
      h += '<section class="learn-block"><h3>📖 第二遍 · 逐節精讀（60 分鐘）</h3>';
      k.pass2_sections.forEach(function (s) {
        h += '<div style="margin:10px 0;padding:10px 12px;border-left:3px solid #7c9cbf;background:rgba(124,156,191,.07);border-radius:6px">';
        h += "<p><strong>" + esc(s.sec) + "</strong>　<span style='opacity:.75'>讀：" + esc(s.read) + "</span></p>";
        h += "<p>" + esc(s.key) + "</p></div>";
      });
      h += "</section>";
    }
    if ((k.glossary || []).length) {
      h += '<section class="learn-block"><h3>📖 專有名詞完全解釋（' + k.glossary.length + ' 個）</h3><dl style="margin:0">';
      k.glossary.forEach(function (g) {
        h += '<dt style="font-weight:700;margin-top:10px">' + esc(g.term) + (g.zh ? ' <span style="font-weight:400;opacity:.7">（' + esc(g.zh) + "）</span>" : "") + "</dt>";
        h += '<dd style="margin:2px 0 0 0">' + esc(g.why) + "</dd>";
      });
      h += "</dl></section>";
    }
    if ((k.feynman_test || []).length) {
      h += '<section class="learn-block"><h3>🧪 費曼檢驗（講得出來才算讀懂）</h3><ol class="step-list">';
      k.feynman_test.forEach(function (q) { h += "<li>" + esc(q) + "</li>"; });
      h += "</ol></section>";
    }
    if ((k.integration || []).length) {
      h += '<section class="learn-block"><h3>🔗 融會貫通（連回你的論文）</h3>';
      k.integration.forEach(function (it) {
        h += "<p><strong>" + esc(it.link) + "：</strong>";
        if (it.pid) h += '<a class="learn-link" href="#/research/' + encodeURIComponent(p.topic) + "/" + encodeURIComponent(it.pid) + '">' + esc(it.text) + "</a>";
        else h += esc(it.text);
        h += "</p>";
      });
      h += "</section>";
    }
    if ((k.checklist || []).length) {
      h += '<section class="learn-block"><h3>☑️ 讀完自核清單</h3><ul class="step-list" style="list-style:none;padding-left:2px">';
      k.checklist.forEach(function (c) { h += "<li>" + esc(c) + "</li>"; });
      h += "</ul></section>";
    }
    const nkey = "mynote:" + p.pid;
    h += '<section class="learn-block"><h3>🖊️ 我的備註</h3>';
    h += '<textarea id="mynote-box" rows="6" style="width:100%;box-sizing:border-box;font:inherit;padding:8px;border-radius:8px;border:1px solid #8884;background:transparent" placeholder="' + esc(k.my_notes || "寫下你自己的三行心得…") + '"></textarea>';
    h += '<p><button id="mynote-save" class="learn-link" style="cursor:pointer;border:1px solid #7c9cbf;border-radius:8px;padding:6px 14px;background:transparent">儲存備註</button> <span id="mynote-saved" style="opacity:.7"></span></p></section>';
    setTimeout(function () {
      const ta = document.getElementById("mynote-box");
      const btn = document.getElementById("mynote-save");
      const tag = document.getElementById("mynote-saved");
      if (ta) { try { ta.value = localStorage.getItem(nkey) || ""; } catch (e) {} }
      if (btn) btn.addEventListener("click", function () {
        try { localStorage.setItem(nkey, ta.value); if (tag) { tag.textContent = "已儲存 " + new Date().toLocaleTimeString(); } } catch (e) {}
      });
    }, 0);
    return h;
  }

  function renderResearchPaper(topicName, pid) {
    researchData(function (data) {
      const list = (data.papers || []).filter(function (p) { return p.topic === topicName; });
      const i = list.findIndex(function (p) { return p.pid === pid; });
      if (i === -1) return renderNotFound();
      const p = list[i];
      const checkins = loadCheckins();
      const key = "research:" + p.pid;
      const checked = !!checkins[key];
      const byPid = {};
      (data.papers || []).forEach(function (q) { byPid[q.pid] = q; });
      function linkList(arr, label, empty) {
        if (!(arr || []).length) {
          return '<section class="learn-block"><h3>' + label + "</h3><p>" + (empty || "—") + "</p></section>";
        }
        let h = '<section class="learn-block"><h3>' + label + "</h3><ol class=\"step-list\">";
        arr.forEach(function (x) {
          const q = byPid[x];
          if (q) h += '<li><a class="learn-link" href="#/research/' + encodeURIComponent(q.topic) + "/" + encodeURIComponent(q.pid) + '">' + esc(q.title) + "</a>（" + esc(q.year || "") + "）</li>";
          else h += "<li>" + esc(x) + "</li>";
        });
        return h + "</ol></section>";
      }
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/research/' + encodeURIComponent(topicName) + '">← 返回「' + esc(topicName) + '」</a>';
      html += "<h2>" + esc(p.title) + "</h2>";
      html += '<p class="page-sub">' + esc(p.year || "") + "　" + esc(p.venue || "") + "　" + esc(p.level || "");
      if (p.arxiv_id && p.arxiv_id !== "none") html += '　<a href="https://arxiv.org/abs/' + esc(p.arxiv_id) + '" target="_blank" rel="noopener">arXiv:' + esc(p.arxiv_id) + " ↗</a>";
      html += "</p></div>";
      html += '<div class="learn-checkrow"><label><input type="checkbox" data-key="' + esc(key) + '"' + (checked ? " checked" : "") + " />";
      html += "<span>我已經讀完這篇了</span></label></div>";
      if (p.intro) html += '<section class="learn-block"><h3>📖 引言</h3><p>' + esc(p.intro) + "</p></section>";
      html += '<section class="learn-block"><h3>🎯 核心貢獻</h3><ol class="step-list">';
      (Array.isArray(p.core_contribution) ? p.core_contribution : [p.core_contribution]).forEach(function (k) { html += "<li>" + esc(k) + "</li>"; });
      html += "</ol></section>";
      html += linkList(p.builds_on, "⬅️ 承接誰（前置論文）", "暫無（源頭論文）");
      html += linkList(p.influenced, "➡️ 影響誰（延伸閱讀）", "待補");
      if (p.why_for_reader) html += '<section class="learn-block"><h3>🧭 為什麼你要讀</h3><p>' + esc(p.why_for_reader) + "</p></section>";
      if ((p.reading_notes || []).length) {
        html += '<section class="learn-block"><h3>📝 解讀筆記</h3><ol class="step-list">';
        p.reading_notes.forEach(function (k) { html += "<li>" + esc(k) + "</li>"; });
        html += "</ol></section>";
      }
      html += easyReadHtml(p);
      if (p.study_kit) html += studyKitHtml(p);
      html += '<nav class="learn-nav">';
      if (i > 0) html += '<a href="#/research/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i - 1].pid) + '">← 上一篇</a>';
      if (i < list.length - 1) html += '<a href="#/research/' + encodeURIComponent(topicName) + "/" + encodeURIComponent(list[i + 1].pid) + '">下一篇 →</a>';
      html += "</nav></div>";
      content.innerHTML = html;
      const cb = content.querySelector('.learn-checkrow input[type="checkbox"]');
      if (cb) cb.addEventListener("change", function () {
        const d = loadCheckins();
        if (cb.checked) d[cb.dataset.key] = true; else delete d[cb.dataset.key];
        saveCheckins(d);
      });
    });
  }

  // ---- 高中學區 / 大學學區：#/highschool（科目總覽）→ /<科目>（主題清單）→ /<科目>/<id>（主題詳情）----
  const schoolCache = {};

  function schoolData(kind, cb) {
    if (schoolCache[kind]) return cb(schoolCache[kind]);
    const label = kind === "highschool" ? "高中學區" : "大學學區";
    content.innerHTML = '<div class="page"><p class="hint">📚 載入' + label + '中…</p></div>';
    fetch("learn/" + kind + ".json?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { schoolCache[kind] = d; cb(d); })
      .catch(function () {
        content.innerHTML = '<div class="page"><p class="hint">' + label + '資料載入失敗，請重新整理重試。</p></div>';
      });
  }

  function schoolTopicCard(kind, t) {
    const checkins = loadCheckins();
    const done = checkins[kind + ":" + t.id] ? " ✅" : "";
    let h = '<a class="card card-stock" href="#/' + kind + '/' + encodeURIComponent(t.subject) + "/" + encodeURIComponent(t.id) + '">';
    h += '<span class="card-title">' + esc(t.title) + done + "</span>";
    if (t.tag) h += '<span class="card-meta">' + esc(t.tag) + "</span>";
    h += "</a>";
    return h;
  }

  function renderSchool(kind, subjectName, topicId) {
    const CFGKEY = kind === "highschool" ? "highschoolLearning" : "collegeLearning";
    const SC = CFG[CFGKEY] || { icon: "📚", title: kind === "highschool" ? "高中學區" : "大學學區", desc: "" };
    schoolData(kind, function (data) {
      const subjects = data.subjects || [];
      const topics = data.topics || [];

      // ---- 層 1：科目總覽 ----
      if (subjectName === undefined) {
        const checkins = loadCheckins();
        const total = topics.length;
        const doneN = topics.filter(function (t) { return !!checkins[kind + ":" + t.id]; }).length;
        const pct = total ? Math.round(doneN * 100 / total) : 0;
        let html = '<div class="page"><div class="hero">';
        html += "<h2>" + esc(SC.icon) + " " + esc(SC.title) + "</h2>";
        html += '<p class="hero-sub">' + esc(SC.desc || "") + "</p>";
        html += '<div class="progress-card"><div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
        html += '<p class="progress-text">已讀 <b>' + doneN + "</b> / " + total + " 篇（" + pct + "%）</p></div>";
        html += "</div>";
        html += '<div class="card-grid">';
        subjects.forEach(function (s) {
          const cnt = topics.filter(function (t) { return t.subject === s.name; }).length;
          html += '<a class="card" href="#/' + kind + '/' + encodeURIComponent(s.name) + '">';
          html += '<span class="card-icon">' + esc(s.icon || "📖") + "</span>";
          html += '<span class="card-title">' + esc(s.name) + "</span>";
          html += '<span class="card-meta">' + cnt + " 篇</span>";
          html += "</a>";
        });
        html += "</div></div>";
        content.innerHTML = html;
        return;
      }

      // ---- 層 2：科目 → 主題清單 ----
      if (topicId === undefined) {
        const subj = subjects.find(function (s) { return s.name === subjectName; });
        const list = topics.filter(function (t) { return t.subject === subjectName; });
        let html = '<div class="page"><div class="page-head">';
        html += '<a class="back-link" href="#/' + kind + '">← 返回「' + esc(SC.title) + '」</a>';
        html += "<h2>" + esc((subj && subj.icon) || "📖") + " " + esc(subjectName) + "</h2>";
        if (subj && subj.desc) html += '<p class="page-sub">' + esc(subj.desc) + "</p>";
        html += "</div>";
        if (!list.length) {
          html += '<p class="hint">這個學科還沒有內容，之後會逐章補上。</p>';
        } else if (list.some(function (t) { return t.grade; })) {
          // 課本式：依年級分組，年級內按章序
          var GORD = { "高一": 0, "高二": 1, "高三": 2 };
          var grades = [];
          list.forEach(function (t) { if (grades.indexOf(t.grade) === -1) grades.push(t.grade); });
          grades.sort(function (a, b) { return (GORD[a] === undefined ? 9 : GORD[a]) - (GORD[b] === undefined ? 9 : GORD[b]); });
          grades.forEach(function (g) {
            var gl = list.filter(function (t) { return t.grade === g; })
                         .sort(function (a, b) { return (a.chapter_no || 0) - (b.chapter_no || 0); });
            html += '<h3 style="margin:18px 0 8px">' + esc(g) + "　<span style=\"opacity:.6;font-size:.85em\">" + gl.length + " 章</span></h3>";
            html += '<div class="card-grid">' + gl.map(function (t) { return schoolTopicCard(kind, t); }).join("") + "</div>";
          });
        } else {
          html += '<div class="card-grid">' + list.map(function (t) { return schoolTopicCard(kind, t); }).join("") + "</div>";
        }
        html += "</div>";
        content.innerHTML = html;
        return;
      }

      // ---- 層 3：主題詳情 ----
      const list = topics.filter(function (t) { return t.subject === subjectName; });
      const i = list.findIndex(function (t) { return t.id === topicId; });
      if (i === -1) return renderNotFound();
      const t = list[i];
      const key = kind + ":" + t.id;
      const checkins = loadCheckins();
      const checked = !!checkins[key];
      let html = '<div class="page"><div class="page-head">';
      html += '<a class="back-link" href="#/' + kind + '/' + encodeURIComponent(subjectName) + '">← 返回「' + esc(subjectName) + '」</a>';
      html += "<h2>" + esc(t.title) + "</h2>";
      if (t.tag) html += '<p class="page-sub">' + esc(subjectName) + "　" + esc(t.tag) + "</p>";
      html += "</div>";
      html += '<div class="learn-checkrow"><label><input type="checkbox" data-key="' + esc(key) + '"' + (checked ? " checked" : "") + " />";
      html += "<span>我已經讀完這篇了</span></label></div>";
      if (t.intro) html += '<section class="learn-block"><h3>📖 導讀</h3><p>' + esc(t.intro) + "</p></section>";
      if ((t.concepts || []).length) {
        html += '<section class="learn-block"><h3>🧠 核心概念</h3><ol class="step-list">';
        t.concepts.forEach(function (c) { html += "<li>" + esc(c) + "</li>"; });
        html += "</ol></section>";
      }
      if ((t.formulas || []).length) {
        html += '<section class="learn-block"><h3>🧮 公式與整理</h3><ol class="step-list">';
        t.formulas.forEach(function (f) { html += "<li>" + esc(f) + "</li>"; });
        html += "</ol></section>";
      }
      if ((t.pitfalls || []).length) {
        html += '<section class="learn-block"><h3>⚠️ 常見陷阱</h3><ul class="step-list">';
        t.pitfalls.forEach(function (p) { html += "<li>" + esc(p) + "</li>"; });
        html += "</ul></section>";
      }
      if ((t.self_check || []).length) {
        html += '<section class="learn-block"><h3>🧪 自我檢測（講得出來才算讀懂）</h3><ol class="step-list">';
        t.self_check.forEach(function (q) { html += "<li>" + esc(q) + "</li>"; });
        html += "</ol></section>";
      }
      if ((t.demos || []).length) {
        html += '<section class="learn-block"><h3>🔬 演示實驗</h3><ol class="step-list">';
        t.demos.forEach(function (dm) { html += "<li>" + esc(dm) + "</li>"; });
        html += "</ol></section>";
      }
      const nkey = "schoolnote:" + kind + ":" + t.id;
      html += '<section class="learn-block"><h3>🖊️ 我的備註</h3>';
      html += '<textarea id="schoolnote-box" rows="6" style="width:100%;box-sizing:border-box;font:inherit;padding:8px;border-radius:8px;border:1px solid #8884;background:transparent" placeholder="寫下你自己的三行心得…"></textarea>';
      html += '<p><button id="schoolnote-save" class="learn-link" style="cursor:pointer;border:1px solid #7c9cbf;border-radius:8px;padding:6px 14px;background:transparent">儲存備註</button> <span id="schoolnote-saved" style="opacity:.7"></span></p></section>';
      html += '<nav class="learn-nav">';
      if (i > 0) html += '<a href="#/' + kind + '/' + encodeURIComponent(subjectName) + "/" + encodeURIComponent(list[i - 1].id) + '">← 上一章</a>';
      if (i < list.length - 1) html += '<a href="#/' + kind + '/' + encodeURIComponent(subjectName) + "/" + encodeURIComponent(list[i + 1].id) + '">下一章 →</a>';
      html += "</nav></div>";
      content.innerHTML = html;

      const cb = content.querySelector('.learn-checkrow input[type="checkbox"]');
      if (cb) cb.addEventListener("change", function () {
        const d = loadCheckins();
        if (cb.checked) d[cb.dataset.key] = true; else delete d[cb.dataset.key];
        saveCheckins(d);
      });
      setTimeout(function () {
        const ta = document.getElementById("schoolnote-box");
        const btn = document.getElementById("schoolnote-save");
        const tag = document.getElementById("schoolnote-saved");
        if (ta) { try { ta.value = localStorage.getItem(nkey) || ""; } catch (e) {} }
        if (btn) btn.addEventListener("click", function () {
          try { localStorage.setItem(nkey, ta.value); if (tag) { tag.textContent = "已儲存 " + new Date().toLocaleTimeString(); } } catch (e) {}
        });
      }, 0);
    });
  }

  // ---- DDIA·資料系統精讀：#/ddia（章節總覽）→ #/ddia/<chId>（內嵌該章伴讀頁 ddia/<chId>.html）----
  function ddiaChapters() {
    const DL = CFG.ddiaLearning || { parts: [] };
    return DL.parts.reduce(function (all, part) { return all.concat(part.chapters); }, []);
  }
  function renderDdia() {
    const DL = CFG.ddiaLearning;
    if (!DL) return renderNotFound();
    const all = ddiaChapters();
    const ready = all.filter(function (c) { return c.ready; }).length;
    const pct = all.length ? Math.round((ready / all.length) * 100) : 0;
    let html = '<div class="page"><div class="hero">';
    html += '<h2>' + esc(DL.icon) + " " + esc(DL.title) + '</h2>';
    html += '<p class="hero-sub">' + esc(DL.desc) + '</p>';
    html += '<div class="progress-card"><div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
    html += '<p class="progress-text">伴讀頁已完成 <b>' + ready + '</b> / ' + all.length + ' 章 · ' + esc(DL.source) +
      ' · <a target="_blank" rel="noopener" href="' + esc(DL.readUrl) + '">讀原文 ↗</a></p></div></div>';
    if (DL.overview) {
      html += '<div class="card-grid"><a class="card" href="#/ddia/' + encodeURIComponent(DL.overview.id) + '">';
      html += '<span class="card-icon">🗺️</span><span class="card-title">' + esc(DL.overview.title) + '</span>';
      html += '<span class="card-meta">12 章串成一張地圖 · 跨章總複習</span></a></div>';
    }
    DL.parts.forEach(function (part) {
      html += '<h3>' + esc(part.name) + '</h3><div class="card-grid">';
      part.chapters.forEach(function (c) {
        const n = c.id.replace("ch", "");
        if (c.ready) html += '<a class="card" href="#/ddia/' + encodeURIComponent(c.id) + '">';
        else html += '<div class="card" style="opacity:.5">';
        html += '<span class="card-icon">' + esc(n) + '</span>';
        html += '<span class="card-title">' + esc(c.title) + '</span>';
        html += '<span class="card-meta">' + (c.ready ? "互動伴讀 · 測驗 · 閃卡" : "撰寫中") + '</span>';
        html += c.ready ? '</a>' : '</div>';
      });
      html += '</div>';
    });
    html += '</div>';
    content.innerHTML = html;
  }
  function renderDdiaChapter(chId) {
    const DL = CFG.ddiaLearning;
    const list = ddiaChapters().filter(function (c) { return c.ready; }).map(function (c) {
      return { id: c.id, icon: DL.icon, title: "第 " + c.id.replace("ch", "") + " 章 · " + c.title, url: "ddia/" + c.id + ".html" };
    });
    if (DL.overview) list.unshift({ id: DL.overview.id, icon: "🗺️", title: DL.overview.title, url: "ddia/" + DL.overview.id + ".html" });
    return renderEmbed(list, chId, "DDIA", "#/ddia", DL.title);
  }

  function renderFinance(fid) { return renderEmbed(CFG.financeLinks, fid, "財務分析站"); }
  function renderGame(gid) { return renderEmbed(CFG.gameLinks, gid, "遊戲"); }
  function renderEmbed(list, id, kindLabel, backHref, backTitle) {
    const f = (list || []).find(function (x) { return x.id === id; });
    if (!f) return renderNotFound();

    let html = '<div class="page page-embed">';
    if (backHref) html += '<a class="back-link" href="' + esc(backHref) + '">← 返回「' + esc(backTitle) + '」</a>';
    html += '<div class="page-head embed-head">';
    html += '<div><h2>' + esc(f.icon) + " " + esc(f.title) + '</h2>';
    html += '<p class="page-sub">' + esc(f.url) + '</p></div>';
    html += '<div class="embed-actions">';
    html += '<button id="reload-frame" class="btn">↻ 重新載入</button>';
    html += '<a class="btn" target="_blank" rel="noopener" href="' + esc(f.url) + '">在新分頁開啟 ↗</a>';
    html += '</div></div>';
    html += '<div class="embed-wrap"><div id="embed-fallback" class="embed-fallback" hidden>';
    html += '<p>此站點可能不允許內嵌顯示。</p>';
    html += '<a class="btn" target="_blank" rel="noopener" href="' + esc(f.url) + '">直接前往 ' + esc(f.title) + ' ↗</a>';
    html += '</div>';
    html += '<iframe id="embed-frame" src="' + esc(f.url) + '" title="' + esc(f.title) + '" loading="lazy"></iframe>';
    html += '</div></div>';
    content.innerHTML = html;

    document.getElementById("reload-frame").addEventListener("click", function () {
      const fr = document.getElementById("embed-frame");
      fr.src = f.url + "?r=" + Date.now();
    });
    // 若站點擋內嵌（X-Frame-Options / CSP），iframe 不會觸發 load 或很快 load 空白頁：
    // 給 4 秒時間，若無 load 事件則顯示 fallback。
    const fr = document.getElementById("embed-frame");
    let loaded = false;
    fr.addEventListener("load", function () { loaded = true; });
    setTimeout(function () {
      if (!loaded) document.getElementById("embed-fallback").hidden = false;
    }, 4000);
  }

  // ---- 美食地圖 ----
  const foodState = { data: null, cuisine: "", city: "", district: "", price: "", q: "" };

  function foodAvgPrice(r) {
    if (r.price_min == null && r.price_max == null) return null;
    if (r.price_min == null) return r.price_max;
    if (r.price_max == null) return r.price_min;
    return (r.price_min + r.price_max) / 2;
  }

  function foodInBand(r, bandIdx) {
    if (bandIdx === "") return true;
    const avg = foodAvgPrice(r);
    if (bandIdx === "unknown") return avg == null;
    const b = CFG.foodMap.priceBands[Number(bandIdx)];
    return avg != null && (b.min == null || avg >= b.min) && (b.max == null || avg < b.max);
  }

  function foodMatches(r, s) {
    if (s.cuisine && (r.cuisines || []).indexOf(s.cuisine) === -1) return false;
    if (s.city && r.city !== s.city) return false;
    if (s.district && r.district !== s.district) return false;
    if (!foodInBand(r, s.price)) return false;
    if (s.q) {
      const hay = [r.name, r.city, r.district, r.address].concat(r.cuisines || [], r.signature || []).join(" ").toLowerCase();
      if (hay.indexOf(s.q.toLowerCase()) === -1) return false;
    }
    return true;
  }

  function foodUniq(list) {
    return list.filter(function (v, i) { return v && list.indexOf(v) === i; }).sort(function (a, b) { return a.localeCompare(b, "zh-Hant"); });
  }

  function foodOptions(values, selected, allLabel) {
    return '<option value="">' + esc(allLabel) + '</option>' + values.map(function (v) {
      return '<option value="' + esc(v) + '"' + (v === selected ? " selected" : "") + '>' + esc(v) + '</option>';
    }).join("");
  }

  function foodMapUrl(r) {
    const q = encodeURIComponent([r.name, r.address || (r.city || "") + (r.district || "")].join(" ").trim());
    return "https://www.google.com/maps/search/?api=1&query=" + q + (r.place_id ? "&query_place_id=" + encodeURIComponent(r.place_id) : "");
  }

  // 品牌歸組：名稱去掉「分支後綴」後的相同名稱視為同品牌，
  // 例：「序序茶 台北伊通店」＝「序序茶」。顯示時合并成一筆，filter 命中任一門市即算。
  function foodBrand(r) {
    return String(r.name || "").replace(/[（(][^（()）]*[）)]$/, "").replace(/[\s\-\u2013\u2014（(][^\s\-）)（(]{0,12}(?:店|門市|本店|總店)[）)]?$/, "") || r.name;
  }

  function foodBrandKey(r) {
    return foodBrand(r);
  }

  function foodGroupList(list) {
    const map = new Map();
    list.forEach(function (r) {
      const k = foodBrandKey(r);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(r);
    });
    return map;
  }

  function foodGroupPrice(members) {
    let lo = null, hi = null;
    members.forEach(function (r) {
      if (r.price_min != null) lo = lo == null ? r.price_min : Math.min(lo, r.price_min);
      if (r.price_max != null) hi = hi == null ? r.price_max : Math.max(hi, r.price_max);
    });
    let price = "價格未知";
    if (lo != null || hi != null) {
      if (lo != null && lo <= 1 && hi != null) price = hi + " 元以下";
      else if (lo != null && hi != null && lo !== hi) price = "NT$" + lo + "\u2013" + hi;
      else price = "NT$" + (lo != null ? lo : hi);
      price += " / 人";
    }
    return price;
  }

  function foodBrandCard(members) {
    const cuisines = [];
    const signature = [];
    members.forEach(function (r) {
      (r.cuisines || []).forEach(function (c) { if (cuisines.indexOf(c) === -1) cuisines.push(c); });
      (r.signature || []).forEach(function (s) { if (signature.indexOf(s) === -1) signature.push(s); });
    });
    const name = members.map(foodBrandKey).sort(function (a, b) { return a.length - b.length; })[0];
    let html = '<div class="food-card">';
    html += '<div class="food-card-head"><span class="food-name">' + esc(name) +
      (members.some(function (r) { return r.business_status === "CLOSED_TEMPORARILY"; }) ? ' <span class="food-closed">暫停營業</span>' : '') + '</span>';
    html += '<span class="food-price">' + esc(foodGroupPrice(members)) + '</span></div>';
    if (cuisines.length) {
      html += '<div class="food-tags">' + cuisines.map(function (c) { return '<span class="food-tag">' + esc(c) + '</span>'; }).join("") + '</div>';
    }
    if (signature.length) html += '<div class="food-sig">主打：' + esc(signature.join("、")) + '</div>';
    html += '<div class="food-links">';
    members.forEach(function (r) {
      const label = members.length > 1
        ? ([r.city, r.district].filter(Boolean).join(" ") || "地點未知")
        : ([r.city, r.district].filter(Boolean).join(" ") || "地圖");
      html += '<a target="_blank" rel="noopener" href="' + esc(foodMapUrl(r)) + '">📍 ' + esc(label) + ' ↗</a>';
    });
    (members[0].sources || []).forEach(function (s, i) {
      if (/^https?:\/\//.test(s.url || "")) {
        html += '<a target="_blank" rel="noopener" href="' + esc(s.url) + '">' + esc(s.label || ("來源 " + (i + 1))) + ' ↗</a>';
      }
    });
    html += '</div></div>';
    return html;
  }

  function paintFoodList() {
    const s = foodState;
    const all = s.data.restaurants || [];
    const groups = foodGroupList(all);
    const total = groups.size;
    const hits = [];
    groups.forEach(function (members) {
      if (members.some(function (r) { return foodMatches(r, s); })) hits.push(members);
    });
    hits.sort(function (a, b) { return foodBrandKey(a[0]).localeCompare(foodBrandKey(b[0]), "zh-Hant"); });
    const list = document.getElementById("food-list");
    document.getElementById("food-count").textContent = "共 " + hits.length + " 間" + (hits.length !== total ? "（全部 " + total + " 間）" : "");
    list.innerHTML = hits.length ? hits.map(foodBrandCard).join("") : '<p class="hint">沒有符合條件的店家，換個條件試試。</p>';
  }

  function paintFoodFilters() {
    const s = foodState;
    const all = s.data.restaurants || [];
    const cuisines = foodUniq([].concat.apply([], all.map(function (r) { return r.cuisines || []; })));
    const cities = foodUniq(all.map(function (r) { return r.city; }));
    const districts = foodUniq(all.filter(function (r) { return !s.city || r.city === s.city; }).map(function (r) { return r.district; }));
    const bands = CFG.foodMap.priceBands.map(function (b, i) {
      return '<option value="' + i + '"' + (String(i) === s.price ? " selected" : "") + '>' + esc(b.label) + '</option>';
    }).join("");
    document.getElementById("food-filters").innerHTML =
      '<input id="food-q" class="food-input" type="search" placeholder="搜尋店名或餐點" value="' + esc(s.q) + '">' +
      '<select id="food-cuisine" class="food-input">' + foodOptions(cuisines, s.cuisine, "全部種類") + '</select>' +
      '<select id="food-city" class="food-input">' + foodOptions(cities, s.city, "全部縣市") + '</select>' +
      '<select id="food-district" class="food-input"' + (districts.length ? "" : " disabled") + '>' + foodOptions(districts, s.district, "全部區") + '</select>' +
      '<select id="food-price" class="food-input"><option value="">全部價位</option>' + bands +
      '<option value="unknown"' + (s.price === "unknown" ? " selected" : "") + '>價格未知</option></select>';
    [["food-cuisine", "cuisine"], ["food-district", "district"], ["food-price", "price"]].forEach(function (p) {
      document.getElementById(p[0]).addEventListener("change", function (e) { s[p[1]] = e.target.value; paintFoodList(); });
    });
    document.getElementById("food-city").addEventListener("change", function (e) {
      s.city = e.target.value;
      s.district = "";
      paintFoodFilters();
      paintFoodList();
    });
    document.getElementById("food-q").addEventListener("input", function (e) { s.q = e.target.value.trim(); paintFoodList(); });
  }

  function renderFood() {
    const F = CFG.foodMap;
    if (!F) return renderNotFound();
    let html = '<div class="page"><div class="hero">';
    html += '<h2>' + esc(F.icon) + " " + esc(F.title) + '</h2>';
    html += '<p class="hero-sub">' + esc(F.desc) + '</p>';
    const links = (F.links || []).filter(function (l) { return l.url; });
    if (links.length) {
      html += '<p class="food-links">' + links.map(function (l) {
        return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>';
      }).join("") + '</p>';
    }
    html += '</div><div id="food-filters" class="food-filters"></div>';
    html += '<p id="food-count" class="food-count">載入中…</p><div id="food-list" class="food-grid"></div></div>';
    content.innerHTML = html;
    fetch(F.dataUrl + "?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        if (location.hash !== "#/food") return;
        foodState.data = d;
        paintFoodFilters();
        paintFoodList();
      })
      .catch(function () {
        document.getElementById("food-count").textContent = "目前還沒有上架的店家。";
      });
  }

  function renderNotFound() {
    content.innerHTML = '<div class="page"><div class="hero"><h2>🧭 迷路了</h2>' +
      '<p class="hero-sub">這個頁面不存在，從左側選一個吧。</p>' +
      '<p><a class="btn" href="#/home">回到總覽</a></p></div></div>';
  }

  // ---- 路由 ----
  function route() {
    const hash = location.hash || "#/home";
    highlightActive(hash);
    sidebar.classList.remove("open");
    if (hash === "#/home" || hash === "") return renderHome();
    const grow = growPage();
    if (grow) {
      if (window.GROW) window.GROW.page(content, grow.name, grow.id);
      else content.innerHTML = '<div class="page"><p>載入中…</p></div>';
      return;
    }
    if (hash.startsWith("#/section/")) return renderSection(decodeURIComponent(hash.slice("#/section/".length)));
    if (hash.startsWith("#/cat/")) {
      const rest = decodeURIComponent(hash.slice("#/cat/".length));
      const slash = rest.indexOf("/");
      if (slash === -1) return renderCategory(rest);
      const idx = parseInt(rest.slice(slash + 1), 10);
      if (Number.isNaN(idx)) return renderNotFound();
      return renderLearn(rest.slice(0, slash), idx);
    }
    if (hash === "#/stocks" || hash.startsWith("#/stocks/")) {
      const rest = decodeURIComponent(hash.slice("#/stocks".length)).replace(/^\//, "");
      if (!rest) return renderStocks();
      const slash = rest.indexOf("/");
      if (slash === -1) return renderStockTopic(rest);
      return renderStockVideo(rest.slice(0, slash), rest.slice(slash + 1));
    }
    if (hash === "#/books" || hash.startsWith("#/books/")) {
      const rest = decodeURIComponent(hash.slice("#/books".length)).replace(/^\//, "");
      if (!rest) return renderBooks();
      const slash = rest.indexOf("/");
      if (slash === -1) return renderBookTopic(rest);
      return renderBookVideo(rest.slice(0, slash), rest.slice(slash + 1));
    }
    if (hash === "#/world" || hash.startsWith("#/world/")) {
      const rest = decodeURIComponent(hash.slice("#/world".length)).replace(/^\//, "");
      if (!rest) return renderWorld();
      const p = rest.split("/");
      if (p.length === 1) return renderWorldContinent(p[0]);
      if (p.length === 2) return renderWorldEra(p[0], p[1]);
      if (p.length === 3) return renderWorldCountry(p[0], p[1], p[2]);
      return renderWorldStory(p[0], p[1], p[2], p[3]);
    }
    if (hash === "#/boyin" || hash.startsWith("#/boyin/")) {
      const rest = decodeURIComponent(hash.slice("#/boyin".length)).replace(/^\//, "");
      if (!rest) return renderBoyin();
      const slash = rest.indexOf("/");
      if (slash === -1) return renderBoyinTopic(rest);
      return renderBoyinVideo(rest.slice(0, slash), rest.slice(slash + 1));
    }
    if (hash === "#/amt" || hash.startsWith("#/amt/")) {
      const rest = decodeURIComponent(hash.slice("#/amt".length)).replace(/^\//, "");
      if (!rest) return renderAmt();
      const slash = rest.indexOf("/");
      if (slash === -1) return renderAmtTopic(rest);
      return renderAmtVideo(rest.slice(0, slash), rest.slice(slash + 1));
    }
    if (hash.startsWith("#/game/")) return renderGame(decodeURIComponent(hash.slice("#/game/".length)));
    if (hash === "#/research" || hash.startsWith("#/research/")) {
      const rest = decodeURIComponent(hash.slice("#/research".length).replace(/^\//, ""));
      if (!rest) return renderResearch();
      const slash = rest.indexOf("/");
      if (slash === -1) return renderResearchTrack(rest);
      return renderResearchPaper(rest.slice(0, slash), rest.slice(slash + 1));
    }
    if (hash === "#/highschool" || hash.startsWith("#/highschool/")) {
      const rest = decodeURIComponent(hash.slice("#/highschool".length)).replace(/^\//, "");
      if (!rest) return renderSchool("highschool");
      const p = rest.split("/");
      if (p.length === 1) return renderSchool("highschool", p[0]);
      return renderSchool("highschool", p[0], p[1]);
    }
    if (hash === "#/college" || hash.startsWith("#/college/")) {
      const rest = decodeURIComponent(hash.slice("#/college".length)).replace(/^\//, "");
      if (!rest) return renderSchool("college");
      const p = rest.split("/");
      if (p.length === 1) return renderSchool("college", p[0]);
      return renderSchool("college", p[0], p[1]);
    }
    if (hash === "#/ddia" || hash.startsWith("#/ddia/")) {
      const rest = decodeURIComponent(hash.slice("#/ddia".length)).replace(/^\//, "");
      return rest ? renderDdiaChapter(rest) : renderDdia();
    }
    if (hash === "#/food") return renderFood();
    if (hash.startsWith("#/finance/")) return renderFinance(decodeURIComponent(hash.slice("#/finance/".length)));
    renderNotFound();
  }
  window.addEventListener("hashchange", route);

  // ---- 手機選單 ----
  menuToggle.addEventListener("click", function () {
    sidebar.classList.toggle("open");
  });

  buildNav();
  route();
  loadGrow();
})();
