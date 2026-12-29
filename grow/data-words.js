// 單字複習用的句子：單字|短文原句的中文|另一句自己寫的例句|例句的中文
(function (root) {
  const TEXT = `
#en-backend1
fetch|沒有的話就是沒命中，我們會去取得資料，存起來下次用。|The app fetches the user's profile when the page opens.|頁面打開時，程式會去取得使用者的個人資料。
stale|快取很好用，但也帶來新問題：那份副本可能會過時。|The page showed a stale price because we forgot to clear the cache.|頁面顯示了過時的價格，因為我們忘了清快取。
expiry|我們通常會設一個到期時間，並決定使用者能接受多舊的資料。|I set the expiry to ten minutes because the data rarely changes.|我把到期時間設成十分鐘，因為資料很少變動。
accept|我們通常會設一個到期時間，並決定使用者能接受多舊的資料。|Our users can accept a short delay, but not a wrong balance.|我們的使用者可以接受短暫延遲，但不能接受餘額錯誤。
#en-sre1
availability|SRE 在意可用性、延遲和容量，也在意團隊做了多少無聊的手動工作。|We improved availability by running the service in two regions.|我們讓服務在兩個地區同時執行，提高了可用性。
latency|SRE 在意可用性、延遲和容量，也在意團隊做了多少無聊的手動工作。|Adding a cache cut the latency from 300 to 40 milliseconds.|加上快取後，延遲從 300 毫秒降到 40 毫秒。
capacity|SRE 在意可用性、延遲和容量，也在意團隊做了多少無聊的手動工作。|We added more capacity before the holiday sale.|我們在節慶特賣前增加了容量。
manual|SRE 在意可用性、延遲和容量，也在意團隊做了多少無聊的手動工作。|I replaced a manual checklist with a small script.|我用一支小程式取代了手動的檢查清單。
#en-think1
requirement|這些問題顯示你在意真正的需求，而且常常會讓更簡單的解法浮現。|Before I design anything, I'd like to confirm the requirements.|在開始設計之前，我想先確認需求。
reveal|這些問題顯示你在意真正的需求，而且常常會讓更簡單的解法浮現。|The logs revealed that one server was failing every hour.|日誌顯示有一台伺服器每小時都會出錯。
summarize|面試官回答後，用一句話總結你聽到的內容。|Let me summarize the problem to make sure I understood it.|我先總結一下題目，確認我的理解沒錯。
misunderstand|如果你誤解了什麼，現在發現的代價，比寫了二十分鐘程式才發現小得多。|I misunderstood the question at first, so I asked for an example.|我一開始誤解了題目，所以請對方舉個例子。
#en-people1
behavioral|行為面試問你的過去，因為過去會透露你未來的樣子。|I prepared five stories for the behavioral interview.|我為行為面試準備了五個故事。
situation|用一兩句話描述情境，說你的任務，解釋你做了什麼，最後講結果。|The situation was difficult because we had only two days left.|當時情況很棘手，因為我們只剩兩天。
result|用一兩句話描述情境，說你的任務，解釋你做了什麼，最後講結果。|As a result, the team stopped missing deadlines.|結果，團隊不再錯過期限。
hint at|行為面試問你的過去，因為過去會透露你未來的樣子。|The error message hinted at a problem with the network.|錯誤訊息暗示網路有問題。
#en-career1
recruiter|第一通電話通常是招募人員打來的，不是工程師。|The recruiter told me the process would take four weeks.|招募人員告訴我，整個流程大約四週。
background|招募人員想知道你的背景、什麼時候能上班，以及職位適不適合你。|My background is in computer science, and I focus on server systems.|我的背景是資訊工程，專注在伺服器系統。
fit|招募人員想知道你的背景、什麼時候能上班，以及職位適不適合你。|I think this role fits me because I enjoy solving reliability problems.|我覺得這個職位適合我，因為我喜歡解決可靠性的問題。
round|這也是你問流程的機會：總共幾關、每關考什麼、寫程式可以用哪種語言。|The final round includes one system design interview.|最後一關包含一場系統設計面試。
#en-backend2
handle|一台伺服器能處理的請求數量有限。|How does your design handle a sudden increase in users?|你的設計要怎麼處理使用者突然變多的情況？
take turns|最簡單的方法是輪流。|We take turns being on call, so nobody gets too tired.|我們輪流值班，所以沒有人會太累。
stateless|伺服器是無狀態的時候效果最好，意思是任何一台都能回答任何請求。|Because the service is stateless, we can add servers at any time.|因為這個服務是無狀態的，我們隨時可以增加伺服器。
traffic|負載平衡器也會檢查每台伺服器是否健康，並停止把流量送到壞掉的機器。|Most of our traffic comes in the evening.|我們大部分的流量出現在晚上。
#en-sre2
extremely|沒有服務是完美的，追求完美的代價極高。|This function is called extremely often, so I made it faster.|這個函式被呼叫得極為頻繁，所以我把它改快了。
target|所以我們選一個目標，例如 99.9%。|We missed our target last month because of one long outage.|因為一次很長的服務中斷，我們上個月沒有達到目標。
remain|只要額度還有剩，團隊就能快速發布、承擔風險。|Only one question remains: how do we store the images?|只剩下一個問題：圖片要怎麼儲存？
argument|這個額度把速度與安全之間情緒化的爭論，變成雙方都看得到的數字。|We ended the argument by measuring both solutions.|我們實際測量兩種解法，結束了爭論。
#en-think2
brute-force|事實上，先描述暴力解是很好的第一步。|The brute-force solution checks every pair, which takes n squared time.|暴力解會檢查每一對，需要 n 平方的時間。
complexity|快速說出它，講出複雜度，並解釋為什麼太慢。|The time complexity is O of n, and the space is constant.|時間複雜度是 O(n)，空間是常數。
scan|你是不是一再掃過同樣的數字？|I scan the array once and keep the largest value I have seen.|我掃過陣列一遍，並記住看過的最大值。
reasoning|面試官這樣就能跟著你的推理，從簡單的想法走到更好的想法。|Let me explain my reasoning before I write the code.|寫程式之前，我先說明我的推理過程。
#en-people2
concern|說明你的顧慮，拿出證據，並問對方看到了什麼你沒看到的。|My main concern is that this change could break old clients.|我主要的顧慮是，這個改動可能會弄壞舊的用戶端。
evidence|說明你的顧慮，拿出證據，並問對方看到了什麼你沒看到的。|I collected evidence from the logs before I suggested a change.|我先從日誌收集證據，才提出修改建議。
respect|有時你會改變想法，而坦白說出來會贏得尊重。|I respect her opinion, even though we often disagree.|雖然我們常常意見不同，我還是尊重她的看法。
fully|如果團隊選了別的做法，就全力支持。|I didn't fully understand the system until I drew a diagram.|直到我畫了圖，才完全理解這個系統。
#en-backend3
relational|關聯式資料庫把資料存在結構固定的表格裡。|I chose a relational database because the orders and users are connected.|我選關聯式資料庫，因為訂單和使用者互相關聯。
guarantee|許多 NoSQL 資料庫放棄一部分保證，好讓資料更容易分散到多台機器。|We cannot guarantee that messages arrive in order.|我們不能保證訊息會照順序到達。
flexible|如果要用很有彈性的方式結合多種資料，就選關聯式資料庫。|My schedule is flexible, so any day next week works for me.|我的時間很有彈性，下週哪一天都可以。
massive|如果你總是在極大的規模下用一個鍵查資料，鍵值儲存可能更適合。|The company collects a massive amount of data every day.|這家公司每天收集大量的資料。
#en-sre3
repetitive|瑣務是手動又重複的工作，讓服務持續運作，卻不會讓它變好。|I wrote a script to handle the most repetitive part of my job.|我寫了一支程式，處理工作中最重複的部分。
unnecessary|寫一個工具，讓重新啟動變得不必要，這才是工程。|I removed two unnecessary steps from the release process.|我從發布流程中拿掉兩個不必要的步驟。
automation|當團隊發現每週花十小時在同一件事上，自動化就很容易證明值得。|Automation saved our team about five hours a week.|自動化讓我們團隊每週省下大約五小時。
justify|當團隊發現每週花十小時在同一件事上，自動化就很容易證明值得。|Can you justify the cost of running three copies?|你能說明執行三份副本的花費為什麼值得嗎？
#en-think3
trade-off|這叫做取捨：放棄一樣東西來換取另一樣。|There is a trade-off between speed and memory here.|這裡要在速度和記憶體之間取捨。
instantly|與其每次搜尋清單，我們可以把值放進雜湊表，幾乎瞬間就能查到。|With an index, the database finds the record almost instantly.|有了索引，資料庫幾乎瞬間就能找到那筆紀錄。
linear|說出「它比較快，但會用到線性的額外空間」，聽起來就像真的做過決定的工程師。|We only visit each node once, so the time is linear.|每個節點只走訪一次，所以時間是線性的。
give up|這叫做取捨：放棄一樣東西來換取另一樣。|I didn't give up when the first approach failed.|第一個方法失敗時，我沒有放棄。
#en-backend4
replication|複寫的意思是把同樣的資料放在好幾台機器上。|Replication protects us when a disk fails.|磁碟壞掉時，複寫能保護我們。
take over|一台機器壞掉時，另一台可以接手，讀取也能由所有副本分擔。|Could you take over this project while I'm away?|我不在的時候，你可以接手這個專案嗎？
follower|最常見的設計是由一個主節點接受寫入，再把變更送給各個副本。|If the leader fails, one follower becomes the new leader.|主節點壞掉時，會有一個副本成為新的主節點。
delay|困難的地方是延遲。|There is a short delay before the new data appears.|新資料出現之前會有短暫的延遲。
#en-sre4
reaction|服務掛掉時，最自然的反應是去找錯誤在哪裡。|My first reaction was to restart the server, but I checked the logs instead.|我的第一個反應是重新啟動伺服器，但我改成先看日誌。
damage|所以要先減少損害。|We turned off the feature to limit the damage.|我們關掉那個功能，來控制損害。
roll back|把上一次發布回復、把流量移到健康的地區，或關掉壞掉的功能。|If the error rate goes up, we roll back within five minutes.|如果錯誤率上升，我們會在五分鐘內回復到上一版。
region|把上一次發布回復、把流量移到健康的地區，或關掉壞掉的功能。|Users in one region reported that the site was slow.|某個地區的使用者反映網站很慢。
#en-people3
vague|在大公司，很多專案都從一句模糊的話開始，例如「把新人上手流程變好」。|The request was vague, so I asked three questions first.|這個需求很模糊，所以我先問了三個問題。
instruction|有些人會等更清楚的指示。|I followed the instructions, but the setup still failed.|我照著說明做，但還是沒有設定成功。
clarity|有些人則自己創造清晰的方向。|Writing a short plan gave the team more clarity.|寫一份簡短的計畫，讓團隊更清楚方向。
progress|你需要有進展，並且保持誠實。|I share my progress with the team every Friday.|我每週五都會和團隊分享進展。
#en-career2
description|職缺描述是願望清單，不是合約。|The job description mentions Kubernetes three times.|這份職缺描述提到 Kubernetes 三次。
contract|職缺描述是願望清單，不是合約。|Please read the contract carefully before you sign it.|簽名前請仔細閱讀合約。
preferred|把必要條件和標示為「加分」的部分分開，並找出出現不只一次的字。|Go experience is preferred but not required.|有 Go 經驗會加分，但不是必要條件。
apply|當你符合清單的一半到三分之二，而且對工作感到興奮，就去申請。|I applied for this role because I want to work on large systems.|我申請這個職位，因為我想做大型系統。
#en-backend5
split|當資料大到一台機器放不下，我們就把它切成好幾份，叫做分片。|I split the task into three smaller parts.|我把這個任務切成三個比較小的部分。
overload|如果依國家切分使用者，一個大國就可能讓某個分片超載。|A single popular post can overload the database.|一則熱門貼文就可能讓資料庫超載。
even|如果用使用者 ID 的雜湊來切，負載會很平均，但要依序讀一段範圍的使用者就比較難。|The work was not even, so one server was always busy.|工作分配不平均，所以有一台伺服器一直很忙。
risky|之後再搬移分片間的資料既慢又有風險，所以一開始就要仔細想好用什麼鍵。|Changing the database during the sale is too risky.|在特賣期間更換資料庫風險太高。
#en-sre5
incident|事故發生後，好的團隊會寫一份檢討報告。|I led the response to a serious incident last year.|去年我負責處理一次嚴重的事故。
affect|報告會說明發生了什麼、使用者受到什麼影響，以及接下來會改變什麼。|The bug affected about two percent of our users.|這個錯誤影響了我們大約百分之二的使用者。
punish|如果人們因為誠實的錯誤而受罰，他們就會隱瞞，團隊什麼也學不到。|Good teams don't punish people for reporting problems.|好的團隊不會懲罰回報問題的人。
blameless|「不責怪個人」這個詞很重要。|We hold a blameless review after every outage.|每次服務中斷後，我們都會開一場不責怪個人的檢討會。
#en-think4
grade|沉默很難評分。|The interviewer grades how you think, not only your final code.|面試官評的是你怎麼思考，不只是最後的程式碼。
consider|只要說出你正在考慮什麼、為什麼。|I considered using a heap, but sorting is simpler here.|我考慮過用堆積，但這裡排序比較簡單。
original|例如你可以說，排序會有幫助，但會失去原本的順序。|We should return the original positions, not the sorted ones.|我們應該回傳原本的位置，不是排序後的位置。
as long as|大多數面試官都樂意給你三十秒，只要你回來分享你發現了什麼。|This works as long as the array is sorted.|只要陣列排序過，這個方法就行得通。
#en-backend6
process|有人上傳影片時，我們可以立刻回覆，之後再處理檔案。|It takes about two seconds to process one image.|處理一張圖片大約要兩秒。
worker|網頁伺服器把任務放進佇列，由另一個背景程式取出來做。|We added more workers because the queue was getting longer.|因為佇列越來越長，我們增加了背景工作程式。
deliver|不過任務可能被送達不只一次，所以背景程式應該設計成重做也不影響結果。|The system delivers each message within a second.|系統會在一秒內送達每一則訊息。
idempotent|不過任務可能被送達不只一次，所以背景程式應該設計成重做也不影響結果。|The payment API must be idempotent, so nobody is charged twice.|付款 API 必須重做也不影響結果，才不會有人被扣兩次款。
#en-sre6
saturation|如果只能看四件事，就看延遲、流量、錯誤和飽和度。|Saturation tells us how close the system is to its limit.|飽和度告訴我們系統離極限有多近。
average|平均值要小心使用。|The average response time looked fine, but some users waited ten seconds.|平均回應時間看起來沒問題，但有些使用者等了十秒。
percentile|所以工程師會談百分位數，例如 99% 的請求都低於的那個時間。|We look at the 99th percentile instead of the average.|我們看的是第 99 百分位數，而不是平均值。
hide|如果大多數請求花十毫秒，少數卻花五秒，平均值就會藏住那些倒楣的使用者。|A good interface hides the details that callers don't need.|好的介面會隱藏呼叫的一方不需要的細節。
#en-people4
uncomfortable|談失敗讓人不自在，所以應徵者常常挑一個假的，例如「我工作太認真」。|I felt uncomfortable at first, but I gave her honest feedback.|我一開始覺得不自在，但還是給了她誠實的回饋。
blame|清楚說出你做錯了什麼，不要怪時程或隊友。|I don't want to blame anyone; I want to fix the process.|我不想怪罪任何人，我想改善流程。
fake|談失敗讓人不自在，所以應徵者常常挑一個假的，例如「我工作太認真」。|We used fake data to test the payment page.|我們用假資料測試付款頁面。
exactly|好的回答會讓聽的人覺得，這個人會及早說實話，而這正是團隊想要的人。|That's exactly the problem we had last year.|那正是我們去年遇到的問題。
#en-think5
hint|面試官給提示，是因為希望你成功。|Could you give me a small hint about the next step?|可以給我一點下一步的提示嗎？
ignore|忽略提示比需要提示更糟。|We can ignore spaces because they don't change the answer.|我們可以忽略空格，因為它們不會改變答案。
suggest|那表示和你共事可能會很困難。|The numbers suggest that the cache is not working.|這些數字顯示快取沒有發揮作用。
briefly|簡短地謝謝面試官再繼續，表示你能運用回饋，這正是隊友每天在做的事。|Let me briefly explain how the old system worked.|我簡短說明一下舊系統的運作方式。
#en-backend7
predictable|名稱可以預測、錯誤訊息清楚，類似的動作用起來也類似。|Our release schedule is predictable, so other teams can plan.|我們的發布時程很好預測，所以其他團隊能安排計畫。
caller|設計之前，先寫下呼叫的一方想做什麼，而不是你的資料庫長怎樣。|The function returns null, and the caller decides what to do.|函式回傳 null，由呼叫的一方決定怎麼做。
optional|加一個選填欄位通常很安全，但移除或改名就會弄壞別人的程式。|The second argument is optional and defaults to ten.|第二個參數是選填的，預設是十。
depend on|一旦別人開始依賴你的 API，要改它的代價就很高。|The answer depends on how large the input is.|答案取決於輸入有多大。
#en-sre7
false alarm|誤報一週之後，大家就不再看警報，真正的問題就被錯過了。|It was a false alarm, so I changed the alert rule.|那是誤報，所以我調整了警報規則。
symptom|好的警報描述使用者感受到的症狀，例如付款失敗，而不是可能的原因，例如 CPU 很高。|Slow pages are a symptom, not the cause.|頁面變慢是症狀，不是原因。
urgent|警報應該是緊急的，而且要有人能做的事。|This bug is not urgent, but we should fix it this week.|這個錯誤不緊急，但我們應該在這週修好。
ticket|其他的都可以變成明天再處理的工單。|I opened a ticket and added the steps to repeat the bug.|我開了一張工單，並寫上重現錯誤的步驟。
#en-career3
lack|說「沒有」可能看起來像是缺乏興趣。|The project failed because of a lack of clear goals.|這個專案失敗，是因為缺乏明確的目標。
interest|說「沒有」可能看起來像是缺乏興趣。|My interest in reliability started with a school project.|我對可靠性的興趣，是從一個學校專題開始的。
surprise|你加入之後，有什麼讓你驚訝的事？|The test results surprised everyone on the team.|測試結果讓團隊的每個人都很驚訝。
salary|薪水和休假留著問招募人員，他們才真的能回答。|May I ask what the salary range is for this role?|請問這個職位的薪資範圍是多少？
#en-people5
habit|更好的習慣是早點問、好好問。|I have a habit of writing tests before I fix a bug.|我習慣在修錯誤之前先寫測試。
confused|說出你想做什麼、已經試過什麼，以及哪裡讓你困惑。|I was confused by the error, so I asked a senior engineer.|那個錯誤讓我很困惑，所以我請教了一位資深工程師。
weakness|問問題不是軟弱的表現。|My weakness used to be public speaking, so I joined a club to practice.|我的弱點以前是公開演講，所以我加入社團練習。
sign|問問題不是軟弱的表現。|High memory use is often a sign of a leak.|記憶體用量高，常常是洩漏的跡象。
#en-think6
edge case|接著試邊界情況：空的輸入、只有一個元素、重複的值，以及很大的值。|Let me check one edge case: what if the list is empty?|我檢查一個邊界情況：如果清單是空的呢？
walk through|選一個小例子，一行一行走過程式，並更新每個變數。|Can I walk through my solution with this example?|我可以用這個例子，一步步走過我的解法嗎？
duplicate|接著試邊界情況：空的輸入、只有一個元素、重複的值，以及很大的值。|I use a set to remove duplicates.|我用集合來去掉重複的值。
production|這讓面試官知道，有問題的程式碼比較不會進到正式環境。|We found the bug before it reached production.|我們在錯誤進到正式環境之前就發現了。
#en-backend8
suppose|假設有兩個人在同一刻訂了最後一個座位。|Suppose the server crashes in the middle of a payment.|假設伺服器在付款途中當掉。
inconsistent|如果兩邊都成功，系統就不一致，會有人很不高興。|The two reports were inconsistent, so I checked the raw data.|兩份報表不一致，所以我檢查了原始資料。
harmless|對影片觀看次數來說，有幾秒鐘稍微不準是無害的。|The warning looks scary, but it is harmless.|這個警告看起來嚇人，但其實無害。
willing|問題在於資料錯了對使用者有什麼影響，以及我們願意花多少代價來避免。|I'm willing to learn a new language for this role.|為了這個職位，我願意學一種新的程式語言。
#en-sre8
idle|所以一台機器可能負載很高，CPU 卻幾乎閒置。|The workers were idle because the queue was empty.|因為佇列是空的，背景工作程式都閒著。
storage|這種情況通常表示儲存裝置太慢。|Old photos are moved to cheaper storage after a year.|舊照片一年後會移到比較便宜的儲存空間。
core|也要拿負載和核心數量比較。|This machine has eight cores, but we only use one.|這台機器有八個核心，但我們只用了一個。
clue|一個數字是線索，不是結論。|The time of the crash gave us an important clue.|當掉的時間點給了我們重要的線索。
#en-backend9
calculation|大型設計從小小的計算開始。|Let me do a quick calculation of the storage we need.|我很快計算一下需要多少儲存空間。
peak|流量從來不是平的，所以我們可能會照尖峰五倍的量來規劃。|At peak, the system handles ten thousand requests per second.|尖峰時，系統每秒處理一萬個請求。
rough|這些數字很粗略，但沒關係。|This is only a rough estimate, but it helps us choose a design.|這只是粗略的估計，但能幫我們選擇設計。
flat|流量從來不是平的，所以我們可能會照尖峰五倍的量來規劃。|Memory use stayed flat after we fixed the leak.|修好洩漏後，記憶體用量就保持平穩。
#en-sre9
translate|DNS 會把一個轉換成另一個。|The compiler translates our code into machine instructions.|編譯器會把我們的程式碼轉換成機器指令。
resolver|你打開網站時，電腦會問解析伺服器，它可能再問好幾台伺服器才找到答案。|The resolver returned an old address, so the site didn't load.|解析伺服器回傳了舊的位址，所以網站載不出來。
period|為了省時間，答案會快取一段時間，叫做 TTL。|Errors increased during a short period last night.|昨晚有一小段時間錯誤變多。
in advance|搬移服務之前，工程師常會事先調低 TTL，讓用戶端很快注意到新位址。|Please tell me in advance if the interview time changes.|如果面試時間有變，請事先告訴我。
#en-think7
quadratic|如果時間變成四倍，那就是平方級的。|Two nested loops make this solution quadratic.|兩層巢狀迴圈讓這個解法變成平方級。
constant|常數會被忽略，因為我們在意的是成長，不是精確的秒數。|A hash table lookup takes constant time on average.|雜湊表查詢平均只需要常數時間。
growth|常數會被忽略，因為我們在意的是成長，不是精確的秒數。|User growth was faster than we expected.|使用者成長得比我們預期的快。
define|一定要先定義你的變數。|Let me define n as the number of words in the list.|我把 n 定義為清單裡的單字數量。
#en-people6
alternative|好的拒絕會包含理由和替代方案。|I suggested an alternative that took half the time.|我提出一個只要一半時間的替代方案。
priority|在面試中，談優先順序的故事能展現成熟，尤其是說明你怎麼決定什麼最重要。|My top priority was to get the site running again.|我最優先的事，是讓網站恢復運作。
trust|這樣能維持信任，因為大家知道你說「好」就是真的。|Sharing bad news early helps you build trust.|及早說出壞消息，能幫你建立信任。
maturity|在面試中，談優先順序的故事能展現成熟，尤其是說明你怎麼決定什麼最重要。|Admitting a mistake shows maturity.|承認錯誤是成熟的表現。
#en-career4
accent|國際面試會遇到很多口音，有時連線品質也不好。|It took me a few minutes to get used to his accent.|我花了幾分鐘才習慣他的口音。
pretend|假裝聽懂是最危險的選擇，因為你可能會解錯題目。|I don't want to pretend I know this; could you explain it?|我不想假裝我懂，可以請你解釋嗎？
repeat|請對方重複一句話是很正常的。|Sorry, could you repeat the last part?|不好意思，可以重複最後一段嗎？
judge|面試官評斷的是你怎麼溝通，不是口音完不完美。|Don't judge a design before you know the requirements.|在了解需求之前，不要評斷一個設計。
#en-backend10
row|沒有索引的話，資料庫要讀過每一列才能找到你要的那筆。|The table has more than ten million rows.|這張表有超過一千萬列。
benefit|對大型表格來說，好處非常大。|The main benefit of this approach is that it is easy to test.|這個做法的主要好處是容易測試。
insert|代價是每次新增資料都要一起更新索引，而且索引也需要自己的空間。|We insert about a thousand records every minute.|我們每分鐘大約新增一千筆紀錄。
query|加索引之前，先看看實際上有哪些慢查詢。|This query was slow because it read the whole table.|這個查詢很慢，因為它讀了整張表。
#en-sre10
exchange|兩台電腦透過 TCP 交換資料之前，會先互相打招呼。|The two services exchange messages through a queue.|這兩個服務透過佇列交換訊息。
round trip|在有用的資料開始傳送之前，這要花完整的一趟來回。|We combined three calls into one to save two round trips.|我們把三次呼叫合成一次，省下兩趟來回。
continent|在洲與洲之間的慢速連線上，這個延遲很明顯。|Our users are on three different continents.|我們的使用者分布在三個不同的洲。
noticeable|在洲與洲之間的慢速連線上，這個延遲很明顯。|The change made a noticeable difference in loading time.|這個改動讓載入時間有明顯的差別。
#en-think8
opposite|想像兩個人從街道相反的兩端走向彼此。|One pointer moves right, and the other moves in the opposite direction.|一個指標往右移，另一個往相反的方向移。
technique|雙指標技巧也是同樣的道理。|I used the same technique to solve a similar problem.|我用同樣的技巧解了一個類似的問題。
possibility|每一步至少排除一種可能，所以整個搜尋是線性的。|Another possibility is that the network is slow.|另一種可能是網路很慢。
memorize|如果你能清楚說出來，面試官就知道你不是單純背下一個套路。|Don't memorize the answer; understand why it works.|不要背答案，要理解它為什麼行得通。
#en-people7
international|在國際公司裡，你工作時隊友可能正在睡覺。|I'd love to work with an international team.|我很想和國際團隊一起工作。
include|附上連結、錯誤訊息、你試過什麼，以及你需要什麼。|Does the price include tax?|這個價格包含稅嗎？
attend|會議中的決定應該寫下來，這樣不能出席的人才不會被漏掉。|I attended a workshop about distributed systems last summer.|去年夏天我參加了一場分散式系統的工作坊。
left out|會議中的決定應該寫下來，這樣不能出席的人才不會被漏掉。|I invited the new member so that she would not feel left out.|我邀請了新成員，讓她不會覺得被冷落。
#en-backend11
timeout|沒有設逾時的話，程式會一直等下去，慢慢把連線用完。|I set a timeout of three seconds for every external call.|我為每個外部呼叫設了三秒的逾時。
recover|但如果幾千個用戶端在同一秒重試，可能會打垮一個正在恢復的服務。|The service recovered by itself after two minutes.|服務在兩分鐘後自己恢復了。
randomness|所以每次失敗後我們會多等一下，並加入一些隨機性。|A little randomness stops all the clients from retrying together.|一點隨機性，就能避免所有用戶端同時重試。
attempt|我們也會限制嘗試的次數，因為有些問題再努力也修不好。|It worked on the third attempt.|第三次嘗試就成功了。
#en-sre11
polite|有禮貌的那個是 SIGTERM，它請程式做完手上的工作再離開。|She was polite but very clear about the problem.|她很有禮貌，但把問題講得很清楚。
immediately|粗魯的那個是 SIGKILL，它會立刻停掉程式，不給任何清理的機會。|I told my manager immediately when I found the mistake.|我一發現錯誤，就立刻告訴主管。
graceful|這叫做優雅關機。|A graceful shutdown lets the server finish its current requests.|優雅關機讓伺服器做完手上的請求。
notice|能正確處理 SIGTERM 的服務，會停止接受新請求、做完手上的，然後在使用者沒注意到時離開。|Did you notice that the numbers are already sorted?|你有注意到這些數字已經排序好了嗎？
#en-think9
get stuck|每個人都會有卡住的時候，面試官也預期會這樣。|When I get stuck, I try a smaller example first.|我卡住的時候，會先試一個比較小的例子。
by hand|接著用手算一個更小的例子，觀察你的腦袋怎麼做。|Let me solve a small case by hand to find the pattern.|我先用手算一個小例子，找出規律。
organized|有條理地卡住，看起來比急著亂猜、希望剛好猜中好得多。|She keeps her notes organized, so anyone can use them.|她的筆記很有條理，誰都能用。
guess|有條理地卡住，看起來比急著亂猜、希望剛好猜中好得多。|My guess is that the problem is in the database.|我猜問題出在資料庫。
#en-backend12
separately|微服務把系統拆成許多小程式，團隊可以分別發布。|We tested each part separately and then together.|我們先分別測試每個部分，再一起測。
unreliable|這能讓大型組織走得更快，但每次函式呼叫都可能變成網路呼叫，而網路又慢又不可靠。|The old test was unreliable, so people ignored it.|舊的測試不可靠，所以大家都忽略它。
plumbing|小團隊有二十個服務時，花在底層雜務的時間往往比花在使用者身上還多。|This library handles the plumbing, so we can focus on features.|這個函式庫處理了底層雜務，讓我們能專心做功能。
modern|真的感到痛了再拆，不要因為看起來很現代就拆。|We moved from an old framework to a modern one.|我們從舊的框架換到現代的框架。
#en-sre12
compare|我們只送大約百分之一的流量過去，再拿它的錯誤和速度跟舊版比較。|Let me compare the two approaches before I choose one.|選擇之前，我先比較一下這兩種做法。
patience|困難的是要有耐心。|Teaching new members takes patience.|教新成員需要耐心。
leak|有些問題，例如記憶體洩漏，要好幾個小時才會出現。|A memory leak made the server slower every day.|記憶體洩漏讓伺服器一天比一天慢。
appear|有些問題，例如記憶體洩漏，要好幾個小時才會出現。|How many times does each number appear in the array?|每個數字在陣列裡出現幾次？
#en-people8
specific|有用的回饋是具體、及時又善意的。|Could you give me a more specific example?|可以給我一個更具體的例子嗎？
timely|有用的回饋是具體、及時又善意的。|Thanks to her timely warning, we avoided an outage.|多虧她及時警告，我們避開了一次服務中斷。
permission|開始之前先徵求同意，結束後要傾聽，因為你可能不知道整件事。|This user doesn't have permission to delete files.|這個使用者沒有刪除檔案的權限。
afterward|開始之前先徵求同意，結束後要傾聽，因為你可能不知道整件事。|We fixed the bug and wrote a short report afterward.|我們修好錯誤，之後寫了一份簡短的報告。
#en-career5
rejection|一次拒絕描述的是某一天，不是你的能力。|After my first rejection, I asked for feedback and practiced more.|第一次被拒絕後，我請對方給回饋，也練習得更多。
ability|一次拒絕描述的是某一天，不是你的能力。|This job needs the ability to explain ideas clearly.|這份工作需要把想法講清楚的能力。
disappointed|給自己一個晚上失望，然後趁記憶猶新寫下筆記。|I was disappointed, but I learned a lot from the experience.|我很失望，但從這次經驗學到很多。
fresh|給自己一個晚上失望，然後趁記憶猶新寫下筆記。|Write down the questions while they are still fresh in your mind.|趁你還記得很清楚，把題目寫下來。
#en-backend13
certificate|首先，伺服器會出示憑證，證明它真的擁有這個網域。|The site went down because the certificate had expired.|網站掛掉，是因為憑證過期了。
encrypt|在那之後，所有內容都會用共用的金鑰加密。|We encrypt passwords before we store them.|我們在儲存密碼之前會先加密。
domain|首先，伺服器會出示憑證，證明它真的擁有這個網域。|We bought a new domain for the product.|我們為產品買了新的網域。
warn|如果憑證有問題，瀏覽器會警告你，你應該認真看待。|The system warns us when the disk is almost full.|磁碟快滿的時候，系統會警告我們。
#en-sre13
estimate|從今天的尖峰流量開始，估計成長幅度，並透過測試找出一台機器能負擔多少。|I estimate that this task will take three days.|我估計這項工作需要三天。
spare|接著加上備用的容量。|We always keep one spare server ready.|我們隨時準備好一台備用伺服器。
maintenance|很多團隊的規劃，是維護時少一台、又意外壞一台，也撐得住。|The site will be down for maintenance on Sunday night.|網站週日晚上會停機維護。
outage|多準備機器要花錢，但在一年中最忙的那天發生服務中斷也要花錢。|The outage lasted twenty minutes and affected all users.|那次服務中斷持續二十分鐘，影響了所有使用者。
#en-think10
variable|叫做 left 或 seen 的變數會告訴讀者裡面放什麼，叫做 x 的變數什麼也沒說。|I use a variable called total to keep the running sum.|我用一個叫 total 的變數記住目前的總和。
under pressure|面試時，清楚的名稱也會幫到你自己，因為在壓力下你不會忘記每個名稱的意思。|I stay calm under pressure by focusing on one step at a time.|我一次只專心做一步，在壓力下保持冷靜。
routine|如果某個部分很例行，你可以寫一個輔助函式，並答應之後再補上。|Checking the backups is part of my routine work.|檢查備份是我例行工作的一部分。
visible|這能讓主要的邏輯看得見，面試官也能先評斷想法，再看細節。|The error is only visible when the screen is small.|這個錯誤只有在螢幕很小時才看得見。
#en-backend14
author|身為作者，讓改動保持小，並說明為什麼需要這些改動。|I asked the author of the code why he chose this design.|我問了這段程式碼的作者，為什麼選這個設計。
reviewer|身為審查者，先看設計，再看正確性，小的風格問題就交給工具。|The reviewer found a bug that I had missed.|審查者找到一個我漏掉的錯誤。
correctness|身為審查者，先看設計，再看正確性，小的風格問題就交給工具。|I care about correctness first and speed second.|我最在意正確性，其次才是速度。
discussion|如果討論變得很長，就當面談，並把結果寫下來。|After a short discussion, we agreed to delay the release.|簡短討論後，我們同意延後發布。
#en-sre14
crash|其中一台當掉，流量就移到另外三台。|The app crashes when the file is too large.|檔案太大時，程式會當掉。
cascading|這是連鎖故障。|One slow service caused a cascading failure across the site.|一個變慢的服務，造成整個網站的連鎖故障。
prevent|要預防這種情況，就要留足夠的空間、及早拒絕多餘的請求，並停止呼叫明顯壞掉的服務。|We added a test to prevent the same bug from coming back.|我們加了一個測試，防止同樣的錯誤再發生。
reject|要預防這種情況，就要留足夠的空間、及早拒絕多餘的請求，並停止呼叫明顯壞掉的服務。|The server rejects requests that are larger than one megabyte.|伺服器會拒絕超過 1 MB 的請求。
#en-people9
notice|好的隊友會注意到誰還沒說話。|I noticed that new members were afraid to ask questions.|我注意到新成員不敢問問題。
collect|他們可能會說想聽聽 Mei 的想法，或在討論開始前先收集書面意見。|We collect feedback from users every month.|我們每個月都會收集使用者的回饋。
title|做這些事不需要有頭銜。|Her title is senior engineer, but she also leads the team.|她的職稱是資深工程師，但她也帶領團隊。
pay attention|你只需要留意，並留一些空間給別人。|Pay attention to the order of the numbers.|請留意這些數字的順序。
#en-think11
recursion|遞迴就是藉由解決同一個問題的縮小版，來解決原本的問題。|I'd use recursion here because a tree contains smaller trees.|這裡我會用遞迴，因為樹裡面包含更小的樹。
base case|每個遞迴函式都需要終止條件，也就是停下來的地方。|The base case is an empty tree, which has a depth of zero.|終止條件是空的樹，深度是零。
assume|說出函式回傳什麼，假設它是對的，再說明你怎麼合併結果。|Can I assume that the input is always valid?|我可以假設輸入一定有效嗎？
combine|說出函式回傳什麼，假設它是對的，再說明你怎麼合併結果。|We combine the two sorted halves into one list.|我們把兩個排序好的一半合併成一個清單。
#en-backend15
debt|技術債是我們現在選擇快速做法時，所製造出來的額外工作。|We spend one day a week paying off technical debt.|我們每週花一天還技術債。
launch|為了趕上重要的上線日而借時間，可能是聰明的，只要我們知道代價，也打算還。|We found a serious bug two days before the launch.|我們在上線前兩天發現一個嚴重的錯誤。
shortcut|一個有用的習慣是記下這個捷徑、它的風險，以及什麼時候必須修好。|I took a shortcut to meet the deadline and fixed it later.|我為了趕上期限走了捷徑，之後才修好。
record|一個有用的習慣是記下這個捷徑、它的風險，以及什麼時候必須修好。|We record every request so that we can find problems later.|我們會記錄每個請求，方便之後找問題。
#en-sre15
package|容器把程式和它需要的一切打包在一起，所以在筆電和正式環境執行起來都一樣。|We package the app as a single file to make installation easy.|我們把程式打包成一個檔案，讓安裝更簡單。
kernel|和虛擬機不同，它不包含自己的作業系統核心。|All containers on this machine share the same kernel.|這台機器上的所有容器共用同一個核心。
isolation|這種隔離來自 Linux 的功能，它們限制程式能看到什麼、能用多少資源。|Isolation keeps one customer's data away from another's.|隔離讓一個客戶的資料不會碰到另一個客戶的。
limit|這種隔離來自 Linux 的功能，它們限制程式能看到什麼、能用多少資源。|We limit each user to one hundred requests per minute.|我們限制每位使用者每分鐘一百個請求。
#en-career6
offer|收到錄取通知很令人興奮，但你不必在電話上就答覆。|I received an offer, but I'd like a few days to think about it.|我收到了錄取通知，但我想花幾天考慮。
package|要看整體待遇：底薪、獎金、股票、地點，還有團隊本身。|The whole package matters more to me than the base salary.|對我來說，整體待遇比底薪更重要。
negotiate|如果想協商，要有禮貌並給出理由，例如另一個錄取通知或搬家的費用。|It is normal to negotiate your salary before you sign.|簽約之前協商薪水是很正常的。
decision|謝謝對方，請他們用書面提供細節，並詢問什麼時候需要你的決定。|It was a hard decision, but I would make it again.|那是個困難的決定，但再來一次我還是會這樣選。
#en-people10
impact|影響力不在於你多努力，而在於改變了什麼。|The change was small, but it had a big impact on our users.|這個改動很小，卻對使用者有很大的影響。
purchase|我把搜尋時間從三秒縮短到半秒，完成購買的人變成兩倍。|Users can cancel a purchase within seven days.|使用者可以在七天內取消購買。
prove|開始專案之前，先寫下目前的數字，否則你永遠無法證明改變。|Can you prove that this always gives the smallest answer?|你能證明這樣一定會得到最小的答案嗎？
current|開始專案之前，先寫下目前的數字，否則你永遠無法證明改變。|In my current project, I'm building a search service.|在我目前的專案裡，我正在做一個搜尋服務。
#en-think12
option|好的工程師會比較各種選項，再根據情況做選擇。|We have two options, and I prefer the simpler one.|我們有兩個選項，我偏好比較簡單的那個。
based on|好的工程師會比較各種選項，再根據情況做選擇。|Based on these numbers, one server is enough.|根據這些數字，一台伺服器就夠了。
recommendation|最後要給出明確的建議。|My recommendation is to start with a single database.|我的建議是先從單一資料庫開始。
situation|好的工程師會比較各種選項，再根據情況做選擇。|In this situation, I would talk to the team first.|在這種情況下，我會先和團隊談。
#en-backend16
observe|你觀察問題、提出假設，再設計一個可能證明你錯了的測試。|We observed that errors increased every day at noon.|我們觀察到錯誤每天中午都會增加。
hypothesis|你觀察問題、提出假設，再設計一個可能證明你錯了的測試。|My hypothesis was that the cache was too small.|我的假設是快取太小。
disappear|新手常常改了很多行，錯誤消失就很高興，但它通常還會回來。|The problem disappeared after we updated the library.|更新函式庫之後，問題就消失了。
cause|當你終於找到原因，要問當初為什麼會發生，並加上測試，讓它不會悄悄回來。|We still don't know the cause of the crash.|我們還不知道當掉的原因。
#en-sre16
restore|真的試過還原備份的人比較少。|It took us four hours to restore the database.|我們花了四個小時還原資料庫。
incomplete|檔案可能不完整、密碼可能弄丟，或過程要花兩天，而公司只撐得過兩小時。|The report is incomplete because some data is missing.|這份報告不完整，因為缺了一些資料。
survive|檔案可能不完整、密碼可能弄丟，或過程要花兩天，而公司只撐得過兩小時。|The system can survive the loss of one data center.|這個系統失去一座資料中心也撐得住。
regularly|所以要定期練習。|I regularly review my notes before an interview.|面試前我會定期複習筆記。
`;
  const words = {};
  let lesson = "";
  TEXT.trim().split("\n").forEach(function (line) {
    if (line[0] === "#") { lesson = line.slice(1); return; }
    const p = line.split("|");
    words[lesson + ":" + p[0]] = { zh: p[1], more: p[2], moreZh: p[3] };
  });
  root.GROW_WORDS = words;
})(typeof window !== "undefined" ? window : globalThis);
