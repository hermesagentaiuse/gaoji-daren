// LeetCode 題目的解答教學，以及在網頁裡執行自己的程式
window.GROW_LAB = (function () {
  const LANGS = { py: "Python", js: "JavaScript", java: "Java", cpp: "C++" };
  const RUNS = { py: { file: "py-worker.js", limit: 10000 }, js: { file: "js-worker.js", limit: 5000 } };
  const LANG_KEY = "gaoji-daren-grow-lang", CODE_KEY = "gaoji-daren-grow-code";
  const THINK_MINUTES = 25;
  const esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  const lessons = {}, workers = {}, begun = {}, seen = {};
  let view = "write", current = null, ticking = 0;

  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function drafts() { try { return JSON.parse(read(CODE_KEY)) || {}; } catch (e) { return {}; } }
  function keep(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } }
  function lang() { const l = read(LANG_KEY); return LANGS[l] ? l : "py"; }

  function lesson(id, version) {
    if (!lessons[id]) {
      lessons[id] = fetch("grow/solutions/" + id + ".json?v=" + version).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
      lessons[id].catch(function () { delete lessons[id]; });
    }
    return lessons[id];
  }

  // ---- 執行 ----
  function worker(l, version) {
    if (workers[l]) return workers[l];
    const w = new Worker("grow/run/" + RUNS[l].file + "?v=" + version);
    const box = { w: w, busy: false };
    box.ready = new Promise(function (ok, no) {
      w.onmessage = function (e) { if (e.data.ready) ok(); else no(new Error(e.data.broken)); };
      w.onerror = function (e) { e.preventDefault(); no(new Error(e.message || "worker")); };
    });
    box.ready.catch(function () { stop(l); });
    workers[l] = box;
    return box;
  }
  function stop(l) { if (workers[l]) { workers[l].w.terminate(); delete workers[l]; } }
  function execute(l, version, job) {
    const box = worker(l, version);
    return box.ready.then(function () {
      return new Promise(function (ok) {
        const timer = setTimeout(function () { stop(l); ok({ error: "跑超過 " + RUNS[l].limit / 1000 + " 秒就先停下來了。檢查迴圈或遞迴會不會停。" }); }, RUNS[l].limit);
        const end = function (r) { clearTimeout(timer); ok(r); };
        box.w.onmessage = function (e) { end(e.data); };
        box.w.onerror = function (e) { e.preventDefault(); stop(l); end({ error: "執行中斷：" + (e.message || "不明原因") }); };
        box.w.postMessage(job);
      });
    }, function () { return { error: l === "py" ? "Python 沒有載入成功。第一次要連網下載，檢查網路後再按一次。" : "沒有載入成功，重新整理後再試。" }; });
  }

  // ---- 畫面 ----
  const show = function (v) { const t = JSON.stringify(v); return t === undefined ? "（沒有回傳）" : t.length > 400 ? t.slice(0, 400) + " …" : t; };
  function input(spec, data) {
    if (spec.kind === "design") return data.map(function (s) { return s[0] + "(" + s.slice(1).map(show).join(", ") + ")"; }).join("\n");
    if (spec.kind === "codec") return "root = " + show(data[0]);
    return spec.params.map(function (p, i) { return p[0] + " = " + show(data[i]); }).join("\n");
  }
  const ANY = { set: "（順序不限）", setset: "（順序不限）", topo: "（其他可行的順序也算對）", rearrange: "（其他排法也算對）", samelen: "（一樣長的也算對）" };
  function verdict(spec, tests, r) {
    if (r.error) return '<div class="g-result bad"><b>還沒跑起來</b><pre>' + esc(r.error) + "</pre></div>";
    const passed = r.results.filter(function (x) { return x.ok; }).length, i = r.results.findIndex(function (x) { return !x.ok; });
    if (i < 0) {
      const slow = Math.max.apply(null, r.results.map(function (x) { return x.ms; }));
      const out = r.results[0].out;
      return '<div class="g-result good"><b>' + passed + " 筆測資全部通過！</b><p>最慢的一筆 " + Math.max(1, Math.round(slow)) + " 毫秒。這裡的測資比較小，要確認夠不夠快，再貼到 LeetCode 送出一次。</p>" + (out ? "<p>第 1 筆印出的內容</p><pre>" + esc(out) + "</pre>" : "") + "</div>";
    }
    const x = r.results[i];
    return '<div class="g-result bad"><b>' + r.results.length + " 筆過了 " + passed + " 筆，第 " + (i + 1) + " 筆不對</b><p>輸入</p><pre>" + esc(input(spec, tests[i][0])) + "</pre><p>應該是" + (ANY[spec.cmp] || "") + "</p><pre>" + esc(show(tests[i][1])) + "</pre><p>你的結果</p><pre>" + esc(x.error || (x.got === null ? "沒有回傳東西" : show(x.got))) + "</pre>" + (x.out ? "<p>印出的內容</p><pre>" + esc(x.out) + "</pre>" : "") + "</div>";
  }

  // 「平均 n」→「平均 O(n)」；「指數」這種說法直接用文字
  function cost(t) {
    const m = /^(平均|接近) (.+)$/.exec(t);
    if (t === "指數") return "指數成長（很慢）";
    return esc(m ? m[1] + " O(" + m[2] + ")" : "O(" + t + ")");
  }
  // 朗讀時把 O(n^2) 唸成 O of n squared
  function aloud(t) {
    return t.replace(/O\(/g, "O of (").replace(/\^2/g, " squared").replace(/\^3/g, " cubed").replace(/\^/g, " to the ").replace(/\*/g, " times ").replace(/sqrt /g, "square root of ");
  }
  function wayHtml(d, i, l) {
    const w = d.ways[i], other = d.ways[1 - i];
    return '<div class="g-way"><h4>' + esc(w.name) + "</h4><p>" + esc(w.idea) + "</p>" +
      (w.steps.length ? "<ol>" + w.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" : "") +
      '<dl class="g-cost"><div><dt>時間</dt><dd>' + cost(w.time) + "</dd></div><div><dt>額外空間</dt><dd>" + cost(w.space) + "</dd></div></dl>" +
      (i ? '<p class="g-note">一般解「' + esc(other.name) + "」：時間 " + cost(other.time) + "，空間 " + cost(other.space) + "。</p>" : "") +
      (w.trap ? '<p class="g-box"><b>容易錯的地方：</b>' + esc(w.trap) + "</p>" : "") +
      '<pre class="g-code" tabindex="0"><code>' + esc(w.code[l]) + "</code></pre>" +
      '<div class="g-row"><button type="button" data-lab="copy">複製程式碼</button>' + (RUNS[l] ? '<button type="button" data-lab="use">放進編輯區執行</button>' : "") + "</div>" +
      (i ? '<div class="g-saying"><b>面試時可以這樣講</b><small>一句話版</small><p lang="en">' + esc(d.say) + '</p><small>完整說明</small><p lang="en">' + esc(d.talk) + '</p><div class="g-row"><button type="button" data-lab="speak">▶ 聽完整說明</button><button type="button" data-lab="slow">▶ 慢一點</button><button type="button" data-lab="hush">■ 停</button></div></div>' : "") + "</div>";
  }
  function writeHtml(p, d, l) {
    if (!RUNS[l]) return '<p class="g-note">' + LANGS[l] + ' 沒辦法直接在瀏覽器裡執行。可以在這裡看它的解答，要測試就<a href="' + p.url + '" target="_blank" rel="noopener">到 LeetCode</a>；想在這裡執行，把語言換成 Python 或 JavaScript。</p>';
    const saved = drafts()[p.id + "." + l];
    return '<label class="g-editor"><span>你的 ' + LANGS[l] + ' 程式</span><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" rows="14" maxlength="20000">' + esc(saved === undefined ? d.start[l] : saved) + "</textarea></label>" +
      '<div class="g-row"><button type="button" class="g-main" data-lab="run">▶ 執行並對答案</button><button type="button" data-lab="reset">清空重寫</button><span class="g-note" data-lab-time></span></div>' +
      '<p class="g-note">' + (l === "py" ? "第一次執行要下載 Python，大約 10 MB，之後就快了。" : "") + "程式只在你的瀏覽器裡跑，會自動存在這台裝置。</p>" +
      '<div data-lab-result aria-live="polite"></div>';
  }

  function mount(box, p, opt) {
    if (current !== p.id) { current = p.id; view = "write"; }
    box.innerHTML = '<p class="g-note">載入中…</p>';
    lesson(p.id, opt.version).then(function (d) { if (box.isConnected && current === p.id) draw(box, p, d, opt); }, function () {
      box.innerHTML = '<p class="g-note g-warn">解答沒有載入成功。</p><button type="button">再試一次</button>';
      box.querySelector("button").onclick = function () { mount(box, p, opt); };
    });
  }
  function draw(box, p, d, opt) {
    const l = lang();
    const tab = function (id, name) { return '<button type="button" data-view="' + id + '" aria-pressed="' + (view === id) + '">' + name + "</button>"; };
    box.innerHTML = '<p class="g-asked"><b>題目</b>' + esc(d.ask) + '</p><div class="g-labbar"><div class="g-tabs">' + tab("write", "自己寫") + tab("0", "一般解") + tab("1", "最優解") + '</div><label>程式語言 <select>' +
      Object.keys(LANGS).map(function (k) { return '<option value="' + k + '"' + (k === l ? " selected" : "") + ">" + LANGS[k] + "</option>"; }).join("") + "</select></label></div>" +
      (view === "write" ? writeHtml(p, d, l) : wayHtml(d, +view, l));
    const area = box.querySelector("textarea"), result = box.querySelector("[data-lab-result]");
    const save = function () {
      const all = drafts(), k = p.id + "." + l;
      if (area.value === d.start[l]) delete all[k]; else all[k] = area.value;
      if (!keep(CODE_KEY, JSON.stringify(all))) opt.toast("這個瀏覽器現在不能存檔，離開前先把程式複製起來。");
    };
    box.querySelector("select").onchange = function (e) { keep(LANG_KEY, e.target.value); draw(box, p, d, opt); box.querySelector("select").focus(); };
    if (area) {
      area.oninput = function () { if (!begun[p.id]) begun[p.id] = Date.now(); save(); };
      area.onkeydown = function (e) { typing(e, area); };
      clock(box, p);
    }
    box.onclick = function (e) {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.view) {
        view = b.dataset.view;
        if (view !== "write") { seen[p.id] = true; opt.onSeen(); }
        draw(box, p, d, opt);
        box.querySelector('[data-view="' + view + '"]').focus();
      }
      const act = b.dataset.lab, way = d.ways[+view];
      if (act === "copy") navigator.clipboard.writeText(way.code[l]).then(function () { opt.toast("已複製。"); }, function () { opt.toast("這個瀏覽器不能自動複製，請手動選取。"); });
      if (act === "speak") opt.speak(aloud(d.talk));
      if (act === "slow") opt.speak(aloud(d.talk), 0.75);
      if (act === "hush" && window.speechSynthesis) speechSynthesis.cancel();
      if (act === "use") {
        const old = drafts()[p.id + "." + l];
        if (old !== undefined && old !== way.code[l] && !confirm("編輯區有你寫的程式，要用這份解答蓋掉嗎？")) return;
        const all = drafts();
        all[p.id + "." + l] = way.code[l];
        keep(CODE_KEY, JSON.stringify(all));
        view = "write";
        draw(box, p, d, opt);
      }
      if (act === "reset") {
        if (area.value !== d.start[l] && !confirm("會清掉你在這題寫的 " + LANGS[l] + " 程式，確定嗎？")) return;
        area.value = d.start[l];
        save();
        result.innerHTML = "";
      }
      if (act === "run") {
        b.disabled = true;
        result.innerHTML = '<p class="g-note">' + (l === "py" && !workers.py ? "正在準備 Python，第一次會比較久…" : "執行中…") + "</p>";
        execute(l, opt.version, { code: area.value, spec: d.spec, tests: d.tests }).then(function (r) {
          b.disabled = false;
          if (!result.isConnected) return;
          result.innerHTML = verdict(d.spec, d.tests, r);
          if (r.results && r.results.every(function (x) { return x.ok; })) { delete begun[p.id]; opt.onPass(result.firstChild); }
        });
      }
    };
  }
  function typing(e, area) {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") { area.dataset.leave = "1"; return; }
    const leave = area.dataset.leave;
    delete area.dataset.leave;
    if (e.key === "Tab" && !e.shiftKey && !leave) { e.preventDefault(); document.execCommand("insertText", false, "    "); }
    if (e.key === "Enter" && !e.shiftKey) {
      const line = area.value.slice(0, area.selectionStart).split("\n").pop();
      e.preventDefault();
      document.execCommand("insertText", false, "\n" + line.match(/^ */)[0] + (/[:{([]\s*$/.test(line) ? "    " : ""));
    }
  }
  function clock(box, p) {
    clearInterval(ticking);
    const tick = function () {
      const at = box.querySelector("[data-lab-time]");
      if (!at) { clearInterval(ticking); return; }
      if (!begun[p.id]) { at.textContent = ""; return; }
      const min = Math.floor((Date.now() - begun[p.id]) / 60000);
      at.textContent = min < 1 ? "" : "已經想了 " + min + " 分鐘" + (min >= THINK_MINUTES ? "，卡住就看提示或解答，不用硬撐" : "");
    };
    tick();
    ticking = setInterval(tick, 15000);
  }

  return { mount: mount, seen: function (id) { return !!seen[id]; } };
})();
