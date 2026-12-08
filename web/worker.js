const proxyUrl = (u) => {
  if (typeof u === 'string' && (u.includes('mojang.com') || u.includes('minecraft.net') || u.includes('minecraftservices.com'))) {
    return 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u);
  }
  return u;
};

const _origFetch = self.fetch;
self.fetch = function(input, init) {
  if (typeof input === 'string') {
    input = proxyUrl(input);
  } else if (input && input.url) {
    const p = proxyUrl(input.url);
    if (p !== input.url) input = new Request(p, input);
  }
  return _origFetch.call(this, input, init);
};

const _origOpen = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function(method, url, ...rest) {
  return _origOpen.call(this, method, proxyUrl(url), ...rest);
};

import init, { start_mesh_worker } from "./torch-client.js";

const queued = [];

const buffer = (e) => queued.push(e);

self.onmessage = async (first) => {
  self.onmessage = buffer;
  try {
    await init({ module_or_path: first.data.module });
    start_mesh_worker(new Uint8Array(first.data.assets));
  } catch (e) {
    self.postMessage(`${e}`);
    self.onmessage = null;
    return;
  }
  const handler = self.onmessage;
  if (handler === buffer) {
    self.onmessage = null;
    queued.length = 0;
    return;
  }
  for (const e of queued) handler(e);
  queued.length = 0;
};
