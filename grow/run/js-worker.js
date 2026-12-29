importScripts("harness.js" + self.location.search);
self.postMessage({ ready: true });
self.onmessage = function (e) {
  self.postMessage(self.GROW_HARNESS.run(e.data.code, e.data.spec, e.data.tests));
};
