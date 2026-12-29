// 執行 JavaScript 解答並對答案。網頁 worker 和本機驗證共用這一份。
(function (root) {
  "use strict";
  const LIMIT = 20000;

  function ListNode(val, next) { this.val = val === undefined ? 0 : val; this.next = next === undefined ? null : next; }
  function TreeNode(val, left, right) { this.val = val === undefined ? 0 : val; this.left = left === undefined ? null : left; this.right = right === undefined ? null : right; }
  function RandomNode(val, next, random) { this.val = val; this.next = next === undefined ? null : next; this.random = random === undefined ? null : random; }
  function GraphNode(val, neighbors) { this.val = val === undefined ? 0 : val; this.neighbors = neighbors === undefined ? [] : neighbors; }

  // 跟 LeetCode 內建的 @datastructures-js/priority-queue 用法相同
  class PriorityQueue {
    constructor(compare) { this._less = compare || function (a, b) { return a - b; }; this._a = []; }
    size() { return this._a.length; }
    isEmpty() { return this._a.length === 0; }
    front() { return this._a.length ? this._a[0] : null; }
    enqueue(x) {
      const a = this._a;
      let i = a.push(x) - 1;
      while (i > 0) {
        const up = (i - 1) >> 1;
        if (this._less(a[i], a[up]) >= 0) break;
        [a[i], a[up]] = [a[up], a[i]];
        i = up;
      }
      return this;
    }
    dequeue() {
      const a = this._a;
      if (!a.length) return null;
      const top = a[0], last = a.pop();
      if (a.length) {
        a[0] = last;
        let i = 0;
        for (;;) {
          let best = i;
          for (const k of [2 * i + 1, 2 * i + 2]) if (k < a.length && this._less(a[k], a[best]) < 0) best = k;
          if (best === i) break;
          [a[i], a[best]] = [a[best], a[i]];
          i = best;
        }
      }
      return top;
    }
    push(x) { return this.enqueue(x); }
    pop() { return this.dequeue(); }
  }
  class MinPriorityQueue extends PriorityQueue {
    constructor(key) { const f = typeof key === "function" ? key : function (x) { return x; }; super(function (a, b) { return f(a) - f(b); }); }
  }
  class MaxPriorityQueue extends PriorityQueue {
    constructor(key) { const f = typeof key === "function" ? key : function (x) { return x; }; super(function (a, b) { return f(b) - f(a); }); }
  }

  function walk(node, next) {
    const nodes = [];
    while (node) {
      nodes.push(node);
      node = next(node);
      if (nodes.length > LIMIT) throw new Error("串列繞成環了，走不完");
    }
    return nodes;
  }
  const follow = function (n) { return n.next; };
  function linkAll(nodes) { nodes.forEach(function (n, i) { n.next = nodes[i + 1] || null; }); return nodes[0] || null; }
  function buildTree(values) {
    if (!values.length) return null;
    const top = new TreeNode(values[0]), queue = [top];
    let i = 1;
    for (let q = 0; q < queue.length && i < values.length; q++) {
      for (const side of ["left", "right"]) {
        if (i < values.length && values[i] !== null) { queue[q][side] = new TreeNode(values[i]); queue.push(queue[q][side]); }
        i++;
      }
    }
    return top;
  }
  function dumpTree(top) {
    const out = [], queue = [top];
    for (let q = 0; q < queue.length; q++) {
      const n = queue[q];
      if (!n) { out.push(null); continue; }
      out.push(n.val);
      queue.push(n.left, n.right);
      if (out.length > LIMIT) throw new Error("樹繞成環了，走不完");
    }
    while (out.length && out[out.length - 1] === null) out.pop();
    return out;
  }
  function findNode(node, value) {
    if (!node) return null;
    return node.val === value ? node : findNode(node.left, value) || findNode(node.right, value);
  }
  function graphNodes(node) {
    const found = new Set(), stack = node ? [node] : [];
    while (stack.length) {
      const n = stack.pop();
      if (found.has(n)) continue;
      found.add(n);
      stack.push(...n.neighbors);
    }
    return [...found];
  }

  const BUILD = {
    "ListNode": function (data) { return linkAll(data.map(function (v) { return new ListNode(v); })); },
    "ListNode[]": function (data) { return data.map(BUILD.ListNode); },
    "CycleList": function (data) {
      const nodes = data[0].map(function (v) { return new ListNode(v); });
      linkAll(nodes);
      if (data[1] >= 0) nodes[nodes.length - 1].next = nodes[data[1]];
      return nodes[0] || null;
    },
    "TreeNode": buildTree,
    "RandomList": function (data) {
      const nodes = data.map(function (p) { return new RandomNode(p[0]); });
      data.forEach(function (p, i) { nodes[i].random = p[1] === null ? null : nodes[p[1]]; });
      return linkAll(nodes);
    },
    "GraphNode": function (data) {
      const nodes = data.map(function (_, i) { return new GraphNode(i + 1); });
      data.forEach(function (others, i) { nodes[i].neighbors = others.map(function (k) { return nodes[k - 1]; }); });
      return nodes[0] || null;
    },
  };
  const DUMP = {
    "ListNode": function (node) { return walk(node, follow).map(function (n) { return n.val; }); },
    "TreeNode": dumpTree,
    "RandomList": function (node) {
      const nodes = walk(node, follow), where = new Map(nodes.map(function (n, i) { return [n, i]; }));
      return nodes.map(function (n) {
        if (n.random && !where.has(n.random)) throw new Error("random 指到複製品以外的節點");
        return [n.val, n.random ? where.get(n.random) : null];
      });
    },
    "GraphNode": function (node) {
      return graphNodes(node).sort(function (a, b) { return a.val - b.val; }).map(function (n) { return n.neighbors.map(function (o) { return o.val; }); });
    },
    "NodeVal": function (node) { return node ? node.val : null; },
    "ListVal": function (node) { return node ? node.val : null; },
  };

  const text = JSON.stringify;
  const sorted = function (list) { return list.map(function (x) { return text(x); }).sort(); };
  function sameExact(a, b) {
    if (typeof a === "number" && typeof b === "number") return a === b || Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every(function (x, i) { return sameExact(x, b[i]); });
    return a === b;
  }
  function same(got, want, cmp, args) {
    if (cmp === "exact") return sameExact(got, want);
    if (cmp === "set" || cmp === "setset") {
      if (!Array.isArray(got)) return false;
      const inner = function (x) { return cmp === "setset" ? sorted(x) : x; };
      return text(sorted(got.map(inner))) === text(sorted(want.map(inner)));
    }
    if (cmp === "topo") {
      if (!Array.isArray(got)) return false;
      if (!want.length) return !got.length;
      const at = new Map(got.map(function (c, i) { return [c, i]; }));
      if (got.length !== args[0] || at.size !== args[0]) return false;
      for (let c = 0; c < args[0]; c++) if (!at.has(c)) return false;
      return args[1].every(function (p) { return at.get(p[1]) < at.get(p[0]); });
    }
    if (typeof got !== "string") return false;
    if (cmp === "rearrange") {
      if (want === "") return got === "";
      return text([...got].sort()) === text([...args[0]].sort()) && [...got].every(function (c, i) { return !i || c !== got[i - 1]; });
    }
    if (cmp === "samelen") return got.length === want.length && got === [...got].reverse().join("") && args[0].includes(got);
    throw new Error(cmp);
  }

  const CALL = {
    fn: function (target, spec, data) {
      let top = null, originals = new Set();
      const args = spec.params.map(function (p, i) {
        if (p[1] === "NodeOf") return findNode(top, data[i]);
        const built = BUILD[p[1]] ? BUILD[p[1]](data[i]) : data[i];
        if (p[1] === "TreeNode") top = built;
        if (p[1] === "RandomList") originals = new Set(walk(built, follow));
        if (p[1] === "GraphNode") originals = new Set(graphNodes(built));
        return built;
      });
      let result = target.apply(null, args), ret = spec.ret;
      if (ret === "void") { ret = spec.params[0][1]; result = args[0]; }
      if (ret === "RandomList" || ret === "GraphNode") {
        const nodes = ret === "GraphNode" ? graphNodes(result) : walk(result, follow);
        if (nodes.some(function (n) { return originals.has(n); })) throw new Error("回傳的節點有原本的，要全部是新的");
      }
      return DUMP[ret] ? DUMP[ret](result) : result;
    },
    design: function (Target, spec, data) {
      const thing = new Target(...data[0].slice(1));
      return data.map(function (step, i) {
        if (!i) return null;
        const got = thing[step[0]](...step.slice(1));
        return got === undefined ? null : got;
      });
    },
    codec: function (target, spec, data) {
      const written = target.serialize(buildTree(data[0]));
      if (typeof written !== "string") throw new Error("serialize 要回傳字串");
      return dumpTree(target.deserialize(written));
    },
  };

  const NAMES = ["ListNode", "TreeNode", "Node", "_Node", "PriorityQueue", "MinPriorityQueue", "MaxPriorityQueue", "console"];
  function explain(e) {
    if (e instanceof RangeError && /call stack/i.test(e.message)) return "遞迴太深，檢查有沒有停下來的條件";
    return (e && e.name ? e.name + "：" + e.message : String(e));
  }
  function run(code, spec, tests) {
    let printed = [];
    const log = function () { printed.push([].map.call(arguments, function (x) { return typeof x === "string" ? x : text(x); }).join(" ")); };
    const node = spec.kind === "fn" && spec.params.some(function (p) { return p[1] === "RandomList"; }) ? RandomNode : GraphNode;
    const need = spec.kind === "codec" ? "{ serialize: serialize, deserialize: deserialize }" : spec.name;
    let target;
    try {
      target = new Function(...NAMES, code + "\n;return " + need + ";")(ListNode, TreeNode, node, node, PriorityQueue, MinPriorityQueue, MaxPriorityQueue, { log: log, error: log, warn: log, info: log });
    } catch (e) {
      const missing = e instanceof ReferenceError && e.message.indexOf(spec.kind === "codec" ? "serialize" : spec.name) >= 0;
      return { error: missing ? "找不到 " + (spec.kind === "codec" ? "serialize 或 deserialize" : spec.name) + "，名稱要跟一開始給的一樣" : explain(e) };
    }
    return { results: tests.map(function (t) {
      printed = [];
      const item = { ok: false, got: null, error: "" }, begin = Date.now();
      try {
        const got = CALL[spec.kind](target, spec, JSON.parse(text(t[0])));
        item.got = got === undefined ? null : JSON.parse(text(got));
        item.ok = same(item.got, t[1], spec.cmp, t[0]);
      } catch (e) { item.error = explain(e); }
      item.ms = Date.now() - begin;
      item.out = printed.join("\n").slice(0, 2000);
      return item;
    }) };
  }

  root.GROW_HARNESS = { run: run };
  if (typeof module !== "undefined") module.exports = root.GROW_HARNESS;
})(typeof self !== "undefined" ? self : globalThis);
