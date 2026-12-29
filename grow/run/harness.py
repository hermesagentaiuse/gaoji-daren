# 執行解答並對答案。網頁（Pyodide）和本機驗證共用這一份。
import copy
import heapq
import io
import contextlib
import json
import math
import random
import sys
import time
import traceback
from collections import Counter, OrderedDict, defaultdict, deque
from functools import cache, lru_cache


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


class RandomNode:
    def __init__(self, x, next=None, random=None):
        self.val = int(x)
        self.next = next
        self.random = random


class GraphNode:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []


LIMIT = 20000


def build_list(values):
    dummy = tail = ListNode()
    for v in values:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next


def dump_list(node):
    out = []
    while node:
        out.append(node.val)
        node = node.next
        if len(out) > LIMIT:
            raise ValueError("串列繞成環了，走不完")
    return out


def build_cycle(data):
    values, pos = data
    nodes = [ListNode(v) for v in values]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if pos >= 0:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None


def build_tree(values):
    if not values:
        return None
    root = TreeNode(values[0])
    queue = deque([root])
    i = 1
    while queue and i < len(values):
        node = queue.popleft()
        for side in ("left", "right"):
            if i < len(values) and values[i] is not None:
                child = TreeNode(values[i])
                setattr(node, side, child)
                queue.append(child)
            i += 1
    return root


def dump_tree(root):
    out = []
    queue = deque([root])
    while queue:
        node = queue.popleft()
        if not node:
            out.append(None)
            continue
        out.append(node.val)
        queue.append(node.left)
        queue.append(node.right)
        if len(out) > LIMIT:
            raise ValueError("樹繞成環了，走不完")
    while out and out[-1] is None:
        out.pop()
    return out


def find_node(root, value):
    stack = [root]
    while stack:
        node = stack.pop()
        if not node:
            continue
        if node.val == value:
            return node
        stack += [node.right, node.left]
    return None


def build_random(data):
    nodes = [RandomNode(v) for v, _ in data]
    for i, (_, r) in enumerate(data):
        nodes[i].next = nodes[i + 1] if i + 1 < len(nodes) else None
        nodes[i].random = nodes[r] if r is not None else None
    return nodes[0] if nodes else None


def walk_random(node):
    nodes = []
    while node:
        nodes.append(node)
        node = node.next
        if len(nodes) > LIMIT:
            raise ValueError("串列繞成環了，走不完")
    return nodes


def dump_random(node):
    nodes = walk_random(node)
    where = {id(n): i for i, n in enumerate(nodes)}
    out = []
    for n in nodes:
        if n.random is not None and id(n.random) not in where:
            raise ValueError("random 指到複製品以外的節點")
        out.append([n.val, None if n.random is None else where[id(n.random)]])
    return out


def build_graph(data):
    nodes = [GraphNode(i + 1) for i in range(len(data))]
    for i, others in enumerate(data):
        nodes[i].neighbors = [nodes[k - 1] for k in others]
    return nodes[0] if nodes else None


def walk_graph(node):
    found = {}
    stack = [node] if node else []
    while stack:
        n = stack.pop()
        if id(n) in found:
            continue
        found[id(n)] = n
        stack += n.neighbors
    return list(found.values())


def dump_graph(node):
    nodes = sorted(walk_graph(node), key=lambda n: n.val)
    return [[o.val for o in n.neighbors] for n in nodes]


BUILD = {
    "ListNode": build_list,
    "ListNode[]": lambda data: [build_list(x) for x in data],
    "CycleList": build_cycle,
    "TreeNode": build_tree,
    "RandomList": build_random,
    "GraphNode": build_graph,
}
DUMP = {
    "ListNode": dump_list,
    "TreeNode": dump_tree,
    "RandomList": dump_random,
    "GraphNode": dump_graph,
    "NodeVal": lambda node: node.val if node else None,
    "ListVal": lambda node: node.val if node else None,
}


def key(value):
    return json.dumps(value, ensure_ascii=False)


def same_exact(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return math.isclose(a, b, rel_tol=1e-6, abs_tol=1e-6)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(same_exact(x, y) for x, y in zip(a, b))
    return type(a) is type(b) and a == b


def is_order(got, args):
    n, pairs = args
    if sorted(got) != list(range(n)):
        return False
    at = {course: i for i, course in enumerate(got)}
    return all(at[before] < at[course] for course, before in pairs)


def same(got, want, cmp, args):
    if cmp == "exact":
        return same_exact(got, want)
    if cmp in ("set", "setset"):
        if not isinstance(got, list):
            return False
        inner = (lambda x: sorted(x)) if cmp == "setset" else (lambda x: x)
        return sorted(key(inner(x)) for x in got) == sorted(key(inner(x)) for x in want)
    if cmp == "topo":
        return got == [] if want == [] else isinstance(got, list) and is_order(got, args)
    if cmp == "rearrange":
        if want == "" or not isinstance(got, str):
            return got == want
        return sorted(got) == sorted(args[0]) and all(a != b for a, b in zip(got, got[1:]))
    if cmp == "samelen":
        return isinstance(got, str) and len(got) == len(want) and got == got[::-1] and got in args[0]
    raise ValueError(cmp)


def plain(value):
    if isinstance(value, (list, tuple, deque)):
        return [plain(x) for x in value]
    if isinstance(value, (set, frozenset, dict)):
        raise ValueError("要回傳陣列，不是 " + type(value).__name__)
    return value


def call_function(space, spec, data):
    args = []
    root = None
    originals = set()
    for (_, kind), value in zip(spec["params"], data):
        if kind == "NodeOf":
            args.append(find_node(root, value))
            continue
        built = BUILD[kind](value) if kind in BUILD else value
        if kind == "TreeNode":
            root = built
        if kind == "RandomList":
            originals = {id(n) for n in walk_random(built)}
        if kind == "GraphNode":
            originals = {id(n) for n in walk_graph(built)}
        args.append(built)
    method = getattr(space["Solution"](), spec["name"])
    result = method(*args)
    ret = spec["ret"]
    if ret == "void":
        ret, result = spec["params"][0][1], args[0]
    if ret in ("RandomList", "GraphNode"):
        walk = walk_random if ret == "RandomList" else walk_graph
        if any(id(n) in originals for n in walk(result)):
            raise ValueError("回傳的節點有原本的，要全部是新的")
    return DUMP[ret](result) if ret in DUMP else plain(result)


def call_design(space, spec, data):
    out = [None]
    target = space[spec["name"]](*data[0][1:])
    for name, *args in data[1:]:
        out.append(plain(getattr(target, name)(*args)))
    return out


def call_codec(space, spec, data):
    text = space["Codec"]().serialize(build_tree(data[0]))
    if not isinstance(text, str):
        raise ValueError("serialize 要回傳字串")
    return dump_tree(space["Codec"]().deserialize(text))


CALL = {"fn": call_function, "design": call_design, "codec": call_codec}


def explain(error):
    if isinstance(error, SyntaxError):
        return "第 %s 行語法錯誤：%s" % (error.lineno, error.msg)
    line = None
    for frame in traceback.extract_tb(error.__traceback__):
        if frame.filename == "<你的程式>":
            line = frame.lineno
    if isinstance(error, RecursionError):
        text = "遞迴太深，檢查有沒有停下來的條件"
    else:
        text = "%s：%s" % (type(error).__name__, error)
    return ("第 %d 行，" % line if line else "") + text


def fresh_space(spec):
    space = {
        "__name__": "solution", "ListNode": ListNode, "TreeNode": TreeNode, "deque": deque,
        "heapq": heapq, "random": random, "math": math, "Counter": Counter, "defaultdict": defaultdict,
        "OrderedDict": OrderedDict, "cache": cache, "lru_cache": lru_cache, "inf": math.inf,
    }
    import typing
    space.update({n: getattr(typing, n) for n in ("List", "Optional", "Dict", "Set", "Tuple")})
    import collections
    import itertools
    import functools
    import bisect
    space.update({"collections": collections, "itertools": itertools, "functools": functools, "bisect": bisect})
    kinds = [k for _, k in spec.get("params", [])]
    if "RandomList" in kinds:
        space["Node"] = RandomNode
    if "GraphNode" in kinds:
        space["Node"] = GraphNode
    return space


def run(code, spec, tests):
    """回傳 {"error": 文字} 或 {"results": [{ok, got, out, error, ms}]}"""
    space = fresh_space(spec)
    printed = io.StringIO()
    try:
        with contextlib.redirect_stdout(printed):
            exec(compile(code, "<你的程式>", "exec"), space)
    except Exception as error:
        return {"error": explain(error)}
    need = "Solution" if spec["kind"] == "fn" else spec["name"]
    if need not in space or (spec["kind"] == "fn" and not hasattr(space[need], spec["name"])):
        return {"error": "找不到 %s，名稱要跟一開始給的一樣" % (spec["name"])}
    results = []
    for data, want in tests:
        printed = io.StringIO()
        item = {"ok": False, "got": None, "error": ""}
        begin = time.perf_counter()
        try:
            with contextlib.redirect_stdout(printed):
                item["got"] = CALL[spec["kind"]](space, spec, copy.deepcopy(data))
            item["ok"] = same(item["got"], want, spec["cmp"], data)
        except Exception as error:
            item["error"] = explain(error)
        item["ms"] = round((time.perf_counter() - begin) * 1000, 1)
        item["out"] = printed.getvalue()[:2000]
        results.append(item)
    return {"results": results}


def answer(code, spec, data):
    space = fresh_space(spec)
    exec(compile(code, "<你的程式>", "exec"), space)
    return CALL[spec["kind"]](space, spec, copy.deepcopy(data))


def run_json(code, spec, tests):
    return json.dumps(run(code, json.loads(spec), json.loads(tests)), ensure_ascii=False, default=str)
