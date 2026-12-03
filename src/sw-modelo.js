// Service worker do Senkai Heroes (o vite.config.js preenche a versão e a lista de arquivos ao montar o jogo).
// - Instala: guarda todos os arquivos do jogo no celular/computador.
// - Página (index.html): tenta a internet primeiro (para pegar atualizações) e, sem internet, usa a cópia guardada.
// - Demais arquivos: usa a cópia guardada (são da mesma versão do jogo).
// - Fontes do Google: guardadas na primeira vez que aparecem.
// - Firebase (online, conta e nuvem): sempre direto pela internet.
const VERSAO = '__VERSAO__';
const ARQUIVOS = __ARQUIVOS__;
const CACHE = 'senkai-' + VERSAO, CACHE_FONTES = 'senkai-fontes';

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('senkai-') && k !== CACHE && k !== CACHE_FONTES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    ev.respondWith(caches.open(CACHE_FONTES).then(async c => {
      const guardada = await c.match(req);
      const rede = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()).catch(() => {}); return r; }).catch(() => guardada || Response.error());
      return guardada || rede;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // o manifesto (nome, ícone, orientação do app) vem sempre da internet quando dá: o Android precisa da versão nova
  if (url.pathname.endsWith('/manifest.webmanifest')) {
    ev.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true, ignoreVary: true })));
    return;
  }
  // versão publicada do jogo: sempre da internet (é ela que diz se tem atualização nova)
  if (url.pathname.endsWith('/versao.json')) {
    ev.respondWith(fetch(req, { cache: 'no-store' }).catch(() => new Response('{}', { headers: { 'Content-Type': 'application/json' } })));
    return;
  }
  if (req.mode === 'navigate') {
    ev.respondWith(fetch(req).then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put('./', copia)); } return r; })
      .catch(() => caches.match('./', { ignoreSearch: true, ignoreVary: true }).then(r => r || caches.match('index.html', { ignoreVary: true }))));
    return;
  }
  // arquivos com a versão no nome (o código do jogo e as páginas do atlas): a cópia guardada nunca fica velha
  if (/\/index-[\w-]+\.(js|css)$|-[0-9a-f]{8}\.png$/.test(url.pathname)) {
    ev.respondWith(caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(r => r || fetch(req)));
    return;
  }
  // o resto (imagens soltas, sons, vídeo...): da internet quando dá (assim nunca mistura arte velha com código novo);
  // sem internet, ou se a internet demorar mais de 4 s, a cópia guardada
  ev.respondWith((async () => {
    const guardada = caches.match(req, { ignoreSearch: true, ignoreVary: true });
    try {
      const rede = fetch(req).then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)).catch(() => {}); } return r; });
      const lento = new Promise(ok => setTimeout(() => ok(null), 4000));
      const r = await Promise.race([rede, lento]);
      if (r) return r;
      return (await guardada) || await rede;
    } catch (e) { return (await guardada) || Response.error(); }
  })());
});

// versão nova instalada: avisa as abas abertas (no lobby, o jogo recarrega sozinho para usar tudo novo)
self.addEventListener('activate', ev => {
  ev.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage({ tipo: 'novaVersao', versao: VERSAO }))));
});
