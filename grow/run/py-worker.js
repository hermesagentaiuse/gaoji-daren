// Python 由 Pyodide 在瀏覽器裡執行，程式碼不會送出去。
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.29.0/full/";
importScripts(PYODIDE + "pyodide.js");
const ready = (async function () {
  const py = await loadPyodide({ indexURL: PYODIDE });
  const reply = await fetch("harness.py" + self.location.search);
  if (!reply.ok) throw new Error("harness.py " + reply.status);
  py.runPython(await reply.text());
  return py.globals.get("run_json");
})();
ready.then(function () { self.postMessage({ ready: true }); }, function (e) { self.postMessage({ broken: String(e) }); });
self.onmessage = async function (e) {
  const run = await ready;
  self.postMessage(JSON.parse(run(e.data.code, JSON.stringify(e.data.spec), JSON.stringify(e.data.tests))));
};
