"""檢查 solutions-src/talk.txt：每題都有英文講解，寫的複雜度跟解答標的一樣。"""
import re
import sys

import solutions

PATH = solutions.SRC / "talk.txt"
PLAIN = {"樹高": "h", "總字母數": "total letters", "s + p 的長度": "s + p", "輸出長度": "output size", "答案長度": "output size",
         "分支數的 k 次方": "b^k", "硬幣數": "coins", "總和": "S", "單字數": "W", "2ᵐ⁺ⁿ": "2^(m + n)", "ᴸ": "^L", "ᵉ": "^e", "ᵐ": "^m", "ⁿ": "^n", "⁹": "^9",
         "²": "^2", "³": "^3", "⁴": "^4", "×": "*", "√": "sqrt ", "·": "*", "−": "-", "＋": "+"}


def big_o(cost):
    cost = re.sub(r"^(平均|接近) ", "", cost)
    for a, b in PLAIN.items():
        cost = cost.replace(a, b)
    return "exponential" if cost == "指數" else "O(%s)" % cost


def problems_in(text, p):
    best, found = p["ways"][1], []
    words = len(text.split())
    if not 45 <= words <= 110:
        found.append("it has %d words, but must have 45 to 110" % words)
    if not text.isascii() or "\n" in text or re.search(r"[`#]|\*\*", text):
        found.append("use one paragraph of plain ASCII text without markdown")
    for cost in {big_o(best["time"]), big_o(best["space"])}:
        if cost.replace(" ", "").lower() not in text.replace(" ", "").lower():
            found.append("it must contain exactly %s" % cost)
    allowed = {big_o(w[k]).replace(" ", "").lower() for w in p["ways"] for k in ("time", "space")} | {"o(1)"}
    for cost in re.findall(r"O\((?:[^()]|\([^()]*\))*\)", text):
        if cost.replace(" ", "").lower() not in allowed:
            found.append("%s is not the cost of either solution" % cost)
    return found


def read():
    if not PATH.exists():
        return {}
    return {int(n): t for n, t in (line.split("|", 1) for line in PATH.read_text("utf-8").splitlines() if line)}


def check():
    talks, bad = read(), 0
    for p in solutions.load():
        for f in problems_in(talks.get(p["num"], ""), p):
            bad += 1
            print(p["num"], f)
    print(len(talks), "題英文講解，", bad, "個問題")
    return bad


if __name__ == "__main__":
    sys.exit(1 if check() else 0)
