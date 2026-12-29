// 跨裝置同步：進度存在使用者自己的 GitHub 私人倉庫，沒有經過其他伺服器。
// 每次都是「抓下來 → 合併 → 有不同才寫回去」；被別台搶先寫入就重來一次。
(function (root) {
  const KEY = "gaoji-daren-grow-sync", API = "https://api.github.com/repos/", FILE = "progress.json", TRIES = 4, WAIT = 4000, STALE = 60000;
  const say = function (text) { const e = new Error(text); e.plain = true; return e; };
  const encode = function (x) { return btoa(Array.from(new TextEncoder().encode(x), function (b) { return String.fromCharCode(b); }).join("")); };
  const decode = function (x) { return new TextDecoder().decode(Uint8Array.from(atob(x.trim()), function (ch) { return ch.charCodeAt(0); })); };

  // host：{ fetch, storage, take(遠端內容) → { text, changed } 或 null, onStatus }
  function create(host) {
    let running = null, again = false, timer = 0, status = { at: 0, error: "" };
    const config = function () { try { return JSON.parse(host.storage.getItem(KEY)); } catch (e) { return null; } };
    const tell = function (next) { status = Object.assign({}, status, next); host.onStatus(status); };

    async function call(c, path, options) {
      let r;
      try {
        r = await host.fetch(API + c.repo + path, Object.assign({ cache: "no-store" }, options, {
          headers: { Authorization: "Bearer " + c.token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
        }));
      } catch (e) { throw say("現在連不上網路，等一下會自動再試。"); }
      if (r.status === 401) throw say("鑰匙過期或被取消了，請重新建立一把再接上。");
      if (r.status === 429 || (r.status === 403 && r.headers.get("x-ratelimit-remaining") === "0")) throw say("同步太頻繁，GitHub 要我們等一下，晚點會自動再試。");
      if (r.status === 403) throw say("這把鑰匙不能寫入倉庫，Contents 權限要選 Read and write。");
      return r;
    }
    const body = async function (r) { if (!r.ok) throw say("GitHub 暫時有問題（" + r.status + "），晚點會自動再試。"); return r.json(); };

    async function once(c) {
      for (let i = 0; i < TRIES; i++) {
        const r = await call(c, "/contents/" + FILE);
        let sha, remote = null;
        if (r.status !== 404) {
          let file = await body(r);
          sha = file.sha;
          if (file.encoding !== "base64") file = await body(await call(c, "/git/blobs/" + sha)); // 超過 1 MB 時內容要另外拿
          try { remote = JSON.parse(decode(file.content)); } catch (e) { throw say("倉庫裡的進度檔壞了，為了安全先不覆蓋它。"); }
        }
        const mine = host.take(remote);
        if (!mine) throw say("倉庫裡的進度檔讀不懂，為了安全先不覆蓋它。");
        if (!mine.changed) return;
        const w = await call(c, "/contents/" + FILE, { method: "PUT", body: JSON.stringify(Object.assign({ message: "更新進度", content: encode(mine.text) }, sha ? { sha: sha } : {})) });
        if (w.status === 404) throw say("找不到這個倉庫，可能改名或刪掉了。");
        if (w.status === 409 || w.status === 422) continue; // 另一台剛好先寫入
        await body(w);
        return;
      }
      throw say("另一台裝置正在同步，等一下會自動再試。");
    }

    function now() {
      if (!config()) return Promise.resolve(false);
      if (running) { again = true; return running; }
      clearTimeout(timer);
      timer = 0;
      running = (async function () {
        tell({ busy: true });
        try {
          do { again = false; const c = config(); if (c) await once(c); } while (again);
          tell({ busy: false, at: Date.now(), error: "" });
          return true;
        } catch (e) {
          tell({ busy: false, error: e.plain ? e.message : "同步時出了問題，進度還在這台裝置上。" });
          if (!e.plain) console.error(e);
          return false;
        } finally { running = null; }
      })();
      return running;
    }

    async function connect(repo, token) {
      const c = { repo: repo.trim().replace(/^https:\/\/github\.com\//, "").replace(/(\.git)?\/*$/, ""), token: token.trim() };
      if (!/^[\w.-]+\/[\w.-]+$/.test(c.repo)) throw say("倉庫要寫成「帳號/倉庫名稱」。");
      if (!/^[A-Za-z0-9_]{20,255}$/.test(c.token)) throw say("鑰匙看起來不完整，再複製一次。");
      const r = await call(c, "");
      if (r.status === 404) throw say("找不到這個倉庫。名稱可能打錯，或建立鑰匙時沒有選到它。");
      const info = await body(r);
      if (!info.private) throw say("這個倉庫是公開的，別人看得到你的進度。請改成 Private 再接。");
      host.storage.setItem(KEY, JSON.stringify({ repo: info.full_name, token: c.token }));
      return now();
    }

    return {
      connect: connect, now: now,
      repo: function () { const c = config(); return c && c.repo; },
      status: function () { return status; },
      stop: function () { clearTimeout(timer); timer = 0; host.storage.removeItem(KEY); status = { at: 0, error: "" }; },
      changed: function () { if (config()) { clearTimeout(timer); timer = setTimeout(now, WAIT); } },
      leaving: function () { if (timer) now(); },
      back: function () { if (config() && Date.now() - status.at > STALE) now(); },
      // 給另一台掃描的內容：帳號:倉庫:鑰匙，放在網址 # 後面，瀏覽器不會送給任何伺服器
      pass: function () { const c = config(); return c && c.repo.replace("/", ":") + ":" + c.token; },
      open: function (pass) { const m = /^([\w.-]+):([\w.-]+):(\w+)$/.exec(pass); return m && { repo: m[1] + "/" + m[2], token: m[3] }; },
    };
  }
  root.GROW_SYNC = { create: create, encode: encode, decode: decode };
})(typeof window !== "undefined" ? window : globalThis);
