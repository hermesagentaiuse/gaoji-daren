"""把 Python 解答轉成 JavaScript、Java、C++，全部實際執行驗證。

用法：
  python tools/translate.py make js|java|cpp     缺的才翻（本機的 Qwen，加 --agy 改用 Gemini），翻完就驗證
  python tools/translate.py check js|java|cpp    只驗證
  python tools/translate.py build                產生 grow/solutions/*.json

環境變數：QWEN_BASE_URL 是 Qwen 的網址，CPP_HOST 是編譯 C++ 的 ssh 主機。
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import solutions
from solutions import ROOT, SRC, harness

HOST = os.environ.get("CPP_HOST", "")
URL = os.environ.get("QWEN_BASE_URL", "http://localhost:8000/v1") + "/chat/completions"
WORK = Path(tempfile.gettempdir()) / "gaoji-solutions"
NAMES = {"js": "JavaScript", "java": "Java", "cpp": "C++"}

JAVA = {"int": "int", "int[]": "int[]", "int[][]": "int[][]", "string": "String", "string[]": "String[]",
        "char[]": "char[]", "char[][]": "char[][]", "bool": "boolean", "void": "void", "double": "double",
        "double[]": "double[]", "ListNode": "ListNode", "ListNode[]": "ListNode[]", "CycleList": "ListNode", "ListVal": "ListNode",
        "TreeNode": "TreeNode", "NodeOf": "TreeNode", "NodeVal": "TreeNode", "RandomList": "Node", "GraphNode": "Node",
        "string[][]": "List<List<String>>"}
CPP = {"int": "int", "int[]": "vector<int>", "int[][]": "vector<vector<int>>", "string": "string",
       "string[]": "vector<string>", "char[]": "vector<char>", "char[][]": "vector<vector<char>>", "bool": "bool",
       "void": "void", "double": "double", "double[]": "vector<double>", "ListNode": "ListNode*",
       "ListNode[]": "vector<ListNode*>", "CycleList": "ListNode*", "ListVal": "ListNode*", "TreeNode": "TreeNode*", "NodeOf": "TreeNode*",
       "NodeVal": "TreeNode*", "RandomList": "Node*", "GraphNode": "Node*", "string[][]": "vector<vector<string>>"}
# LeetCode 的 Java 版在這些題目用 List，不是陣列
JAVA_RETURN = {**{n: "List<List<Integer>>" for n in (15, 18, 39, 40, 46, 47, 77, 78, 90, 102, 103, 113, 118, 216, 417, 797, 987, 1192)},
               **{n: "List<Integer>" for n in (54, 94, 144, 145, 199, 315, 438, 658, 763, 802, 863)},
               **{n: "List<String>" for n in (17, 22, 93, 140, 212, 282, 332, 692)}}
JAVA_PARAM = {(139, "wordDict"): "List<String>", (127, "wordList"): "List<String>", (140, "wordDict"): "List<String>",
              (648, "dictionary"): "List<String>", (120, "triangle"): "List<List<Integer>>", (632, "nums"): "List<List<Integer>>",
              (841, "rooms"): "List<List<Integer>>", (1192, "connections"): "List<List<Integer>>"}
JAVA_METHOD = {(355, "getNewsFeed"): "List<Integer>"}


def signature(p, lang):
    spec = p["spec"]
    if spec["kind"] == "codec":
        return {"js": "function serialize(root) {}\nfunction deserialize(data) {}",
                "java": "public class Codec { public String serialize(TreeNode root) {} public TreeNode deserialize(String data) {} }",
                "cpp": "class Codec { public: string serialize(TreeNode* root) {} TreeNode* deserialize(string data) {} };"}[lang]
    kind = JAVA if lang == "java" else CPP
    if spec["kind"] == "design":
        name = spec["name"]
        if lang == "js":
            return "class %s { constructor(%s) %s }" % (name, ", ".join("x%d" % i for i in range(len(spec["ctor"]))), " ".join(m[0] + "(...)" for m in spec["methods"]))
        public = "public " if lang == "java" else ""
        parts = ["%s%s(%s);" % (public, name, ", ".join(kind[k] + ("& " if lang == "cpp" and "[]" in k else " ") + "x%d" % i for i, k in enumerate(spec["ctor"])))]
        for m, kinds, out in spec["methods"]:
            ret = JAVA_METHOD.get((p["num"], m), kind[out]) if lang == "java" else kind[out]
            parts.append("%s%s %s(%s);" % (public, ret, m, ", ".join("%s x%d" % (kind[k], i) for i, k in enumerate(kinds))))
        return "class %s { %s%s }" % (name, "public: " if lang == "cpp" else "", " ".join(parts))
    names = [n for n, _ in spec["params"]]
    if lang == "js":
        return "function %s(%s) {}" % (spec["name"], ", ".join(names))
    if lang == "java":
        ret = JAVA_RETURN.get(p["num"], JAVA[spec["ret"]])
        args = ["%s %s" % (JAVA_PARAM.get((p["num"], n), JAVA[k]), n) for n, k in spec["params"]]
        return "class Solution { public %s %s(%s) {} }" % (ret, spec["name"], ", ".join(args))
    args = ["%s%s %s" % (CPP[k], "&" if "[]" in k else "", n) for n, k in spec["params"]]
    return "class Solution { public: %s %s(%s) {} };" % (CPP[spec["ret"]], spec["name"], ", ".join(args))


RULES = {
    "js": "Modern JavaScript (const/let, 4-space indent). Top-level functions, no class Solution, no exports. "
          "Division of integers needs Math.floor or Math.trunc. Sort numbers with (a, b) => a - b. "
          "For heaps use the built-in PriorityQueue: new PriorityQueue((a, b) => a - b), enqueue(x), dequeue(), front(), size(), isEmpty(). "
          "For a queue use an array with a moving head index. Use Map and Set. If the Python creates Node(...) for a copied graph or random list, use new _Node(...).",
    "java": "Java 17 (4-space indent). java.util.* is already imported, so write no imports and no package. Do not declare ListNode, TreeNode or the "
            "Node class of copied graphs/random lists; they exist with public fields and constructors ListNode(int), TreeNode(int), Node(int). "
            "Helper classes such as TrieNode must be nested inside the main class as private static classes. Nested Python functions become private methods with fields. "
            "Compare strings and boxed Integers with equals. Use long where a sum or product could exceed int under the LeetCode limits.",
    "cpp": "C++17 (4-space indent). <bits/stdc++.h> and using namespace std are already there, so write no includes. Do not declare ListNode, TreeNode or the "
           "Node struct of copied graphs/random lists; they exist with constructors ListNode(int), TreeNode(int), Node(int). "
           "Helper structs such as TrieNode go inside the class. Nested Python functions become private methods with members, or std::function lambdas. Use long long where a sum or product could exceed int under the LeetCode limits.",
}


def read_code(lang):
    path = SRC / ("code-%s.txt" % lang)
    if not path.exists():
        return {}
    parts = re.split(r"^@@ (\d+) (\d)\n", path.read_text("utf-8"), flags=re.M)
    return {(int(parts[i]), int(parts[i + 1])): parts[i + 2].strip("\n") for i in range(1, len(parts), 3)}


def write_code(lang, code):
    text = "".join("@@ %d %d\n%s\n\n" % (n, w, code[(n, w)]) for n, w in sorted(code))
    (SRC / ("code-%s.txt" % lang)).write_text(text, "utf-8", newline="\n")


def ask(prompt, temperature):
    body = json.dumps({"model": "qwen-local", "messages": [{"role": "user", "content": prompt}], "max_tokens": 3000,
                       "temperature": temperature, "chat_template_kwargs": {"enable_thinking": False}}).encode()
    request = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=300) as r:
        text = json.load(r)["choices"][0]["message"]["content"]
    found = re.search(r"```[a-zA-Z+]*\n(.*?)```", text, re.S)
    return (found.group(1) if found else text).strip("\n")


def translate(p, w, lang, previous=None, problem=None):
    prompt = ("Translate this Python solution to %s. Keep exactly the same algorithm, structure and variable names (camelCase). "
              "Do not add comments. Reply with one code block only.\n\nRules: %s\n\nRequired signature:\n%s\n\nPython:\n```python\n%s\n```"
              % (NAMES[lang], RULES[lang], signature(p, lang), p["ways"][w]["py"]))
    if previous:
        prompt += "\n\nYour previous answer was wrong.\n```\n%s\n```\nWhat happened: %s\nFix it." % (previous, problem)
    return ask(prompt, 0.1 if not previous else 0.4)


AGY = os.environ.get("AGY", str(Path.home() / "AppData/Local/agy/bin/agy.exe"))


def translate_batch(items, lang):
    """一次請 Gemini 翻好幾份，回傳 {(題號, 解法): 程式}"""
    prompt = ("Translate each Python solution to %s. Keep exactly the same algorithm, structure and variable names (camelCase). Do not add comments. "
              "Do not use any tools. Reply with plain text only: for every item, first its header line exactly as given (@@ number way), then the code, no code fences.\n\nRules: %s\n"
              % (NAMES[lang], RULES[lang]))
    for p, w, previous, problem in items:
        prompt += "\n@@ %d %d\nSignature: %s\nPython:\n%s\n" % (p["num"], w, signature(p, lang), p["ways"][w]["py"])
        if previous:
            prompt += "A previous answer failed: %s\nPrevious answer:\n%s\n" % (problem[:400], previous)
    done = subprocess.run([AGY, "--model", "Gemini Hydrogen (Medium)", "--print-timeout", "300s", "-p=" + prompt], capture_output=True, encoding="utf-8", timeout=330)
    if done.returncode or not done.stdout.strip():
        raise RuntimeError((done.stderr or done.stdout or "agy 沒有回應")[-500:])
    parts = re.split(r"^@@ (\d+) (\d)\s*\n", re.sub(r"^```.*\n?", "", done.stdout, flags=re.M), flags=re.M)
    wanted = {(p["num"], w) for p, w, _, _ in items}
    found = {(int(parts[i]), int(parts[i + 1])): parts[i + 2].strip("\n") for i in range(1, len(parts), 3)}
    return {k: v for k, v in found.items() if k in wanted and v.strip()}


def translate_all(by_num, lang, code, todo, use_agy):
    if not use_agy:
        out = {}
        with ThreadPoolExecutor(3) as pool:
            work = {pool.submit(translate, by_num[k[0]], k[1], lang, code.get(k), why): k for k, why in todo.items()}
            for f in as_completed(work):
                out[work[f]] = f.result()
                write_code(lang, {**code, **out})
        return out
    items = [(by_num[k[0]], k[1], code.get(k), why) for k, why in todo.items()]
    size = 14
    out = {}
    with ThreadPoolExecutor(3) as pool:
        for part in pool.map(lambda i: translate_batch(items[i:i + size], lang), range(0, len(items), size)):
            out.update(part)
    return out


def judge(p, outputs):
    """outputs：每筆測資一個 {"got":…} 或 {"error":…}"""
    if len(outputs) != len(p["tests"]):
        return "只跑了 %d 筆：%s" % (len(outputs), str(outputs)[-300:])
    for (data, want), item in zip(p["tests"], outputs):
        if "error" in item:
            return "input %s raised %s" % (json.dumps(data)[:300], item["error"])
        if not harness.same(item["got"], want, p["spec"]["cmp"], data):
            return "input %s expected %s got %s" % (json.dumps(data)[:300], json.dumps(want)[:200], json.dumps(item["got"])[:200])
    return None


def run_js(jobs):
    WORK.mkdir(exist_ok=True)
    data = [{"code": c, "spec": p["spec"], "tests": p["tests"]} for p, _, c in jobs]
    (WORK / "js.json").write_text(json.dumps(data), "utf-8")
    script = "const h=require(process.argv[1]),fs=require('fs');console.log(JSON.stringify(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).map(j=>h.run(j.code,j.spec,j.tests))))"
    done = subprocess.run(["node", "-e", script, str(ROOT / "grow/run/harness.js"), str(WORK / "js.json")], capture_output=True, encoding="utf-8", timeout=100)
    if done.returncode:
        raise RuntimeError(done.stderr[-2000:])
    out = {}
    for (p, w, _), r in zip(jobs, json.loads(done.stdout)):
        problem = r.get("error")
        for (data_in, want), item in zip(p["tests"], r.get("results", [])):
            if not item["ok"] and not problem:
                problem = "input %s expected %s got %s %s" % (json.dumps(data_in)[:300], json.dumps(want)[:200], json.dumps(item["got"])[:200], item["error"])
        out[(p["num"], w)] = problem
    return out


def node_import(p):
    kinds = [k for _, k in p["spec"].get("params", [])]
    return "random" if "RandomList" in kinds else "graph" if "GraphNode" in kinds else ""


def run_java(jobs):
    base = WORK / "java"
    shutil.rmtree(base, ignore_errors=True)
    shutil.copytree(ROOT / "tools/java", base)
    for p, w, code in jobs:
        folder = base / ("p%d_%d" % (p["num"], w))
        folder.mkdir()
        extra = {"random": "import support.random.Node;\n", "graph": "import support.graph.Node;\n", "": ""}[node_import(p)]
        code = re.sub(r"^public class", "class", code, flags=re.M)
        (folder / "Code.java").write_text("package %s;\nimport java.util.*;\nimport support.*;\n%s%s\n" % (folder.name, extra, code), "utf-8")
        (folder / "tests.json").write_text(json.dumps({"spec": p["spec"], "tests": [t[0] for t in p["tests"]]}), "utf-8")
    out = {}
    waiting = {"p%d_%d" % (p["num"], w): (p, w) for p, w, _ in jobs}
    for _ in range(6):
        files = [str(f) for f in (base / "support").rglob("*.java")] + [str(base / n / "Code.java") for n in waiting]
        (base / "files.txt").write_text("\n".join('"%s"' % f.replace("\\", "/") for f in files), "utf-8")
        done = subprocess.run(["javac", "-nowarn", "-encoding", "UTF-8", "-Xmaxerrs", "2000", "-d", str(base / "out"), "@" + str(base / "files.txt")],
                              capture_output=True, encoding="utf-8", errors="replace")
        if done.returncode == 0:
            break
        errors = re.findall(r"[\\/](p\d+_\d)[\\/]Code\.java:(\d+): error: (.*)", done.stderr)
        if not errors:
            raise RuntimeError(done.stderr[-2000:])
        for name, line, text in errors:
            if name in waiting:
                p, w = waiting.pop(name)
                source = (base / name / "Code.java").read_text("utf-8").split("\n")[int(line) - 1].strip()
                out[(p["num"], w)] = "compile error: %s at: %s" % (text, source)
    done = subprocess.run(["java", "-Dfile.encoding=UTF-8", "-cp", str(base / "out"), "support.Runner", str(base)] + list(waiting), capture_output=True, encoding="utf-8", timeout=110)
    for line in done.stdout.splitlines():
        name, text = line.split("\t", 1)
        p, w = waiting.pop(name)
        out[(p["num"], w)] = judge(p, json.loads(text))
    for p, w in waiting.values():
        out[(p["num"], w)] = "did not run: " + done.stderr[-300:]
    return out


def cpp_main(p):
    spec = p["spec"]
    lines = []
    if spec["kind"] == "fn":
        for i, (_, k) in enumerate(spec["params"]):
            if k == "NodeOf":
                lines.append("auto a%d = findNode(a0, in[%d].i());" % (i, i))
            else:
                make = "makeCycle(in[%d])" % i if k == "CycleList" else "conv<%s>(in[%d])" % (CPP[k], i)
                lines.append("auto a%d = %s;" % (i, make))
        call = "Solution().%s(%s)" % (spec["name"], ", ".join("a%d" % i for i in range(len(spec["params"]))))
        if spec["ret"] == "void":
            lines.append("%s; out = dump(a0);" % call)
        elif spec["ret"] in ("NodeVal", "ListVal"):
            lines.append('auto r = %s; out = r ? to_string(r->val) : "null";' % call)
        else:
            lines.append("auto r = %s; out = dump(r);" % call)
    elif spec["kind"] == "codec":
        lines.append("Codec a, b; auto r = b.deserialize(a.serialize(conv<TreeNode*>(in[0]))); out = dump(r);")
    else:
        ctor = ["conv<%s>(in[0][%d])" % (CPP[k], i + 1) for i, k in enumerate(spec["ctor"])]
        for i, c in enumerate(ctor):
            lines.append("auto c%d = %s;" % (i, c))
        lines.append("%s* o = new %s(%s);" % (spec["name"], spec["name"], ", ".join("c%d" % i for i in range(len(ctor)))))
        lines.append('out = "[null"; for (size_t s = 1; s < in.size(); s++) { auto& step = in[s]; string name = step[0].s; out += ",";')
        for m, kinds, ret in spec["methods"]:
            call = "o->%s(%s)" % (m, ", ".join("conv<%s>(step[%d])" % (CPP[k], i + 1) for i, k in enumerate(kinds)))
            lines.append('if (name == "%s") { %s }' % (m, call + '; out += "null";' if ret == "void" else "out += dump(%s);" % call))
        lines.append('} out += "]";')
    return ('int main() { J tests = parseJson(R"~~(%s)~~"); cout << "["; for (size_t t = 0; t < tests.size(); t++) { J in = tests[t]; string out;\n%s\n'
            'cout << (t ? "," : "") << "{\\"got\\":" << out << "}"; } cout << "]\\n"; }\n' % (json.dumps([t[0] for t in p["tests"]]), "\n".join(lines)))


def run_cpp(jobs):
    if not HOST:
        sys.exit("先設定 CPP_HOST：可以用 ssh 連上、有 g++ 的電腦")
    base = WORK / "cpp"
    shutil.rmtree(base, ignore_errors=True)
    base.mkdir(parents=True)
    shutil.copy(ROOT / "tools/cpp/support.h", base / "support.h")
    for p, w, code in jobs:
        which = {"random": "#define RANDOM_NODE\n", "graph": "#define GRAPH_NODE\n", "": ""}[node_import(p)]
        (base / ("p%d_%d.cpp" % (p["num"], w))).write_text(which + '#include "support.h"\n' + code + "\n" + cpp_main(p), "utf-8", newline="\n")
    remote = ".cache/gaoji-cpp"
    script = ("cd %s && tar xzf - && ls p*.cpp | sed s/.cpp// | nice xargs -P 8 -I{} sh -c "
              "'g++ -std=c++17 -O1 -w -fsanitize=address,undefined -fno-sanitize-recover=undefined {}.cpp -o {}.bin 2>{}.err; "
              "if [ -x {}.bin ]; then ASAN_OPTIONS=detect_leaks=0 timeout 20 ./{}.bin >{}.out 2>>{}.err || echo FAIL >>{}.err; fi' ; "
              "rm -f *.bin; tar czf - *.out *.err" % remote)
    packed = subprocess.run(["tar", "czf", "-", "-C", str(base).replace("\\", "/"), "."], capture_output=True, check=True).stdout
    subprocess.run(["ssh", "-o", "BatchMode=yes", HOST, "rm -rf %s && mkdir -p %s" % (remote, remote)], check=True)
    done = subprocess.run(["ssh", "-o", "BatchMode=yes", HOST, script], input=packed, capture_output=True, timeout=580)
    back = base / "back"
    back.mkdir()
    subprocess.run(["tar", "xzf", "-", "-C", str(back).replace("\\", "/")], input=done.stdout, check=True)
    out = {}
    for p, w, _ in jobs:
        name = "p%d_%d" % (p["num"], w)
        err = (back / (name + ".err")).read_text("utf-8", errors="replace") if (back / (name + ".err")).exists() else "no output"
        text = (back / (name + ".out")).read_text("utf-8", errors="replace") if (back / (name + ".out")).exists() else ""
        if err.strip() or not text.strip():
            found = re.search(r"(error: .*|runtime error: .*|ERROR: .*)", err)
            out[(p["num"], w)] = (found.group(1) if found else err[-300:]) or "no output"
        else:
            try:
                answers = json.loads(text)
            except json.JSONDecodeError:
                out[(p["num"], w)] = "output is not valid: " + text[:200]
                continue
            out[(p["num"], w)] = judge(p, answers)
    return out


RUN = {"js": run_js, "java": run_java, "cpp": run_cpp}


def load_tested():
    problems, bad = solutions.check()
    if bad:
        sys.exit("Python 版還有問題，先修好")
    return problems


def verify(problems, lang, only=None):
    code = read_code(lang)
    jobs = [(p, w, code[(p["num"], w)]) for p in problems for w in (0, 1) if (p["num"], w) in code and (only is None or (p["num"], w) in only)]
    return RUN[lang](jobs) if jobs else {}


def make(lang, use_agy=False):
    problems = load_tested()
    by_num = {p["num"]: p for p in problems}
    code = read_code(lang)
    todo = {(p["num"], w): None for p in problems for w in (0, 1) if (p["num"], w) not in code}
    if not todo:
        todo = {k: v for k, v in verify(problems, lang).items() if v}
    for round_number in range(3):
        if not todo:
            break
        code.update(translate_all(by_num, lang, code, todo, use_agy))
        write_code(lang, code)
        missing = {k: None for k in todo if k not in code}
        todo = {**missing, **{k: v for k, v in verify(problems, lang, set(todo)).items() if v}}
        print(lang, "第", round_number + 1, "輪後還有", len(todo), "個沒過", flush=True)
    for k, why in todo.items():
        print(k, str(why)[:400])


def check(lang):
    problems = load_tested()
    result = verify(problems, lang)
    bad = {k: v for k, v in result.items() if v}
    missing = 2 * len(problems) - len(result)
    print(lang, len(result) - len(bad), "個通過，", len(bad), "個沒過，缺", missing)
    for k, why in bad.items():
        print(k, why[:400])
    return not bad and not missing


def starters(p):
    """編輯區一開始的內容：只留名稱和參數。"""
    spec = p["spec"]
    kinds = [k for _, k in spec.get("params", [])]
    if spec["kind"] == "codec" or "TreeNode" in kinds:
        note = ["TreeNode 有 val、left、right"]
    elif "RandomList" in kinds:
        note = ["Node 有 val、next、random，新節點用 {}Node(值)"]
    elif "GraphNode" in kinds:
        note = ["Node 有 val、neighbors，新節點用 {}Node(值)"]
    elif any("List" in k for k in kinds):
        note = ["ListNode 有 val、next"]
    else:
        note = []
    head_py = "".join("# %s\n" % n.replace("{}", "") for n in note)
    head_js = "".join("// %s\n" % n.replace("{}", "new _") for n in note)
    if spec["kind"] == "fn":
        names = [n for n, _ in spec["params"]]
        return {"py": head_py + "class Solution:\n    def %s(self, %s):\n        pass\n" % (spec["name"], ", ".join(names)),
                "js": head_js + "function %s(%s) {\n    \n}\n" % (spec["name"], ", ".join(names))}
    methods = ["serialize", "deserialize"] if spec["kind"] == "codec" else ["__init__"] + [m[0] for m in spec["methods"]]
    body = re.split(r"^class %s:" % spec["name"], p["ways"][1]["py"], flags=re.M)[1]
    args = {m: re.search(r"def %s\(self(?:, )?(.*?)\):" % m, body).group(1) for m in methods}
    py = head_py + "class %s:\n" % spec["name"] + "\n".join("    def %s(self%s):\n        pass\n" % (m, ", " + a if a else "") for m, a in args.items())
    if spec["kind"] == "codec":
        js = head_js + "\n".join("function %s(%s) {\n    \n}\n" % (m, a) for m, a in args.items())
    else:
        js = head_js + "class %s {\n" % spec["name"] + "\n".join("    %s(%s) {\n        \n    }\n" % ("constructor" if m == "__init__" else m, a) for m, a in args.items()) + "}\n"
    return {"py": py, "js": js}


def build():
    problems = load_tested()
    code = {lang: read_code(lang) for lang in NAMES}
    talks = dict(line.split("|", 1) for line in (SRC / "talk.txt").read_text("utf-8").splitlines())
    out = ROOT / "grow/solutions"
    out.mkdir(exist_ok=True)
    for p in problems:
        ways = []
        for w, way in enumerate(p["ways"]):
            ways.append({k: way[k] for k in ("name", "time", "space", "idea", "steps", "trap")})
            ways[-1]["code"] = {"py": way["py"], **{lang: code[lang][(p["num"], w)] for lang in NAMES}}
        lesson = {"ask": p["ask"], "say": p["say"], "talk": talks[str(p["num"])], "spec": p["spec"], "tests": p["tests"], "start": starters(p), "ways": ways}
        (out / ("lc%d.json" % p["num"])).write_text(json.dumps(lesson, ensure_ascii=False, separators=(",", ":")), "utf-8", newline="\n")
    print("寫好", len(problems), "題")


if __name__ == "__main__":
    command = sys.argv[1]
    if command == "make":
        make(sys.argv[2], "--agy" in sys.argv)
    elif command == "check":
        sys.exit(0 if check(sys.argv[2]) else 1)
    elif command == "build":
        build()
