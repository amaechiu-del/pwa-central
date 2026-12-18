// DPAS: only explicitly listed public immutable assets; all other requests use network.
export function createPublicCacheWorker({appId,version,assets}={}) {
  for(const value of [appId,version]) if(typeof value!=="string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(value)) throw new Error("Invalid cache identity");
  if(!Array.isArray(assets) || !assets.length || assets.length>500) throw new Error("Invalid asset list");
  const paths=[...new Set(assets)];
  for(const path of paths) {
    if(typeof path!=="string" || !/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-f0-9]{8,64}\.(?:js|css|png|webp|woff2|svg)$/.test(path)) throw new Error("Expected hashed public asset path");
    if(/\/(?:api|auth|admin|account|checkout|pay|private)(?:\/|\.)/i.test(path)) throw new Error("Sensitive path");
  }
  return `const CACHE = ${JSON.stringify("domislink:"+appId+":"+version)};
const ASSETS = new Set(${JSON.stringify(paths)});
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const path of ASSETS) {
      const response = await fetch(path, {credentials:"omit",redirect:"error",cache:"reload"});
      const policy = response.headers.get("Cache-Control") || "";
      if (!response.ok || !/\\bpublic\\b/i.test(policy) || /\\b(?:private|no-store|no-cache)\\b/i.test(policy) || /text\\/html/i.test(response.headers.get("Content-Type") || "")) throw new Error("Asset not explicitly public: "+path);
      await cache.put(path,response);
    }
  })());
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || event.request.headers.has("Authorization") || url.origin !== self.location.origin || url.search || !ASSETS.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(url.pathname) || fetch(event.request);
  })());
});
`;
}
