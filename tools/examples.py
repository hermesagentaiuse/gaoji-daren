"""用 LeetCode 題目附的官方範例檢查 Python 解答（範例只在執行時下載，不放進網站）。

用法：python tools/examples.py [暫存資料夾]
"""
import html
import json
import re
import sys
import tempfile
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import solutions

import harness

BASE = "https://raw.githubusercontent.com/doocs/leetcode/main/solution/"


def titles():
    text = (solutions.ROOT / "grow" / "data-leetcode.js").read_text("utf-8")
    return {int(n): json.loads(t) for n, t in re.findall(r'\[(\d+), ("(?:[^"\\]|\\.)*"), "[EMH]"', text)}


def page(number, title, cache):
    path = cache / ("%d.html" % number)
    if not path.exists():
        low = number // 100 * 100
        name = urllib.parse.quote("%04d.%s" % (number, title.replace("?", "")))
        with urllib.request.urlopen("%s%04d-%04d/%s/README_EN.md" % (BASE, low, low + 99, name), timeout=30) as r:
            path.write_text(r.read().decode("utf-8").split("<!-- description:end -->")[0], "utf-8")
    return path.read_text("utf-8")


def values(text):
    """讀出一串值；輸入的 name = 會略過"""
    decoder, out, at = json.JSONDecoder(), [], 0
    text = re.sub(r"(?<![\d.])\.(\d)", r"0.\1", text)
    while at < len(text):
        m = re.compile(r"[\s,]*(?:[A-Za-z_]\w*\s*=\s*)?").match(text, at)
        at = m.end()
        if at >= len(text):
            break
        value, at = decoder.raw_decode(text, at)
        out.append(value)
    return out


def examples(text):
    plain = html.unescape(re.sub(r"<[^>]+>", "", text)).replace("\xa0", " ").replace("\u200b", "")
    for m in re.finditer(r"^\s*Input:?[ \t]*\n?(.+?)\n\s*Output:?[ \t]*\n?(.+?)(?=\n\s*(?:Explanation|Example|Constraints|Input|\n)|\Z)", plain, re.M | re.S):
        yield m[1].strip(), m[2].strip()


def convert(spec, given, wanted):
    data = values(given)
    if spec["kind"] == "fn" and spec["params"][0][1] == "CycleList":
        data = [data]
    cycle = re.match(r"tail connects to node index (\d+)|no cycle", wanted)
    if cycle:
        want = data[0][0][int(cycle[1])] if cycle[1] else None
    else:
        want = values(wanted)[0]
    if spec["kind"] == "design":
        names, args = data
        return [[n] + a for n, a in zip(names, args)], want
    return data, want


def also_right(number, data, got, want):
    """官方說明裡「其他答案也算對」的題目"""
    if number == 162:
        nums = [float("-inf")] + data[0] + [float("-inf")]
        return isinstance(got, int) and nums[got] < nums[got + 1] > nums[got + 2]
    if number == 380:
        return all(g == w or step[0] == "getRandom" and g in (1, 2) for step, g, w in zip(data, got, want))
    return False


def collect(cache):
    names, problems = titles(), solutions.load()
    with ThreadPoolExecutor(12) as pool:
        pages = list(pool.map(lambda p: page(p["num"], names[p["num"]], cache), problems))
    unread = []
    for p, text in zip(problems, pages):
        p["tests"] = []
        for given, wanted in examples(text):
            try:
                p["tests"].append(list(convert(p["spec"], given, wanted)))
            except (ValueError, IndexError):
                unread.append((p["num"], given[:90], wanted[:60]))
        if not p["tests"]:
            unread.append((p["num"], "找不到範例"))
    return problems, unread


def main():
    cache = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.mkdtemp())
    problems, unread = collect(cache)
    passed, wrong = 0, []
    for p in problems:
        for i, way in enumerate(p["ways"]):
            result = harness.run(way["py"], p["spec"], p["tests"])
            if "error" in result:
                wrong.append((p["num"], i, result["error"]))
                continue
            for (data, want), r in zip(p["tests"], result["results"]):
                if r["ok"] or not r["error"] and also_right(p["num"], data, r["got"], want):
                    passed += 1
                else:
                    wrong.append((p["num"], i, str(data)[:120], "要", str(want)[:80], "得到", str(r["got"])[:80], r["error"]))
    for item in wrong:
        print("不符", *item)
    for item in unread:
        print("讀不懂", *item)
    print(len(problems), "題，", sum(len(p["tests"]) for p in problems), "個官方範例，", passed, "次符合，", len(wrong), "次不符，", len(unread), "個讀不懂")
    return 1 if wrong or unread else 0


if __name__ == "__main__":
    sys.exit(main())
