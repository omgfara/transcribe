/* Fara Transcribe: servisni radnik koji uključuje višenitni rad (SharedArrayBuffer) na GitHub Pages.
   Dodaje zaglavlja Cross-Origin-Opener-Policy i Cross-Origin-Embedder-Policy svim odgovorima.
   Ako išta pođe po zlu, otvori stranicu s ?nocoi na kraju adrese pa ukloni ovaj fajl. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.cache === "only-if-cached" && r.mode !== "same-origin") return;
  e.respondWith(
    fetch(r).then(res => {
      if (res.status === 0 || res.type === "opaque") return res;
      const h = new Headers(res.headers);
      h.set("Cross-Origin-Embedder-Policy", "credentialless");
      h.set("Cross-Origin-Opener-Policy", "same-origin");
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
    }).catch(() => Response.error())
  );
});
