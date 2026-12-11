// POST /api/save  {path, text}  -> adds one file to the repository (never overwrites).
// GET  /api/save                -> checks the connection (used by "Test connection" in Parent settings).
// Only answer and report files can be written:
//   <folder>/answers/<activity>/<file>.txt|.html|.json
//   <folder>/reports/<file>.html      (and the same without <folder>)
import { cfg, json, gh, encPath, cleanParts } from './github.js';

const WRITABLE = [
  /^(?:[A-Za-z0-9_-]+\/)?answers\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\.(?:txt|html|json)$/,
  /^(?:[A-Za-z0-9_-]+\/)?reports\/[A-Za-z0-9_.-]+\.html$/
];
const MAX_CHARS = 1500000;

function b64(text) {
  const bytes = new TextEncoder().encode(text);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function onRequestPost({ request, env }) {
  const c = cfg(env);
  if (!c.token) return json({ ok: false, status: 503, msg: 'not configured' }, 503);

  // Only pages on this same website may save.
  const origin = request.headers.get('Origin');
  if (!origin || new URL(origin).host !== new URL(request.url).host) return json({ ok: false, status: 403, msg: 'wrong origin' }, 403);

  let body;
  try { body = await request.json(); } catch (e) { return json({ ok: false, status: 400, msg: 'bad request' }, 400); }
  const path = String(body && body.path || '');
  const text = body && typeof body.text === 'string' ? body.text : null;
  if (!cleanParts(path) || !WRITABLE.some(r => r.test(path))) return json({ ok: false, status: 400, msg: 'file name not allowed' }, 400);
  if (text === null || text.length > MAX_CHARS) return json({ ok: false, status: 400, msg: 'missing or too large' }, 400);

  const isReport = /\/?reports\//.test(path) && !/answers\//.test(path);
  const r = await gh(c, '/contents/' + encPath(path), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: (isReport ? 'Add report: ' : 'Add answers: ') + path, content: b64(text), branch: c.branch })
  });
  if (r.status === 200 || r.status === 201 || r.status === 422) return json({ ok: true });   // 422 = that file is already there
  const j = await r.json().catch(() => ({}));
  return json({ ok: false, status: r.status, msg: j.message || '' }, 502);
}

export async function onRequestGet({ env }) {
  const c = cfg(env);
  if (!c.token) return json({ ok: false, status: 503, msg: 'not configured' });
  const r = await gh(c, '');
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return json({ ok: false, status: r.status, msg: j.message || '' });
  return json({ ok: true, owner: c.owner, repo: c.repo, branch: c.branch, priv: j.private, push: j.permissions ? j.permissions.push : undefined });
}
