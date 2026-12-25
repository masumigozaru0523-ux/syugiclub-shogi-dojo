/* ======================================================================
   圧縮して置いてある素材（xxx.glb.gz など）を、もとの名前（xxx.glb）で配る
   ・アップロードの大きさ（250MB まで）におさめるため、3D モデル・着せ替え・地図のデータは .gz だけを置く
   ・中身はもとのファイルとまったく同じ。ブラウザが受け取る時に自動で開く（通信量も減る）
   ・もとの名前のファイルがあれば、そちらを優先する（新しい素材をそのまま置いても動く）
   ====================================================================== */
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import type { IncomingMessage, ServerResponse } from 'http';

const TYPES: Record<string, string> = { '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.json': 'application/json; charset=utf-8' };

export function packed(root: string) {
  const base = path.resolve(root);
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    let rel: string; try { rel = decodeURIComponent(String(req.url || '').split(/[?#]/)[0]); } catch { return next(); }
    const type = TYPES[path.extname(rel).toLowerCase()]; if (!type || rel.includes('\0')) return next();
    const file = path.resolve(base, '.' + rel); if (!file.startsWith(base + path.sep) || fs.existsSync(file)) return next();
    let st: fs.Stats; try { st = fs.statSync(file + '.gz'); } catch { return next(); }
    const etag = 'W/"pk-' + st.size.toString(36) + '-' + Math.floor(st.mtimeMs).toString(36) + '"';
    res.setHeader('Vary', 'Accept-Encoding'); res.setHeader('ETag', etag); res.setHeader('Cache-Control', 'public, max-age=3600');
    if (req.headers['if-none-match'] === etag) { res.statusCode = 304; res.end(); return; }
    res.statusCode = 200; res.setHeader('Content-Type', type);
    const gz = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    if (gz) { res.setHeader('Content-Encoding', 'gzip'); res.setHeader('Content-Length', String(st.size)); }
    if (req.method === 'HEAD') { res.end(); return; }
    const src = fs.createReadStream(file + '.gz'), out = gz ? src : src.pipe(zlib.createGunzip());
    const bad = (e: unknown) => { console.error('packed', rel, e); res.destroy(); };
    src.on('error', bad); if (out !== src) out.on('error', bad); res.on('close', () => src.destroy()); out.pipe(res);
  };
}
