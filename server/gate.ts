// 起動パスワードとメンテナンス画面
import express from 'express';
import fs from 'fs';

const FILE = 'server/maintenance.json';

export function setupGate(app: express.Express) {
  let state = { on: false, message: '' };
  try { state = { ...state, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
  const playPw = () => process.env.YUGI_PLAY_PASSWORD || '114514810';
  const isAdmin = (pw: unknown) => !!process.env.YUGI_ADMIN_PASSWORD && pw === process.env.YUGI_ADMIN_PASSWORD;
  const json = express.json({ limit: '2kb' });
  const deny = (res: express.Response) => setTimeout(() => res.status(403).json({ ok: false }), 800);

  app.get('/api/gate', (_q, res) => { res.setHeader('Cache-Control', 'no-store'); res.json(state); });
  app.post('/api/gate/unlock', json, (req, res) => {
    if (req.body?.password !== playPw()) return void deny(res);
    res.json({ ok: true });
  });
  app.post('/api/gate/admin', json, (req, res) => {
    const b = req.body || {};
    if (!isAdmin(b.password)) return void deny(res);
    if (typeof b.on === 'boolean') {
      state = { on: b.on, message: String(b.message || '').slice(0, 100) };
      try { fs.writeFileSync(FILE, JSON.stringify(state)); } catch (e) { console.error(e); }
    }
    res.json({ ok: true, ...state });
  });
}
