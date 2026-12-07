/* Ápex · service worker: la app abre sin internet.
   - Archivos propios (HTML, CSS, JS): primero la red (para recibir cambios al instante), si falla, la copia guardada.
   - Librerías y fuentes de CDN (con versión fija): copia guardada primero y se renueva en segundo plano.
   - Supabase (datos y acceso) nunca pasa por aquí: lo maneja la app con su propia cola. */
const V = 'apex-v86';
const CORE = ['./', 'index.html', 'css/app.css', 'css/ios.css', 'css/hoy.css', 'css/tabata.css', 'css/recepcion.css', 'css/panel2.css', 'css/login.css', 'css/mascota.css', 'css/mascota2.css', 'css/adherencia2.css', 'css/tema.css', 'css/ficha2.css', 'css/cuenta2.css', 'css/macro.css', 'fonts/Geist_400Regular.woff2', 'fonts/Geist_500Medium.woff2', 'fonts/Geist_600SemiBold.woff2', 'fonts/Geist_700Bold.woff2', 'fonts/GeistMono_400Regular.woff2', 'fonts/GeistMono_500Medium.woff2', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/favicon-32.png',
  'js/datos.js', 'js/banco.js', 'js/plan.js', 'js/modulos.js', 'js/bienestar.js', 'js/vistas.js', 'js/lumbar.js', 'js/rutinas.js', 'js/rehabdep.js', 'js/hombro.js', 'js/tobillo.js', 'js/servidor.js',
  'js/fase1.js', 'js/revision.js', 'js/bancoui.js', 'js/exportar.js', 'js/vivo.js', 'js/chequeo.js', 'js/panel.js', 'js/push.js', 'js/offline.js', 'js/movil.js', 'js/hoy.js', 'js/adherencia.js', 'js/portal.js', 'js/frases.js', 'js/portada.js', 'js/acceso.js', 'js/tabata.js', 'js/recepcion.js', 'js/evaluacion.js', 'js/mascota.js', 'js/deportes.js', 'js/panel2.js', 'js/editor.js', 'js/mascota2.js', 'js/panel3.js', 'js/adherencia2.js', 'js/consentimiento.js', 'js/ajustes.js', 'js/fisios.js', 'js/domicilio.js', 'js/pdfapex.js', 'js/casa.js', 'js/racha.js', 'js/sincro.js', 'js/acceso2.js', 'js/invitacion.js', 'js/seguimiento.js', 'js/editor2.js', 'js/avances.js', 'js/sinred.js', 'js/atras.js', 'js/inicio.js', 'js/ficha2.js', 'js/macro.js', 'js/cambiocuenta.js', 'js/guia.js', 'js/quieta.js', 'js/intermitente.js'];
// El PDF ya no se carga al abrir la app: se guarda en segundo plano para que funcione sin internet.
const PDF_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const CDN = /^(https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com))\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => { c.add(PDF_LIB).catch(() => null); return Promise.all(CORE.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => null))); }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function timeout(p, ms){ return new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, err => { clearTimeout(t); rej(err); }); }); }
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (/supabase\.co$/.test(url.hostname)) return;
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const cache = await caches.open(V);
      try {
        const res = await timeout(req.mode === 'navigate' ? fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}) : fetch(req, {cache: 'no-cache'}), 4000);   // siempre revalida: los cambios llegan al abrir
        if (res && res.ok) cache.put(req.mode === 'navigate' ? 'index.html' : req, res.clone());
        return res;
      } catch (err) {
        const hit = await cache.match(req.mode === 'navigate' ? 'index.html' : req, {ignoreSearch: true});
        return hit || (req.mode === 'navigate' ? cache.match('./') : Response.error());
      }
    })());
    return;
  }
  if (CDN.test(req.url)) {
    e.respondWith((async () => {
      const cache = await caches.open(V), hit = await cache.match(req);
      const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; }).catch(() => null);
      return hit || (await net) || Response.error();
    })());
  }
});

/* Notificaciones push */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {body: e.data && e.data.text()}; }
  e.waitUntil(self.registration.showNotification(d.title || 'Ápex', {
    body: d.body || '', tag: d.tag, renotify: !!d.tag, icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png',
    data: {url: d.url || self.registration.scope}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil((async () => {
    const all = await clients.matchAll({type: 'window', includeUncontrolled: true});
    const c = all.find(w => w.url.startsWith(self.registration.scope));
    if (c) { await c.focus(); if (url !== c.url) c.navigate(url).catch(() => {}); return; }
    return clients.openWindow(url);
  })());
});
