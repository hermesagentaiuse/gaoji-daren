// 英文面試練習：36 次分項 + 6 場完整模擬。題目與提示皆為自己撰寫的常見題型。
// 欄位：[代號, 中文標題, 英文題目, 在考什麼, 回答骨架[], 可以直接用的句子[]]
(function (root) {
  const STAGES = [
    { id: "intro", name: "自我介紹", min: 2, items: [
      ["i1", "60 秒自我介紹", "Tell me about yourself.", "能不能在一分鐘內講出「你是誰、做過什麼、為什麼來」。", ["現在：身分與專長一句話", "過去：一個最能代表你的作品或研究", "未來：為什麼這個職位是下一步"], ["I'm a master's student focusing on …", "The project I'm most proud of is …", "I'm now looking for a role where I can …"]],
      ["i2", "介紹一個專案", "Walk me through a project you worked on.", "把技術內容講給沒看過的人聽，並說清楚你自己做的部分。", ["問題是什麼、為什麼重要", "你負責哪一塊", "一個關鍵的技術選擇和理由", "結果，用數字"], ["The problem we were trying to solve was …", "I was responsible for …", "We chose X over Y because …"]],
      ["i3", "為什麼是這家公司、這個職位", "Why do you want to work here, and why this role?", "有沒有做功課，動機是否具體。", ["一個具體吸引你的產品或工程文化", "跟你的經驗怎麼接起來", "你能帶來什麼、想學什麼"], ["What draws me to this role is …", "It lines up well with my experience in …", "I'd love to grow in …"]],
      ["i4", "用白話解釋你的研究", "Explain your research to someone who isn't an engineer.", "能不能把複雜的事講簡單，這也是 Google 很在意的溝通能力。", ["先用一個生活比喻", "再說你解決了哪個難處", "最後說誰會受惠"], ["Imagine you're …", "The tricky part is …", "In practice, this means …"]],
    ] },
    { id: "behavior", name: "行為題 STAR", min: 3, items: [
      ["b1", "最難的技術問題", "Tell me about the hardest technical problem you've solved.", "解決問題的方法，而不只是結果。", ["Situation：背景一兩句", "Task：你要達成什麼", "Action：你試了什麼、為什麼", "Result：結果與學到的事"], ["What made it hard was …", "I narrowed it down by …", "In the end, …"]],
      ["b2", "跟隊友意見不同", "Tell me about a time you disagreed with a teammate.", "能不能對事不對人，用資料討論。", ["分歧點是什麼", "你怎麼先理解對方", "怎麼一起做決定", "關係和結果如何"], ["I first wanted to understand why …", "We agreed to run a quick test …", "Looking back, …"]],
      ["b3", "失敗或犯錯", "Tell me about a time you failed.", "有沒有負起責任，之後做了什麼改變。", ["直接承認是什麼錯", "影響多大", "你當下怎麼補救", "之後改了哪個做法"], ["I underestimated …", "I took responsibility by …", "Since then, I always …"]],
      ["b4", "資訊不足時做決定", "Describe a time you had to make a decision with incomplete information.", "面對模糊時怎麼前進，這是 Googleyness 常見的重點。", ["缺了什麼資訊", "你列出哪些選項和風險", "為什麼選這個，怎麼留退路", "後來驗證的結果"], ["I didn't have the full picture, so …", "I picked the option that was easiest to reverse.", "I set a checkpoint to …"]],
      ["b5", "主動扛起責任", "Tell me about a time you took ownership of something outside your role.", "主動性，以及有沒有把事情做完。", ["你注意到什麼沒人管的事", "為什麼決定去做", "怎麼讓別人一起參與", "留下什麼長期的改善"], ["Nobody owned this, so I …", "I got buy-in by …", "It's still being used today."]],
      ["b6", "時間很趕", "Tell me about a time you had to deliver under a tight deadline.", "取捨與溝通，而不是只會加班。", ["期限和範圍", "你砍掉或延後了什麼", "怎麼提早告知別人", "結果"], ["I cut the scope down to …", "I flagged the risk early …", "We shipped on time, and …"]],
      ["b7", "快速學會新東西", "Tell me about a time you had to learn something quickly.", "學習方法，外商很看重成長速度。", ["要學什麼、多久", "你怎麼拆解", "怎麼確認自己真的懂", "用在哪裡"], ["I started from the smallest working example.", "To check my understanding, I …", "Within two weeks, I was able to …"]],
      ["b8", "收到嚴厲的回饋", "Tell me about a time you received critical feedback.", "能不能接受批評並真的改變。", ["回饋是什麼", "第一反應與後來的想法", "具體改了什麼", "對方之後怎麼說"], ["At first it was hard to hear, but …", "I asked for a concrete example.", "The next time, I …"]],
      ["b9", "幫助別人成功", "Describe a time you helped someone else succeed.", "合作與包容，這也是 Googleyness 的一部分。", ["對方卡在哪裡", "你怎麼幫，而不是代做", "對方的成果", "你學到什麼"], ["Instead of just giving the answer, I …", "We paired on it for …", "What I learned was …"]],
      ["b10", "改善一個流程", "Tell me about something you automated or improved.", "SRE 特別愛問：你會不會主動消滅重複的苦工。", ["原本多花時間、多容易錯", "你做了什麼工具或改變", "前後數字比較", "別人怎麼接手"], ["It used to take us … every week.", "I wrote a small script that …", "That cut the time from … to …"]],
    ] },
    { id: "tech", name: "技術問答", min: 3, items: [
      ["t1", "開口解題：Two Sum", "Solve Two Sum out loud. Explain your approach before you code.", "寫程式時能不能一直說出你在想什麼。", ["重述題目並問清楚限制", "先講暴力解和複雜度", "講更好的解法與取捨", "說出測試案例"], ["Let me make sure I understand the question.", "The brute-force approach would be …", "We can trade space for time by …"]],
      ["t2", "時間與空間複雜度", "How do you analyze the time and space complexity of your solution?", "會不會講清楚 n 是什麼，以及最壞情況。", ["定義輸入大小", "逐段算迴圈與資料結構", "說最壞與平均", "能不能更好"], ["Where n is the number of …", "The bottleneck is …", "I don't think we can do better than …, because …"]],
      ["t3", "雜湊表怎麼運作", "How does a hash table work, and when does it perform badly?", "基本功：碰撞、擴容、最壞情況。", ["雜湊函式到桶子", "碰撞怎麼處理", "負載率與擴容", "什麼時候變慢"], ["On average, lookups are constant time.", "When two keys land in the same bucket, …", "It resizes once …"]],
      ["t4", "行程與執行緒", "What's the difference between a process and a thread?", "記憶體是否共用，以及因此帶來的風險。", ["各自擁有什麼", "共用的好處與危險", "切換成本", "什麼時候選哪個"], ["Threads share the same address space, whereas …", "The downside is …", "I'd go with processes when …"]],
      ["t5", "資料庫索引", "What is a database index, and what does it cost you?", "知道索引不是免費的。", ["像書的索引", "為什麼查詢變快", "寫入與空間的代價", "怎麼判斷該不該加"], ["It speeds up reads at the cost of …", "I'd look at the query plan first.", "It won't help if …"]],
      ["t6", "交易與隔離", "What does a database transaction guarantee?", "ACID 用自己的話講，並舉一個出錯的例子。", ["全部成功或全部取消", "同時進行時會看到什麼", "寫下去就不會掉", "隔離越高、代價越大"], ["Either all of it happens or none of it does.", "For example, when transferring money …", "Stronger isolation usually means …"]],
      ["t7", "怎麼測試你的程式", "How would you test this function?", "有沒有系統地想邊界，而不是隨便試幾個。", ["正常情況", "空的、一個、很大", "重複與錯誤輸入", "自動化放在哪裡"], ["I'd start with the happy path.", "The edge cases I'm worried about are …", "I'd add this to the CI pipeline."]],
      ["t8", "輸入網址之後", "What happens when you type a URL into a browser and press Enter?", "SRE 經典題：能不能一層一層講下去。", ["DNS 找位址", "TCP 與 TLS 建立連線", "HTTP 請求經過負載平衡到伺服器", "回應、快取與畫面"], ["First, the browser needs to resolve the domain name.", "Once the connection is established, …", "I can go deeper into any of these."]],
      ["t9", "TCP 與 UDP", "When would you choose UDP over TCP?", "可靠與速度的取捨。", ["TCP 保證什麼", "代價是什麼", "UDP 適合的情境", "遺失時誰負責"], ["TCP guarantees ordered delivery, but …", "For real-time video, a late packet is …", "The application has to handle …"]],
      ["t10", "Linux 機器變慢", "A Linux server is slow. How do you find out why?", "排查順序：先分類，再深入。", ["先問影響範圍和何時開始", "看 CPU、記憶體、磁碟、網路", "找出是哪個行程", "提出假設並驗證"], ["Before touching anything, I'd ask …", "I'd check load, memory, and disk I/O first.", "That would tell me whether …"]],
      ["t11", "磁碟滿了", "The disk is full, but you can't find any large files. What could be going on?", "Linux 細節：已刪除但仍被開啟的檔案、inode 用完。", ["df 與 du 為什麼不同", "被刪除但還開著的檔案", "inode 用完的情況", "怎麼安全處理與避免再發生"], ["A deleted file still takes up space as long as …", "Another possibility is running out of inodes.", "To prevent this, I'd set up …"]],
      ["t12", "SLI、SLO 與錯誤預算", "Explain SLIs, SLOs, and error budgets.", "SRE 的共同語言。", ["SLI 量什麼", "SLO 的目標", "錯誤預算＝可以失敗的額度", "用完了要怎麼做"], ["An SLI is a measurement, while an SLO is …", "If we aim for 99.9%, that leaves …", "Once the budget is spent, we …"]],
      ["t13", "半夜被叫醒", "You get paged: the error rate just jumped to 20%. Walk me through what you do.", "先止血，再找原因。", ["確認影響範圍", "先減輕：回復上一版、導流量", "同步告知", "穩定後才找根本原因與檢討"], ["My first priority is to stop the bleeding.", "Was anything deployed recently?", "Once it's stable, I'd write a blameless postmortem."]],
      ["t14", "容器與虛擬機", "How is a container different from a virtual machine?", "隔離在哪一層，以及取捨。", ["共用核心與否", "啟動速度與大小", "隔離強度", "Kubernetes 解決什麼"], ["Containers share the host's kernel, so …", "VMs give you stronger isolation, but …", "At scale, you need something to schedule them."]],
    ] },
    { id: "design", name: "系統設計", min: 8, items: [
      ["d1", "短網址服務", "Design a URL shortener.", "完整走一次設計流程的入門題。", ["問清需求：讀寫比例、保存多久", "估算：每秒多少、要多少空間", "API 與資料表", "產生短碼、快取、擴充"], ["Before I start, can I clarify the scope?", "Let me do some back-of-the-envelope math.", "Reads dominate here, so …"]],
      ["d2", "限流器", "Design a rate limiter.", "演算法選擇與多台機器時的一致性。", ["規則是誰、多久、幾次", "計數窗與權杖桶", "多台怎麼共用計數", "計數服務掛掉時放行還是擋下"], ["I'd go with a token bucket because …", "If the counter store is down, we should fail open, since …", "The trade-off is …"]],
      ["d3", "聊天系統", "Design a chat application.", "即時連線、訊息順序與離線訊息。", ["一對一或群組、規模", "長連線怎麼維持", "訊息順序與不重複", "離線與已讀"], ["Each client keeps a persistent connection to …", "To keep messages in order, …", "If the user is offline, we …"]],
      ["d4", "搜尋自動完成", "Design an autocomplete system.", "延遲要求很嚴的讀取系統。", ["延遲目標", "字首資料怎麼存", "熱門詞怎麼更新", "快取與分片"], ["This needs to feel instant, so I'm targeting …", "We can precompute the top results for each prefix.", "Slightly stale data is fine here."]],
      ["d5", "動態牆", "Design a news feed.", "寫入時分送或讀取時合併的取捨。", ["追蹤關係與規模", "先寫好或讀時再組", "超多粉絲的帳號怎麼辦", "分頁與快取"], ["There are two approaches here: …", "For celebrity accounts, I'd switch to …", "A hybrid gives us the best of both."]],
      ["d6", "NALSD：算出要幾台機器", "Design a system that counts ad clicks, and tell me how many machines you need.", "SRE 的非抽象設計：要算到實際的機器、磁碟、頻寬。", ["先做一台機器的版本", "算資料量、磁碟、網路", "哪個資源先爆", "分散後再算一次，考慮整個機房掛掉"], ["Let's see if this fits on a single machine first.", "At this rate, that's roughly … per day.", "The bottleneck is disk throughput, not storage."]],
      ["d7", "監控與告警", "Design monitoring and alerting for a web service.", "告警要能行動，不要吵醒人又沒事做。", ["使用者在意什麼", "延遲、流量、錯誤、飽和度", "什麼該叫醒人、什麼開單就好", "儀表板與處理手冊"], ["I'd alert on symptoms, not causes.", "Every page should be actionable.", "I'd link each alert to a runbook."]],
      ["d8", "安全上線", "How would you roll out a risky change to millions of users?", "分階段、可觀察、可回復。", ["先給一小群人", "看哪些指標決定繼續", "自動回復", "資料庫變更怎麼相容"], ["I'd start with a canary, around one percent.", "If the error rate goes up, we roll back automatically.", "The schema change has to be backward compatible."]],
    ] },
    { id: "mock", name: "完整模擬面試", min: 45, items: [
      ["m1", "模擬：寫程式面試", ["Introduce yourself in under a minute.", "Pick a medium problem you haven't solved in the last two weeks. Restate it, then talk through your approach before coding.", "Now code it while thinking out loud. (25 min)", "Walk me through your test cases and complexity.", "Do you have any questions for me?"], "一場標準的寫程式面試，全程只用英文。", ["開場 1 分鐘", "釐清與解法 8 分鐘", "寫程式 25 分鐘", "測試與複雜度 6 分鐘", "反問 5 分鐘"], ["Let me think out loud for a moment.", "Could I have a hint about …?"]],
      ["m2", "模擬：行為面試", ["Tell me about yourself.", "Tell me about a time you disagreed with a teammate.", "Tell me about a time you failed.", "Describe a decision you made with incomplete information.", "How do you make sure everyone on a team is heard?", "What questions do you have for me?"], "連續回答，考故事夠不夠多、會不會重複。", ["每題 2 到 3 分鐘", "每題都用不同的故事", "結果盡量有數字"], ["Let me give you a specific example.", "To sum up, …"]],
      ["m3", "模擬：SRE 故障排查", ["Users in one region report that pages load slowly. Where do you start?", "The load balancer looks healthy, but one backend has high latency. What next?", "That machine has low CPU usage but a high load average. What does that suggest?", "How do you restore service right now?", "How do you make sure this doesn't happen again?"], "面試官一步步給線索，看你怎麼縮小範圍。", ["先問範圍與時間", "每一步說出假設和要看的指標", "先止血，再找原因"], ["My hypothesis is …", "If that's the case, I'd expect to see …"]],
      ["m4", "模擬：系統設計", ["Design a photo sharing service. What would you like to clarify first?", "How much storage and bandwidth do you need per day?", "Draw the high-level design and walk me through an upload.", "A photo goes viral. What breaks first?", "One data center goes down. What happens to your users?"], "45 分鐘的設計題，要自己主導節奏。", ["需求 5 分鐘", "估算 5 分鐘", "整體設計 15 分鐘", "深入兩個點 15 分鐘", "總結 5 分鐘"], ["Let me start with the requirements.", "Shall I go deeper on this part?"]],
      ["m5", "模擬：SWE 整場", ["Tell me about a project you're proud of.", "What was the hardest bug in that project?", "Solve a medium graph or tree problem out loud. (25 min)", "How would your solution change if the input didn't fit in memory?", "What questions do you have about the team?"], "行為題接寫程式，練習切換。", ["專案 5 分鐘", "寫程式 25 分鐘", "延伸題 8 分鐘", "反問 5 分鐘"], ["One thing I'd do differently is …", "If memory were the constraint, I'd …"]],
      ["m6", "模擬：SRE 整場", ["Why SRE rather than software engineering?", "What happens when you type a URL and press Enter? Go as deep as you can.", "Write a function that finds the ten most frequent IP addresses in a huge log file.", "Design a service with a 99.9% availability target. How many replicas, and where?", "Tell me about a time you automated something."], "SRE 會考的面向一次走完。", ["動機 3 分鐘", "網路 8 分鐘", "寫程式 15 分鐘", "設計 12 分鐘", "行為 5 分鐘"], ["What I like about SRE is …", "Three nines gives us about 43 minutes of downtime a month."]],
    ] },
  ];
  const RUBRIC = [
    { name: "結構", hint: "聽的人知道你講到哪" },
    { name: "內容", hint: "具體、有例子或數字" },
    { name: "英文", hint: "句子完整、對方聽得懂" },
    { name: "流暢", hint: "少停頓、沒有卡住太久" },
  ];
  const list = [];
  STAGES.forEach(function (st) {
    st.items.forEach(function (x) {
      list.push({ id: "iv-" + x[0], stage: st.id, stageName: st.name, min: st.min, mock: st.id === "mock",
        title: x[1], prompts: [].concat(x[2]), tests: x[3], steps: x[4], phrases: x[5] });
    });
  });
  root.GROW_INTERVIEW = { stages: STAGES.map(function (s) { return { id: s.id, name: s.name }; }), rubric: RUBRIC, list: list };
})(typeof window !== "undefined" ? window : globalThis);
