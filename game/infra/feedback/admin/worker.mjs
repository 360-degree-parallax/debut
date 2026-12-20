import { authorize } from './access.mjs';
import { pages, pageById, categories, statusGroups, statuses, routeFilter, reportRoute } from './map.mjs';
import { INDEX, CSS, JS } from './ui.mjs';

const common = {
  'Cache-Control':'private, no-store, max-age=0',
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Referrer-Policy':'no-referrer',
  'Permissions-Policy':'geolocation=(), camera=(), microphone=()',
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
  'X-Robots-Tag':'noindex, nofollow, noarchive',
};
const uid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const reply = (v, status = 200, type = 'application/json; charset=utf-8') =>
  new Response(type.startsWith('application/json') ? JSON.stringify(v) : v,
    {status, headers:{ ...common, 'Content-Type':type }});
const notFound = () => reply({error:'not_found'},404);
const fail = (error,status = 400) => reply({error},status);
const sqlSlots = a => a.map(() => '?').join(',');
const scopedStatuses = Object.fromEntries(statusGroups.map(g => [g.id,g.statuses.map(x => x.id)]));
const selection = `id, created_at, body, category, operator_category, operator_detail, page, scene,
  model, model_source, screen_width, screen_height, viewport_width, viewport_height, game_width, game_height,
  orientation, dpr, build, status, resolved_at, workflow_version, duplicate_of, screenshot IS NOT NULL AS has_capture`;
const enrich = row => ({...row, route:reportRoute(row.page,row.scene)});

function queryParams(url) {
  const p = url.searchParams;
  const group = p.get('group') ?? 'unresolved', status = p.get('status') ?? '';
  const category = p.get('category') ?? '', node = p.get('node') ?? '', detail = p.get('detail') ?? '';
  const search = (p.get('q') ?? '').trim();
  const offset = Number(p.get('offset') ?? 0), limit = 30;
  if (!Object.hasOwn(scopedStatuses, group) || (status && !scopedStatuses[group].includes(status))
    || (category && !categories.some(c => c.id === category))
    || (detail && !categories.find(c => c.id === category)?.details.some(d => d.id === detail))
    || (node && !pageById.has(node)) || search.length > 120
    || !Number.isInteger(offset) || offset < 0 || offset > 99_000) return null;
  return {group,status,category,node,detail,search,offset,limit};
}
async function list(url, db) {
  const opts = queryParams(url); if (!opts) return fail('invalid_filter');
  const subset = opts.status ? [opts.status] : scopedStatuses[opts.group];
  const args = [...subset], clauses = [`status IN (${sqlSlots(subset)})`];
  if (opts.category) {
    args.push(opts.category); clauses.push('COALESCE(operator_category, category) = ?');
  }
  if (opts.detail) {
    args.push(opts.detail); clauses.push('operator_detail = ?');
  }
  if (opts.search) {
    const needle = '%' + opts.search.replace(/[\\%_]/g,m=>'\\'+m) + '%';
    args.push(needle,needle,needle);
    clauses.push("(body LIKE ? ESCAPE '\\' OR id LIKE ? ESCAPE '\\' OR model LIKE ? ESCAPE '\\')");
  }
  const scope = clauses.join(' AND ');
  const scopeArgs = [...args];
  if (opts.node) {
    const route = routeFilter(opts.node);
    if (route.pages) { clauses.push(`page IN (${sqlSlots(route.pages)})`); args.push(...route.pages); }
    else {
      clauses.push('(' + route.pairs.map(()=>'(page = ? AND scene = ?)').join(' OR ') + ')');
      args.push(...route.pairs.flatMap(({page,scene})=>[page,scene]));
    }
  }
  const filter = clauses.join(' AND ');
  const [result, total, totals, mapCounts] = await db.batch([
    db.prepare(`SELECT ${selection} FROM feedback_reports WHERE ${filter} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
      .bind(...args,opts.limit,opts.offset),
    db.prepare(`SELECT COUNT(*) AS n FROM feedback_reports WHERE ${filter}`).bind(...args),
    db.prepare('SELECT status, COUNT(*) AS n FROM feedback_reports GROUP BY status'),
    db.prepare(`SELECT page, scene, COUNT(*) AS n FROM feedback_reports WHERE ${scope} GROUP BY page, scene`).bind(...scopeArgs),
  ]);
  const counts = {};
  for (const row of mapCounts.results ?? []) {
    let id = reportRoute(row.page,row.scene).id;
    while (id) { counts[id] = (counts[id] ?? 0) + row.n; id = pageById.get(id)?.parent; }
  }
  const number = total.results?.[0]?.n ?? 0;
  return reply({items:(result.results ?? []).map(enrich), total:number, offset:opts.offset,
    limit:opts.limit, statusCounts:Object.fromEntries((totals.results ?? []).map(s=>[s.status,s.n])),
    pageCounts:counts});
}

async function limitedObject(request) {
  if (!/^application\/json(?:;.*)?$/i.test(request.headers.get('Content-Type') ?? '')) return null;
  const reader = request.body?.getReader(); if (!reader) return null;
  const chunks = []; let bytes = 0;
  while (true) {
    const {done,value} = await reader.read(); if (done) break;
    bytes += value.length; if (bytes > 2048) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const raw = new Uint8Array(bytes); let offset = 0;
  chunks.forEach(v=>{raw.set(v,offset);offset+=v.length});
  try {
    const parsed = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch { return null; }
}

async function update(request, db, id) {
  // Access protects who may reach this Worker; require same-origin browser
  // mutation as a separate guard, and never service CORS on admin routes.
  if (request.headers.get('Origin') !== new URL(request.url).origin
    || (request.headers.get('Sec-Fetch-Site') != null && request.headers.get('Sec-Fetch-Site') !== 'same-origin')) {
    return fail('wrong_origin',403);
  }
  const v = await limitedObject(request);
  if (!v || Object.keys(v).some(k => !['version','status','category','detail','duplicateOf'].includes(k))
    || !Number.isSafeInteger(v.version) || v.version < 0 || v.version >= 2 ** 52) return fail('invalid_update');
  const outcome = statuses.find(s=>s.id===v.status);
  const category = v.category == null ? null : categories.find(c=>c.id===v.category);
  if (!outcome || (v.category != null && !category)
    || (v.detail != null && !category?.details.some(d=>d.id===v.detail))) return fail('invalid_update');
  const duplicate = v.duplicateOf ?? null;
  if ((v.status === 'duplicate' && (!uid.test(typeof duplicate === 'string' ? duplicate : '') || duplicate === id))
    || (v.status !== 'duplicate' && duplicate != null)) return fail('invalid_duplicate');
  const resolvedAt=outcome.group==='resolved' ? Date.now() : null;
  const statement = db.prepare(`UPDATE feedback_reports SET
      status = ?, operator_category = ?, operator_detail = ?,
      resolved_at = CASE WHEN status = ? THEN resolved_at ELSE ? END,
      duplicate_of = ?, workflow_version = workflow_version + 1
    WHERE id = ? AND workflow_version = ?
      AND (? IS NULL OR EXISTS (SELECT 1 FROM feedback_reports WHERE id = ? AND status <> 'duplicate'))
      AND (? <> 'duplicate' OR NOT EXISTS (SELECT 1 FROM feedback_reports WHERE duplicate_of = ?))
    RETURNING ${selection}`).bind(v.status,category?.id??null,v.detail??null,v.status,resolvedAt,duplicate,
      id,v.version,duplicate,duplicate,v.status,id);
  const next = await statement.first();
  if (next) return reply({item:enrich(next)});
  const current = await db.prepare('SELECT workflow_version FROM feedback_reports WHERE id = ?').bind(id).first();
  if (!current) return notFound();
  if (current.workflow_version !== v.version) return fail('stale_version',409);
  return fail('invalid_duplicate',409);
}

// Exported handler for local synthetic tests. Production supplies no auth override.
export async function handleFeedbackAdmin(request, env, fetcher = fetch) {
  const auth = await authorize(request,env,fetcher);
  if (!auth.ok) return fail(auth.status===503?'not_configured':'access_denied',auth.status);
  const url = new URL(request.url), method = request.method, path = url.pathname;
  if (method === 'GET' && (path === '/' || path === '/admin' || path === '/admin/')) return reply(INDEX,200,'text/html; charset=utf-8');
  if (method === 'GET' && (path === '/app.js' || path === '/admin/app.js')) return reply(JS,200,'application/javascript; charset=utf-8');
  if (method === 'GET' && (path === '/styles.css' || path === '/admin/styles.css')) return reply(CSS,200,'text/css; charset=utf-8');
  const api = path.replace(/^\/admin\//,'/');
  if (method === 'GET' && api === '/api/index') return reply({pages,categories,statusGroups});
  if (!env.FEEDBACK_DB) return fail('not_configured',503);
  try {
    if (method === 'GET' && api === '/api/reports') return await list(url,env.FEEDBACK_DB);
    const image = api.match(/^\/api\/reports\/([^/]+)\/image$/);
    if (method === 'GET' && image && uid.test(image[1])) {
      const data = await env.FEEDBACK_DB.prepare('SELECT screenshot FROM feedback_reports WHERE id = ?').bind(image[1]).first('screenshot');
      if (!data) return notFound();
      const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      return reply(bytes,200,'image/webp');
    }
    const id = api.startsWith('/api/reports/') ? api.slice('/api/reports/'.length) : '';
    if (!uid.test(id)) return notFound();
    if (method === 'PATCH') return await update(request,env.FEEDBACK_DB,id);
    if (method !== 'GET') return notFound();
    const row = await env.FEEDBACK_DB.prepare(`SELECT ${selection} FROM feedback_reports WHERE id = ?`).bind(id).first();
    return row ? reply({item:enrich(row)}) : notFound();
  } catch {
    // Do not serialize database errors or report content.
    return fail('storage_unavailable',503);
  }
}
export default {fetch(request,env) {return handleFeedbackAdmin(request,env)}};
