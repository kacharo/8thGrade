// Reads saved answers back from GitHub, so the progress report works on devices that cannot reach GitHub.
//   GET /api/read?tree=1             -> list of every file (same shape as GitHub's git/trees API)
//   GET /api/read?path=<folder>      -> files in an answers/reports folder (download_url points back here)
//   GET /api/read?path=<file>&raw=1  -> the file itself
import { cfg, json, gh, encPath, cleanParts } from './github.js';

const READABLE = /^(?:[A-Za-z0-9_-]+\/)?(?:answers|reports)(?:\/[A-Za-z0-9_.-]+)*$/;

export async function onRequestGet({ request, env }) {
  const c = cfg(env);
  if (!c.token) return json({ ok: false, status: 503, msg: 'not configured' }, 503);
  const q = new URL(request.url).searchParams;

  if (q.get('tree')) {
    const r = await gh(c, '/git/trees/' + encodeURIComponent(c.branch) + '?recursive=1');
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return json({ ok: false, status: r.status, msg: j.message || '' }, r.status);
    return json({ tree: (j.tree || []).filter(x => x.type === 'blob').map(x => ({ path: x.path, type: x.type, size: x.size })) });
  }

  const path = String(q.get('path') || '');
  if (!cleanParts(path) || !READABLE.test(path)) return json({ ok: false, status: 400, msg: 'path not allowed' }, 400);
  const url = '/contents/' + encPath(path) + '?ref=' + encodeURIComponent(c.branch);

  if (q.get('raw')) {
    const r = await gh(c, url, { headers: { 'Accept': 'application/vnd.github.raw+json' } });
    if (!r.ok) return json({ ok: false, status: r.status }, r.status);
    const type = /\.json$/.test(path) ? 'application/json' : /\.html$/.test(path) ? 'text/html' : 'text/plain';
    return new Response(r.body, { headers: { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store' } });
  }

  const r = await gh(c, url);
  const j = await r.json().catch(() => ([]));
  if (!r.ok) return json({ ok: false, status: r.status, msg: j.message || '' }, r.status);
  const list = (Array.isArray(j) ? j : [j]).map(f => ({
    name: f.name, path: f.path, type: f.type, size: f.size,
    download_url: '/api/read?raw=1&path=' + encodeURIComponent(f.path)
  }));
  return json(list);
}
