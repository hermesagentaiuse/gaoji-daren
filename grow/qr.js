// 產生 QR 碼（位元組模式、L 級容錯、版本 1–15，最多 520 個字元），回傳 0/1 的方格
(function (root) {
  const EC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22], BLOCKS = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6];
  const EXP = [], LOG = [];
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
  const mul = function (a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; };
  function remainder(data, n) {
    let gen = [1];
    for (let i = 0; i < n; i++) {
      const next = gen.concat(0);
      gen.forEach(function (g, j) { next[j + 1] ^= mul(g, EXP[i]); });
      gen = next;
    }
    const r = data.concat(Array(n).fill(0));
    for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) gen.forEach(function (g, j) { r[i + j] ^= mul(g, f); }); }
    return r.slice(data.length);
  }
  function capacity(v) {
    const align = v > 1 ? Math.floor(v / 7) + 2 : 0;
    return Math.floor(((16 * v + 128) * v + 64 - (align ? (25 * align - 10) * align - 55 + (v > 6 ? 36 : 0) : 0)) / 8);
  }
  function codewords(bytes, v) {
    const blocks = BLOCKS[v - 1], ec = EC[v - 1], total = capacity(v), room = total - blocks * ec, bits = [];
    const push = function (x, n) { while (n--) bits.push(x >> n & 1); };
    push(4, 4);
    push(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach(function (b) { push(b, 8); });
    push(0, Math.min(4, room * 8 - bits.length));
    push(0, -bits.length & 7);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let pad = 236; data.length < room; pad ^= 236 ^ 17) data.push(pad);
    const short = Math.floor(room / blocks), longs = room % blocks, parts = [];
    for (let i = 0, at = 0; i < blocks; i++) { const n = short + (i >= blocks - longs ? 1 : 0); parts.push(data.slice(at, at += n)); }
    const check = parts.map(function (p) { return remainder(p, ec); }), out = [];
    for (let i = 0; i <= short; i++) parts.forEach(function (p) { if (i < p.length) out.push(p[i]); });
    for (let i = 0; i < ec; i++) check.forEach(function (c) { out.push(c[i]); });
    return out;
  }
  const MASKS = [
    function (x, y) { return (x + y) % 2; }, function (x, y) { return y % 2; }, function (x) { return x % 3; }, function (x, y) { return (x + y) % 3; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2; }, function (x, y) { return x * y % 2 + x * y % 3; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; },
  ];
  // 標準的難讀程度分數：同色太長、2×2 色塊、長得像定位點、黑白不平均
  function penalty(g) {
    const n = g.length, turned = g.map(function (_, i) { return g.map(function (row) { return row[i]; }); });
    let score = 0, dark = 0;
    g.concat(turned).forEach(function (row) {
      const line = "0000" + row.join("") + "0000";
      (row.join("").match(/0{5,}|1{5,}/g) || []).forEach(function (m) { score += m.length - 2; });
      for (let i = 0; i + 11 <= line.length; i++) { const part = line.slice(i, i + 11); if (part === "10111010000" || part === "00001011101") score += 40; }
    });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      dark += g[y][x];
      if (y && x && g[y][x] === g[y - 1][x] && g[y][x] === g[y][x - 1] && g[y][x] === g[y - 1][x - 1]) score += 3;
    }
    return score + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  }
  function make(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let v = 1;
    while (v <= 15 && capacity(v) - BLOCKS[v - 1] * EC[v - 1] < bytes.length + (v < 10 ? 2 : 3)) v++;
    if (v > 15) throw new Error("QR 碼放不下這麼長的內容");
    const size = v * 4 + 17, grid = Array.from({ length: size }, function () { return Array(size).fill(null); });
    const set = function (x, y, on) { if (x >= 0 && y >= 0 && x < size && y < size) grid[y][x] = on ? 1 : 0; };
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(c[0] + dx, c[1] + dy, d !== 2 && d !== 4); }
    });
    for (let i = 8; i < size - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
    if (v > 1) {
      const n = Math.floor(v / 7) + 2, step = Math.ceil((size - 13) / (n * 2 - 2)) * 2, at = [6];
      for (let i = n - 2; i >= 0; i--) at.push(size - 7 - i * step);
      at.forEach(function (y, i) {
        at.forEach(function (x, j) {
          if ((i === 0 && (j === 0 || j === n - 1)) || (j === 0 && i === n - 1)) return;
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        });
      });
    }
    const format = function (g, mask) { // L 級（01）＋ 遮罩編號
      let rem = 8 | mask;
      for (let i = 0; i < 10; i++) rem = rem << 1 ^ (rem >> 9) * 0x537;
      const f = ((8 | mask) << 10 | rem) ^ 0x5412, bit = function (i) { return f >> i & 1; };
      for (let i = 0; i < 6; i++) { g[i][8] = bit(i); g[8][5 - i] = bit(9 + i); }
      g[7][8] = bit(6); g[8][8] = bit(7); g[8][7] = bit(8);
      for (let i = 0; i < 8; i++) g[8][size - 1 - i] = bit(i);
      for (let i = 8; i < 15; i++) g[size - 15 + i][8] = bit(i);
      g[size - 8][8] = 1;
    };
    format(grid, 0);
    if (v > 6) {
      let r = v;
      for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25;
      const info = v << 12 | r;
      for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, info >> i & 1); set(b, a, info >> i & 1); }
    }
    const words = codewords(bytes, v), free = [];
    let k = 0;
    for (let right = size - 1; right > 0; right -= 2) {
      if (right === 6) right = 5;
      for (let i = 0; i < size; i++) {
        const y = (right + 1 & 2) === 0 ? size - 1 - i : i;
        for (let x = right; x > right - 2; x--) {
          if (grid[y][x] !== null) continue;
          const bit = k < words.length * 8 ? words[k >> 3] >> 7 - (k & 7) & 1 : 0;
          k++;
          grid[y][x] = bit;
          free.push([x, y]);
        }
      }
    }
    let best = null, least = Infinity;
    MASKS.forEach(function (mask, m) {
      const g = grid.map(function (row) { return row.slice(); });
      free.forEach(function (c) { if (mask(c[0], c[1]) === 0) g[c[1]][c[0]] ^= 1; });
      format(g, m);
      const p = penalty(g);
      if (p < least) { least = p; best = g; }
    });
    return best;
  }
  function svg(text) {
    const g = make(text), n = g.length + 8;
    let d = "";
    g.forEach(function (row, y) { row.forEach(function (on, x) { if (on) d += "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z"; }); });
    return '<svg viewBox="0 0 ' + n + " " + n + '" role="img" aria-label="QR 碼" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h' + n + "v" + n + 'H0z"/><path fill="#000" d="' + d + '"/></svg>';
  }
  root.GROW_QR = { make: make, svg: svg };
})(typeof window !== "undefined" ? window : globalThis);
