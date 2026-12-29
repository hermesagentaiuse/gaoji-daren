"""讀 solutions-src 的解答原稿，產生測資並驗證 Python 版。

用法：python tools/solutions.py check
"""
import json
import random
import re
import sys
from collections import deque
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "grow" / "run"))
import harness  # noqa: E402

SRC = ROOT / "solutions-src"
EXTRA = 14


def R(a, b):
    return random.randint(a, b)


def L(lo, hi, a, b):
    return [R(a, b) for _ in range(R(lo, hi))]


def C(options):
    return random.choice(list(options))


def S(lo, hi, chars):
    return "".join(C(chars) for _ in range(R(lo, hi)))


def matrix(rows, cols, a, b):
    return [[R(a, b) for _ in range(cols)] for _ in range(rows)]


def W(make, value):
    return make(value)


def trim(values):
    while values and values[-1] is None:
        values.pop()
    return values


def T(most, a, b, least=0):
    size = R(least, most)
    if size == 0:
        return []
    out, open_slots, used = [R(a, b)], 2, 1
    while open_slots and used < size:
        filled = R(0, 3) > 0 or open_slots == 1
        out.append(R(a, b) if filled else None)
        used += filled
        open_slots += 1 if filled else -1
    return trim(out)


def B(most, least=0):
    root = None
    for v in random.sample(range(-9, 20), R(least, most)):
        node = harness.TreeNode(v)
        if root is None:
            root = node
            continue
        at = root
        while True:
            side = "left" if v < at.val else "right"
            if getattr(at, side) is None:
                setattr(at, side, node)
                break
            at = getattr(at, side)
    return harness.dump_tree(root)


def walk(values, kind):
    """樹（層序）轉成走訪順序：pre、in、post"""
    def go(node):
        if not node:
            return []
        left, right = go(node.left), go(node.right)
        return {"pre": [node.val] + left + right, "in": left + [node.val] + right, "post": left + right + [node.val]}[kind]
    return go(harness.build_tree(values))


def parse_signature(text):
    head, params, ret, cmp = [x.strip() for x in text.split("|")]
    number, name = head.split(" ", 1)
    if ret == "design":
        name = name.replace("class ", "")
        ctor, methods = [], []
        for item in re.findall(r"(\w*):([^>,]*(?:,\w+(?:\[\])*)*)(?:>(\w+(?:\[\])*))?(?:, |$)", params):
            label, kinds, out = item
            kinds = [k for k in kinds.split(",") if k]
            if label:
                methods.append([label, kinds, out])
            else:
                ctor = kinds
        if len(methods) + params.startswith(":") != params.count(":"):
            sys.exit("讀不懂 %s 的方法：%s" % (name, params))
        return int(number), {"kind": "design", "name": name, "ctor": ctor, "methods": methods, "cmp": cmp}
    if ret == "codec":
        return int(number), {"kind": "codec", "name": "Codec", "cmp": cmp}
    fields = [p.strip().split(":") for p in params.split(", ")]
    return int(number), {"kind": "fn", "name": name, "params": fields, "ret": ret, "cmp": cmp}


def wrap(code, spec):
    if spec["kind"] != "fn" or re.search(r"^class ", code, re.M):
        return code
    return "class Solution:\n" + "\n".join("    " + line if line else line for line in code.split("\n"))


def parse(text):
    problems = []
    for block in re.split(r"^@", text, flags=re.M)[1:]:
        lines = block.rstrip().split("\n")
        number, spec = parse_signature(lines[0])
        item = {"num": number, "spec": spec, "tests": [], "gen": None, "ways": [], "say": ""}
        way = None
        in_code = False
        for line in lines[1:]:
            if line.startswith("# "):
                in_code = False
                name, time_cost, space_cost = [x.strip() for x in line[2:].split(" | ")]
                way = {"name": name, "time": time_cost, "space": space_cost, "idea": "", "steps": [], "trap": "", "py": []}
                item["ways"].append(way)
            elif line.startswith("> "):
                in_code = False
                item["say"] = line[2:]
            elif in_code:
                way["py"].append(line)
            elif line.startswith("= "):
                left, right = line[2:].rsplit(" -> ", 1)
                item["tests"].append([json.loads(left), json.loads(right)])
            elif line.startswith("% "):
                item["gen"] = line[2:]
            elif line == "~~~":
                in_code = True
            elif line.startswith("- "):
                way["steps"].append(line[2:])
            elif line.startswith("! "):
                way["trap"] = line[2:]
            elif line.strip():
                way["idea"] += line
        for w in item["ways"]:
            w["py"] = wrap("\n".join(w["py"]).strip("\n"), spec)
        problems.append(item)
    return problems


def load():
    asks = dict(line.split("|", 1) for line in (SRC / "0-asks.txt").read_text("utf-8").splitlines() if line)
    problems = []
    for path in sorted(SRC.glob("[1-9]-*.txt")):
        problems += parse(path.read_text("utf-8"))
    for p in problems:
        p["ask"] = asks[str(p["num"])]
    return problems


def generate(p):
    """隨機測資：兩種解法的答案要一致才收，任何一題不一致就是解答寫錯。"""
    random.seed(p["num"])
    seen = {json.dumps(t[0]) for t in p["tests"]}
    tests, problems = [], []
    space = {"R": R, "L": L, "C": C, "S": S, "M": matrix, "W": W, "T": T, "B": B, "random": random, "walk": walk}
    for _ in range(400 if p["gen"] else 0):
        data = eval(p["gen"], space)
        if json.dumps(data) in seen:
            continue
        seen.add(json.dumps(data))
        want = harness.answer(p["ways"][1]["py"], p["spec"], data)
        other = harness.run(p["ways"][0]["py"], p["spec"], [[data, want]])
        if "error" in other or not other["results"][0]["ok"]:
            problems.append((data, want, other))
            break
        if len(tests) < EXTRA:
            tests.append([data, want])
    return tests, problems


def check_one(p):
    """回傳補上隨機測資的題目，和找到的問題"""
    found = []
    for i, way in enumerate(p["ways"]):
        result = harness.run(way["py"], p["spec"], p["tests"])
        if "error" in result:
            found.append((i, result["error"]))
            continue
        for (data, want), r in zip(p["tests"], result["results"]):
            if not r["ok"]:
                found.append((i, "輸入", data, "要", want, "得到", r["got"], r["error"]))
    try:
        extra, wrong = generate(p)
    except Exception as error:
        extra, wrong = [], [("隨機測資出錯", repr(error))]
    found += [("兩種解法不一致", str(w)[:300]) for w in wrong]
    if len(p["ways"]) != 2 or not p["say"] or not all(w["idea"] for w in p["ways"]):
        found.append(("內容不完整",))
    return {**p, "tests": p["tests"] + extra}, found


def check():
    with ProcessPoolExecutor(8) as pool:
        done = list(pool.map(check_one, load(), chunksize=4))
    bad = 0
    for p, found in done:
        bad += len(found)
        for f in found:
            print(p["num"], *f)
    problems = [p for p, _ in done]
    print(len(problems), "題，", sum(len(p["tests"]) for p in problems), "筆測資，", bad, "個問題")
    return problems, bad


if __name__ == "__main__":
    sys.exit(1 if check()[1] else 0)
