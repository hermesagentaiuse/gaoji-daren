# 自我修養 🥃

在台灣，一步一步成為更厲害、更認真的大人。

一個純靜態網站（無框架、無 build）：左側 sidebar 分類、上方 header、右側內容區隨點擊切換；自己的財經分析站以 iframe 內嵌在右側內容區呈現，不會跳走。

## 使用方式

- **打卡進度**存在瀏覽器 localStorage，換裝置不會帶過去（之後可改成 commit 到 repo）。
- **路由**：`#/home` 總覽、`#/cat/<id>` 分類、`#/finance/<id>` 財經站。

## 新增分類

打開 `config.js`，在 `categories` 陣列加一筆：

```js
{
  id: "reading",            // 唯一 id（英文）
  icon: "📚",
  title: "閱讀清單",
  items: [
    { text: "條目文字", note: "選填備註" },
  ],
}
```

## 新增財經分析站（連結到其他 GitHub Pages）

在 `financeLinks` 陣列加一筆：

```js
{ id: "my-new-site", icon: "📈", title: "我的新分析站", url: "https://hermesagentaiuse.github.io/my-new-site/" }
```

右側內容區會以 iframe 載入該站。若目標站禁止內嵌（X-Frame-Options），會自動顯示「在新分頁開啟」按鈕。

## 🎯 外商之路（養成系統）

首頁最上面的養成區，加上 `#/career` 計畫、`#/leetcode` 刷題、`#/english` 每日英文、`#/interview` 英文面試。

| 檔案 | 內容 |
| --- | --- |
| `grow/core.js` | 計算核心：分數、等級、複習日期、從目標日倒推每週份量、單字複習排程、備份合併。不碰畫面 |
| `grow/data-leetcode.js` | 題單 300 題：必做 75、衝 Google 50、補滿 300 的 175。只放題號、題名、難度、連結和自己寫的提示 |
| `grow/data-patterns.js` | 每個題型的辨認線索：看到什麼，先想哪一招 |
| `grow/data-english.js` | 60 篇面試短文 |
| `grow/data-words.js` | 240 個單字複習用的句子：原句的中文、另一句例句和中文 |
| `grow/data-interview.js` | 36 個分項練習、6 場模擬面試 |
| `grow/data-samples.js` | 面試練習和每日英文口說題的英文範例回答（故事是編的） |
| `grow/lab.js`、`grow/run/` | 題目的解答教學，以及在網頁裡執行自己的 Python／JavaScript 並對答案 |
| `grow/solutions/lc*.json` | 每題的說明、測資、四種語言的解答。**由工具產生，不要直接改** |
| `grow/sync.js` | 跨裝置同步：抓下來、合併、有不同才寫回使用者自己的 GitHub 私人倉庫 |
| `grow/qr.js` | 產生 QR 碼，讓另一台裝置掃了就接上同步 |
| `grow/room.js`、`grow/ui.js`、`grow/grow.css` | 房間插圖、畫面、樣式 |

- 進度是一串事件紀錄，存在 localStorage 的 `gaoji-daren-grow`，分數和等級都由它算出來。題目的代號（例如 `lc1`、`en-sre2`、`iv-b1`）會寫進紀錄，**上線後不要改代號，也不要調換英文短文在主題裡的順序**。
- 同步用的倉庫名稱和鑰匙只存在使用者自己裝置的 localStorage `gaoji-daren-grow-sync`，**不可以寫進這個公開倉庫**。取消的紀錄會留代號在 `gone`，合併時才不會跑回來。
- 錄音存在 IndexedDB 的 `gaoji-daren-grow-audio`，不會上傳，也不在備份裡。
- `grow/` 由 `app.js` 載入，不經過 `index.html`，因為論文排程每天會改 `index.html` 的版本號。改了 `grow/` 裡的檔案，要一起改 `app.js` 的 `GROW_VERSION`。
- 在網頁執行 Python 用的是 Pyodide（從 jsDelivr 下載，約 10 MB），程式碼不會送出瀏覽器。Java 和 C++ 只提供解答，不能在網頁執行。
- 使用者寫的程式存在 localStorage 的 `gaoji-daren-grow-code`，不在備份裡。
- 改完先跑測試：`node --test tests/grow.test.js`

### 改 LeetCode 解答

原稿在 `solutions-src/`：`1-*.txt` 到 `9-*.txt` 是說明、測資和 Python 版，`0-asks.txt` 是題目一句話說明，`code-*.txt` 是另外三種語言，`talk.txt` 是用英文講解法的範例。

```
python tools/solutions.py check          # 兩種解法互相比對，加上隨機測資
python tools/examples.py                 # 下載 LeetCode 官方範例來對答案
python tools/translate.py make js        # 補缺的翻譯並實際執行（java、cpp 也一樣，加 --agy 改用 Gemini）
python tools/translate.py check java     # 只驗證
python tools/talk.py                     # 檢查英文講解的長度和複雜度
python tools/translate.py build          # 產生 grow/solutions/
```

改了 Python 版的演算法，要把 `code-*.txt` 裡同一題的段落刪掉再重翻，`talk.txt` 也要一起改。C++ 用 ssh 送到 `CPP_HOST` 指定的電腦編譯執行，Java 需要本機的 JDK 17，用 Qwen 翻譯要設 `QWEN_BASE_URL`。

## 部署

GitHub Pages（Branch: main / root）。推上去即上線。


## 🎮 遊戲入口
- 三國蝴蝶·文字遊戲（`gameLinks`，iframe 內嵌 https://hermesagentaiuse.github.io/three-kingdoms/ ）
  - 遊戲本體來源：/opt/projects/three-kingdoms-game，重新部署：`node scripts/static-export.js` 後把 out/ push 到 three-kingdoms repo
