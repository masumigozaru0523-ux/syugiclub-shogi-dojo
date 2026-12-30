import express from 'express';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import zlib from 'zlib';
import { WebSocketServer } from 'ws';
import { setupGameWebSocket } from './server/gameServer.ts';
import { packed } from './server/packed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');   // 使っている部品の名前を外に出さない
app.use((_req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin'); next(); });
const server = createServer(app);
/* 大きいメッセージ（対戦の状態など）だけ圧縮して送る。1 通は 2MB まで */
const wss = new WebSocketServer({ noServer: true, maxPayload: 2 * 1024 * 1024, perMessageDeflate: { threshold: 3000, serverNoContextTakeover: true, clientNoContextTakeover: true, concurrencyLimit: 8, zlibDeflateOptions: { level: 3, memLevel: 7 } } });
/* 1 か所の思わぬエラーで、対戦中の全員が切れないようにする */
process.on('uncaughtException', e => { console.error('uncaughtException', e); if ((e as any).syscall === 'listen') process.exit(1); });
process.on('unhandledRejection', e => console.error('unhandledRejection', e));
setupGameWebSocket(wss);

server.on('upgrade', (req, socket, head) => {
  try {
    const pathname = new URL(req.url || '', `http://${req.headers.host}`).pathname;
    socket.on('error', () => {});
    /* 通信の入口は /ws だけ。ほかはすぐ閉じる（開いたまま残さない）。つながりすぎたときは新しい人を待たせる */
    if (pathname !== '/ws' || wss.clients.size >= 500) { socket.end('HTTP/1.1 ' + (pathname === '/ws' ? '503 Service Unavailable' : '404 Not Found') + '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n'); return; }
    {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  } catch (err) {
    console.error('Server upgrade error:', err); try { socket.destroy(); } catch {}
  }
});

const isProd = process.env.NODE_ENV === 'production';
const PORT = process.env.PORT || 3000;
/* 生きているかの確認用（どの台のサーバーにつながっているかも分かる）。Cloud Run では /healthz が外から見えないので /api/health も */
const BOOT = Math.random().toString(36).slice(2, 8), T0 = Date.now();
app.get(['/healthz', '/api/health'], (_req, res) => { res.json({ ok: true, id: BOOT, up: Math.round((Date.now() - T0) / 1000), ws: wss.clients.size, mem: Math.round(process.memoryUsage().rss / 1048576) }); });

const DIST = path.resolve(__dirname, 'dist');
const PUBLIC = path.resolve(__dirname, 'public');

/* 圧縮して置いてある 3D モデルなど（.gz）を、もとの名前で配る */
if (isProd) app.use(packed(DIST));
app.use(packed(PUBLIC));

if (!isProd) {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
      hmr: false,
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  /* 読み込みを軽く：画面(html)・3Dモデル(glb/vrm)は圧縮して送る（初回に作ってメモリに置く）。
     音楽・動画・写真はもともと圧縮済みなのでそのまま。素材は1時間ブラウザに置いておける */
  const GZ_TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.svg': 'image/svg+xml' };
  const gzCache = new Map<string, { gz: Buffer; type: string; etag: string; mtime: number }>();
  const resolveAsset = (rel: string): string | null => {
    for (const root of [DIST, PUBLIC]) {
      const candidate = path.resolve(root, '.' + rel);
      if (!candidate.startsWith(root + path.sep)) continue;
      try {
        if (fs.statSync(candidate).isFile()) return candidate;
      } catch {}
    }
    return null;
  };
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (!/\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) return next();
    let rel: string;
    try { rel = decodeURIComponent(req.path); } catch { return next(); }
    if (rel === '/' || !path.extname(rel)) rel = '/index.html';
    const ext = path.extname(rel).toLowerCase(), type = GZ_TYPES[ext]; if (!type) return next();
    const file = resolveAsset(rel); if (!file) return next();
    let st: fs.Stats; try { st = fs.statSync(file); } catch { return next(); }
    if (!st.isFile()) return next();
    let c = gzCache.get(file);
    if (!c || c.mtime !== st.mtimeMs) { const gz = zlib.gzipSync(fs.readFileSync(file), { level: 9 }); c = { gz, type, etag: 'W/"gz-' + st.size.toString(36) + '-' + Math.floor(st.mtimeMs).toString(36) + '"', mtime: st.mtimeMs }; gzCache.set(file, c); }
    res.setHeader('Vary', 'Accept-Encoding'); res.setHeader('ETag', c.etag);
    res.setHeader('Cache-Control', ext === '.html' ? 'no-cache' : 'public, max-age=3600');
    if (req.headers['if-none-match'] === c.etag) { res.status(304).end(); return; }
    res.setHeader('Content-Type', c.type); res.setHeader('Content-Encoding', 'gzip'); res.setHeader('Content-Length', String(c.gz.length));
    if (req.method === 'HEAD') { res.end(); return; }
    res.end(c.gz);
  });
  const staticOpts = { maxAge: '1h', setHeaders: (res: express.Response, p: string) => { if (p.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache'); if (p.endsWith('.sjz')) { res.setHeader('Content-Type', 'application/octet-stream'); res.setHeader('Content-Encoding', 'gzip'); } } };   /* .sjz は展望台の街のデータ（圧縮ずみ） */
  app.use(express.static(DIST, staticOpts));
  app.use(express.static(PUBLIC, staticOpts));
  app.get('*', (req, res) => {
    /* 素材が見つからないときにページを返すと、原因がわからないまま 3D が消えるので、はっきり 404 にする */
    if (/\.[a-z0-9]{1,8}$/i.test(req.path) || /^\/(\.|server\/)/.test(req.path)) { res.status(404).type('text/plain').send('not found'); return; }
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.resolve(DIST, 'index.html'));
  });
}

server.keepAliveTimeout = 75000; server.headersTimeout = 80000;
server.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
