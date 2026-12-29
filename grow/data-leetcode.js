// LeetCode 題單：core = 必做 75 題，sprint = 衝 Google 加強 50 題。
// 欄位：[題號, 題名, 難度 E/M/H, 自己寫的提示, 網址代稱（只有跟題名推不出來時才填）]
(function (root) {
  const TOPICS = [
    { id: "array", name: "陣列與雜湊", core: [
      [1, "Two Sum", "E", "邊走邊把看過的數字記進雜湊表，問「我缺的那個出現過嗎」。"],
      [217, "Contains Duplicate", "E", "集合一旦裝過同樣的東西就能提早結束。"],
      [242, "Valid Anagram", "E", "比字母的數量，不用排序也行。"],
      [49, "Group Anagrams", "M", "替每個字做一個「同類都一樣」的鑰匙，再分堆。"],
      [347, "Top K Frequent Elements", "M", "先數次數，再想：次數最多不會超過 n，可以拿來當桶子編號。"],
      [238, "Product of Array Except Self", "M", "每個位置的答案＝左邊全部相乘 × 右邊全部相乘。"],
      [128, "Longest Consecutive Sequence", "M", "只從「前一個數不存在」的數字開始往上數，就不會重複數。"],
    ], sprint: [
      [560, "Subarray Sum Equals K", "M", "前綴和相減就是一段的和，把看過的前綴和次數記下來。"],
      [36, "Valid Sudoku", "M", "列、欄、九宮格各一組集合；想好九宮格編號怎麼算。"],
      [48, "Rotate Image", "M", "先沿對角線翻，再左右翻，就不用額外矩陣。"],
      [54, "Spiral Matrix", "M", "維護上下左右四條邊界，走完一邊就往內縮。"],
      [41, "First Missing Positive", "H", "答案一定在 1 到 n+1 之間，陣列本身就能當記事本。"],
      [380, "Insert Delete GetRandom O(1)", "M", "陣列負責隨機，雜湊表負責找位置；刪除時跟最後一個交換。", "insert-delete-getrandom-o1"],
    ] },
    { id: "pointer", name: "雙指標", core: [
      [125, "Valid Palindrome", "E", "兩端往中間走，遇到不算的字元就跳過。"],
      [283, "Move Zeroes", "E", "一個指標找非零，一個指標記「下一個要放哪」。"],
      [15, "3Sum", "M", "排序後固定一個，剩下兩個用左右夾；重點在跳過重複。"],
      [11, "Container With Most Water", "M", "每次移動比較矮的那邊，想清楚為什麼另一邊不用試。"],
      [42, "Trapping Rain Water", "H", "一格能裝多少，只看左右最高牆裡比較矮的那面。"],
    ], sprint: [
      [167, "Two Sum II - Input Array Is Sorted", "M", "已經排序，和太大就縮右邊、太小就縮左邊。"],
    ] },
    { id: "window", name: "滑動視窗", core: [
      [121, "Best Time to Buy and Sell Stock", "E", "記住目前看過的最低價，每天問一次「今天賣賺多少」。"],
      [3, "Longest Substring Without Repeating Characters", "M", "右邊一直擴，出現重複就把左邊推到重複字的後面。"],
      [424, "Longest Repeating Character Replacement", "M", "視窗長度減掉最多的那個字，就是要改幾個。"],
      [76, "Minimum Window Substring", "H", "先擴到合格，再縮到剛好不合格，一路記最短。"],
    ], sprint: [
      [567, "Permutation in String", "M", "固定長度的視窗，比較字母數量是否相同。"],
      [1004, "Max Consecutive Ones III", "M", "把問題換成「最多容許 k 個 0 的最長區間」。"],
      [239, "Sliding Window Maximum", "H", "用雙端佇列只留「還有機會當最大」的人。"],
    ] },
    { id: "stack", name: "堆疊", core: [
      [20, "Valid Parentheses", "E", "遇到右括號時，最近的左括號必須是它的另一半。"],
      [155, "Min Stack", "M", "每一層都順便記下「到這層為止的最小值」。"],
      [739, "Daily Temperatures", "M", "堆疊裡放還在等更暖一天的人，來了就一次結清。"],
    ], sprint: [
      [150, "Evaluate Reverse Polish Notation", "M", "遇到運算子就拿出最近兩個數，注意先後順序。"],
      [394, "Decode String", "M", "遇到左括號就把目前的進度存起來，右括號再接回去。"],
      [227, "Basic Calculator II", "M", "乘除馬上算，加減先放著，最後一起加。"],
      [84, "Largest Rectangle in Histogram", "H", "每根柱子問：往左往右能撐多遠？遇到更矮的就結算。"],
    ] },
    { id: "bsearch", name: "二分搜尋", core: [
      [704, "Binary Search", "E", "先決定區間是閉的還是半開的，之後每一步都照同一種。"],
      [35, "Search Insert Position", "E", "找第一個大於等於目標的位置。"],
      [74, "Search a 2D Matrix", "M", "把二維攤平成一條已排序的線來想。"],
      [153, "Find Minimum in Rotated Sorted Array", "M", "拿中間跟最右比，就知道最小值在哪半邊。"],
      [33, "Search in Rotated Sorted Array", "M", "一定有一半是好好排序的，先判斷目標在不在那一半。"],
      [875, "Koko Eating Bananas", "M", "對「答案」做二分：速度夠不夠是有單調性的。"],
    ], sprint: [
      [34, "Find First and Last Position of Element in Sorted Array", "M", "做兩次二分，一次找左邊界、一次找右邊界。"],
      [981, "Time Based Key-Value Store", "M", "時間本來就遞增，查詢就是找最後一個不超過的時間。"],
      [410, "Split Array Largest Sum", "H", "猜一個上限，數數看需要切幾段。"],
      [4, "Median of Two Sorted Arrays", "H", "在短的那條上切一刀，另一條的切點就跟著定了。"],
    ] },
    { id: "list", name: "鏈結串列", core: [
      [206, "Reverse Linked List", "E", "改箭頭之前，先把下一個記住。"],
      [21, "Merge Two Sorted Lists", "E", "放一個假的開頭節點，程式會乾淨很多。"],
      [141, "Linked List Cycle", "E", "一個走一步、一個走兩步，有圈就會相遇。"],
      [876, "Middle of the Linked List", "E", "快的走到底，慢的剛好在中間。"],
      [234, "Palindrome Linked List", "E", "找中點、反轉後半、再兩邊對照。"],
      [19, "Remove Nth Node From End of List", "M", "讓一個指標先走 n 步，距離就固定了。"],
      [146, "LRU Cache", "M", "雜湊表找得快，雙向鏈結串列搬得快，兩個一起用。"],
    ], sprint: [
      [143, "Reorder List", "M", "找中點、反轉後半、交錯合併，三個小題組起來。"],
      [138, "Copy List with Random Pointer", "M", "先做出舊節點到新節點的對照表。"],
      [25, "Reverse Nodes in k-Group", "H", "先確認夠 k 個再反轉，並記住上一組的尾巴。"],
    ] },
    { id: "tree", name: "樹", core: [
      [104, "Maximum Depth of Binary Tree", "E", "自己的深度＝兩個小孩比較深的那個加一。"],
      [226, "Invert Binary Tree", "E", "每個節點只要交換左右，剩下交給遞迴。"],
      [100, "Same Tree", "E", "兩棵一起走，任何一步不同就不同。"],
      [543, "Diameter of Binary Tree", "E", "函式回傳高度，順便更新「經過這裡的最長路」。"],
      [110, "Balanced Binary Tree", "E", "回傳高度的同時，用特別值表示已經不平衡。"],
      [572, "Subtree of Another Tree", "E", "對每個節點問一次「從這裡開始一樣嗎」。"],
      [102, "Binary Tree Level Order Traversal", "M", "用佇列，每一輪先記下這層有幾個。"],
      [199, "Binary Tree Right Side View", "M", "每一層的最後一個就是答案。"],
      [235, "Lowest Common Ancestor of a Binary Search Tree", "M", "兩個目標分到不同邊的那個點就是。"],
      [98, "Validate Binary Search Tree", "M", "往下走時把允許的上下界一起帶著。"],
      [230, "Kth Smallest Element in a BST", "M", "中序走訪就是由小到大。"],
      [236, "Lowest Common Ancestor of a Binary Tree", "M", "左右兩邊各找到一個，自己就是答案。"],
      [105, "Construct Binary Tree from Preorder and Inorder Traversal", "M", "前序第一個是根，在中序找到它就能分左右。"],
    ], sprint: [
      [1448, "Count Good Nodes in Binary Tree", "M", "把路上的最大值一路帶下去。"],
      [124, "Binary Tree Maximum Path Sum", "H", "往上只能交出一邊，但答案可以用兩邊。"],
      [297, "Serialize and Deserialize Binary Tree", "H", "空節點也要寫出來，讀的時候才還原得回去。"],
    ] },
    { id: "heap", name: "堆積", core: [
      [703, "Kth Largest Element in a Stream", "E", "只留最大的 k 個，最小的那個就是答案。"],
      [1046, "Last Stone Weight", "E", "每次都要最大的兩個，正是堆積的工作。"],
      [215, "Kth Largest Element in an Array", "M", "大小為 k 的最小堆，或想想快速排序的切分。"],
      [973, "K Closest Points to Origin", "M", "比較距離平方就好，不用開根號。"],
      [23, "Merge k Sorted Lists", "H", "堆積裡只放每條的第一個。"],
      [295, "Find Median from Data Stream", "H", "一個堆放小的一半，一個放大的一半，保持平衡。"],
    ], sprint: [
      [621, "Task Scheduler", "M", "次數最多的工作決定骨架，再看空格填不填得滿。"],
      [767, "Reorganize String", "M", "每次放剩最多的，但不能跟上一個相同。"],
    ] },
    { id: "graph", name: "圖", core: [
      [733, "Flood Fill", "E", "走之前先確認顏色真的不同，不然會停不下來。"],
      [200, "Number of Islands", "M", "找到一塊陸地就整片走完，算一座。"],
      [695, "Max Area of Island", "M", "同樣是整片走完，這次順便數格子。"],
      [133, "Clone Graph", "M", "用對照表記住複製過的點，避免繞圈。"],
      [994, "Rotting Oranges", "M", "所有壞橘子同時出發，一圈就是一分鐘。"],
      [207, "Course Schedule", "M", "問的其實是「有沒有循環」。"],
      [210, "Course Schedule II", "M", "每次拿走沒有前置條件的課，順序就出來了。"],
      [127, "Word Ladder", "H", "最短步數用 BFS；想想怎麼快速找到差一個字母的字。"],
    ], sprint: [
      [417, "Pacific Atlantic Water Flow", "M", "反過來從海邊往上爬。"],
      [684, "Redundant Connection", "M", "用並查集，第一條接到同一群的邊就是多的。"],
      [721, "Accounts Merge", "M", "同一個信箱把帳號連在一起，再一群一群收。"],
      [399, "Evaluate Division", "M", "把除法看成有權重的邊，沿路相乘。"],
      [743, "Network Delay Time", "M", "標準的 Dijkstra，答案是最晚收到的那個。"],
      [787, "Cheapest Flights Within K Stops", "M", "一輪一輪鬆弛，輪數就是轉機限制。"],
      [1584, "Min Cost to Connect All Points", "M", "最小生成樹，點很密時用 Prim 比較順。"],
      [329, "Longest Increasing Path in a Matrix", "H", "嚴格遞增不會繞圈，可以放心記住每格答案。"],
      [778, "Swim in Rising Water", "H", "把路徑上的最高點當成本，用堆積每次走最低的。"],
    ] },
    { id: "backtrack", name: "回溯", core: [
      [78, "Subsets", "M", "每個數字只有兩種選擇：拿或不拿。"],
      [46, "Permutations", "M", "記住誰用過，走到底再退回來。"],
      [39, "Combination Sum", "M", "可以重複拿，但不要回頭拿前面的，就不會重複。"],
      [79, "Word Search", "M", "走過的格子先做記號，退回來時要擦掉。"],
    ], sprint: [
      [17, "Letter Combinations of a Phone Number", "M", "一個數字一層，每層選一個字母。"],
      [22, "Generate Parentheses", "M", "右括號永遠不能比左括號多。"],
      [131, "Palindrome Partitioning", "M", "每次切下一段回文，剩下的再切。"],
      [51, "N-Queens", "H", "欄和兩種斜線各用一個集合記錄。"],
    ] },
    { id: "trie", name: "字典樹", core: [
      [208, "Implement Trie (Prefix Tree)", "M", "每個節點是一張「下一個字母」的表，加一個結尾記號。"],
    ], sprint: [
      [211, "Design Add and Search Words Data Structure", "M", "遇到萬用字元就每條路都試。"],
      [212, "Word Search II", "H", "把所有單字放進字典樹，棋盤只要走一遍。"],
    ] },
    { id: "dp", name: "動態規劃", core: [
      [70, "Climbing Stairs", "E", "到這一階的方法＝前一階加前兩階。"],
      [53, "Maximum Subarray", "M", "前面的和如果是負的，就丟掉重新開始。"],
      [198, "House Robber", "M", "每間房子：偷它，或跳過它，取比較好的。"],
      [322, "Coin Change", "M", "湊到 x 元，最後一枚硬幣是哪一種？"],
      [300, "Longest Increasing Subsequence", "M", "先想以每個數結尾的答案，再想怎麼用二分加速。"],
      [139, "Word Break", "M", "前 i 個字能不能切，看有沒有一個切點兩邊都行。"],
      [1143, "Longest Common Subsequence", "M", "最後一個字相同就一起拿，不同就丟掉其中一個。"],
      [62, "Unique Paths", "M", "每格只能從上面或左邊來。"],
    ], sprint: [
      [5, "Longest Palindromic Substring", "M", "從每個中心往外擴，別忘了偶數長度。"],
      [91, "Decode Ways", "M", "最後一個字母用掉一位或兩位，小心 0。"],
      [152, "Maximum Product Subarray", "M", "負負得正，所以最大和最小都要記。"],
      [416, "Partition Equal Subset Sum", "M", "變成「能不能湊出總和的一半」。"],
      [494, "Target Sum", "M", "把數字分成加的一堆和減的一堆，就變回湊總和的問題。"],
      [72, "Edit Distance", "M", "三種操作對應表格裡三個鄰居。"],
      [10, "Regular Expression Matching", "H", "星號的兩種命運：用 0 次，或再多用一次。"],
      [312, "Burst Balloons", "H", "倒過來想：這段裡最後才打破的是哪一顆？"],
    ] },
    { id: "interval", name: "區間與位元", core: [
      [136, "Single Number", "E", "同一個數 XOR 兩次會消失。"],
      [56, "Merge Intervals", "M", "照開頭排序，跟上一段重疊就接起來。"],
      [57, "Insert Interval", "M", "分三段處理：在前面的、重疊的、在後面的。"],
    ], sprint: [
      [435, "Non-overlapping Intervals", "M", "照結尾排序，越早結束的越值得留。"],
    ] },
  ];

  const slugOf = function (title) {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  };
  const list = [];
  ["core", "sprint"].forEach(function (tier) {
    TOPICS.forEach(function (t) {
      t[tier].forEach(function (p) {
        list.push({ id: "lc" + p[0], num: p[0], title: p[1], diff: p[2], hint: p[3], topic: t.id, topicName: t.name, tier: tier,
          url: "https://leetcode.com/problems/" + (p[4] || slugOf(p[1])) + "/" });
      });
    });
  });
  root.GROW_LEETCODE = { topics: TOPICS.map(function (t) { return { id: t.id, name: t.name }; }), list: list };
})(typeof window !== "undefined" ? window : globalThis);
