const REQUEST_MAX = 8192;
const MAX_PER_MINUTE = 60;
const PAGE_IDS = new Set([
  'home', 'link', 'pulse', 'post', 'team', 'store', 'notebook', 'onboarding', 'save-recovery',
  'weekly-planner', 'weekend', 'evaluation', 'visual-novel', 'menu', 'settings', 'call', 'overlay',
]);
const CATEGORIES = new Set(['layout', 'interaction', 'navigation', 'writing', 'media', 'progression', 'performance', 'accessibility', 'other']);
const ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const KEY = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,47}$/;
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
function allowed(origin, csv) {
  if (typeof origin !== 'string' || typeof csv !== 'string') return false;
  try {
    const url = new URL(origin);
    return origin === url.origin
      && (url.protocol === 'https:' || (url.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)))
      && csv.split(',').some(value => value.trim() === origin);
  } catch { return false; }
}
function json(status, payload, origin, extra = {}) {
  return new Response(payload === null ? null : JSON.stringify(payload), { status, headers: {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'Vary': 'Origin',
    ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}), ...extra,
  } });
}
const keys = (o, allow) => !!o && typeof o === 'object' && !Array.isArray(o) &&
  Object.keys(o).length === allow.length && allow.every(k => Object.hasOwn(o, k));
const dim = n => Number.isInteger(n) && n >= 1 && n <= 16384;
const measure = m => keys(m, ['width', 'height']) && dim(m.width) && dim(m.height);
const nullableKey = n => n === null || (typeof n === 'string' && KEY.test(n));

export function validReport(x) {
  if (!keys(x, ['reportId', 'message', 'category', 'page', 'scene', 'device', 'screen', 'viewport', 'gameViewport', 'orientation', 'dpr', 'build'])) return false;
  const d = x.device;
  return typeof x.reportId === 'string' && ID.test(x.reportId)
    && typeof x.message === 'string' && x.message.length >= 1 && x.message.length <= 1000 && x.message.trim() === x.message && !CONTROL.test(x.message)
    && CATEGORIES.has(x.category) && PAGE_IDS.has(x.page) && nullableKey(x.scene) && nullableKey(x.build)
    && keys(d, ['model', 'source'])
    && ((d.source === 'unavailable' && d.model === null) || (['browser', 'manual'].includes(d.source)
       && typeof d.model === 'string' && d.model.length >= 1 && d.model.length <= 64 && d.model.trim() === d.model && !/[\u0000-\u001f\u007f]/.test(d.model)))
    && measure(x.screen) && measure(x.viewport) && measure(x.gameViewport)
    && x.orientation === (x.viewport.width >= x.viewport.height ? 'landscape' : 'portrait')
    && typeof x.dpr === 'number' && Number.isFinite(x.dpr) && x.dpr >= .25 && x.dpr <= 16;
}

async function readBounded(request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const parts = [];
  let bytes = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > REQUEST_MAX) { await reader.cancel(); return 'oversize'; }
      parts.push(value);
    }
    const all = new Uint8Array(bytes);
    let offset = 0;
    for (const p of parts) { all.set(p, offset); offset += p.byteLength; }
    try { return JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(all)); } catch { return null; }
  } catch { return null; }
  finally { reader.releaseLock(); }
}

const INSERT = `INSERT INTO feedback_reports
  (id,created_at,body,category,page,scene,model,model_source,screen_width,screen_height,
   viewport_width,viewport_height,game_width,game_height,orientation,dpr,build)
  SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?
  WHERE (SELECT COUNT(*) FROM feedback_reports WHERE created_at > ?) < ?
  ON CONFLICT(id) DO NOTHING`;
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/reports') return json(404, { error: 'not_found' });
    const origin = request.headers.get('Origin');
    if (!allowed(origin, env.FEEDBACK_ORIGINS)) return json(403, { error: 'origin' });
    if (request.method === 'OPTIONS') {
      if (request.headers.get('Access-Control-Request-Method') !== 'POST') return json(405, { error: 'method' }, origin);
      return json(204, null, origin, {'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'});
    }
    if (request.method !== 'POST') return json(405, { error: 'method' }, origin, {Allow:'POST, OPTIONS'});
    if (!env.FEEDBACK_DB) return json(503, { error: 'not_configured' }, origin);
    if (!/^application\/json(?:\s*;.*)?$/i.test(request.headers.get('Content-Type') ?? '')) return json(415, { error: 'content_type' }, origin);
    if (Number(request.headers.get('Content-Length') ?? 0) > REQUEST_MAX) return json(413, { error: 'too_large' }, origin);
    const r = await readBounded(request);
    if (r === 'oversize') return json(413, { error: 'too_large' }, origin);
    if (!validReport(r)) return json(400, { error: 'invalid' }, origin);
    try {
      const now = Date.now();
      const result = await env.FEEDBACK_DB.prepare(INSERT).bind(
        r.reportId,now,r.message,r.category,r.page,r.scene,r.device.model,r.device.source,r.screen.width,r.screen.height,
        r.viewport.width,r.viewport.height,r.gameViewport.width,r.gameViewport.height,r.orientation,r.dpr,r.build,
        now-60_000,MAX_PER_MINUTE).run();
      if (result.success !== true) return json(503, { error: 'unconfirmed' }, origin);
      if (result.meta.changes > 0 || await env.FEEDBACK_DB.prepare('SELECT id FROM feedback_reports WHERE id = ?').bind(r.reportId).first('id')) {
        return json(result.meta.changes > 0 ? 201 : 200, {accepted:true,id:r.reportId}, origin);
      }
      return json(429, { error: 'try_later' }, origin, {'Retry-After':'60'});
    } catch {
      // Never log feedback bodies, device metadata, IP, or request headers.
      return json(503, { error: 'unconfirmed' }, origin);
    }
  },
};
