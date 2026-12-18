// Validates Cloudflare Access application assertions server-side on every route.
// https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
const cache = new Map();
const decoder = new TextDecoder('utf-8', { fatal: true });
const part = s => {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error('invalid token encoding');
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
};
const obj = s => JSON.parse(decoder.decode(part(s)));

async function signingKey(issuer, kid, fetcher) {
  let entry = cache.get(issuer);
  const now = Date.now();
  const valid = entry && entry.until > now;
  const has = valid && entry.keys.some(k => k.kid === kid);
  // Permit key rotation without making attacker-supplied random kids a
  // network-amplification path. Only the configured Access hostname is used.
  if (!valid || (!has && now - entry.fetched >= 60_000)) {
    const r = await fetcher(issuer + '/cdn-cgi/access/certs', {
      redirect:'error', headers:{ Accept:'application/json' }, signal:AbortSignal.timeout(3_000),
    });
    if (!r.ok) throw new Error('key discovery unavailable');
    const jwks = await r.json();
    if (!Array.isArray(jwks.keys) || jwks.keys.length > 24) throw new Error('invalid key set');
    entry = { keys:jwks.keys.filter(k => k.kty === 'RSA' && typeof k.kid === 'string'
      && (k.alg == null || k.alg === 'RS256') && (k.use == null || k.use === 'sig')), until:now + 15 * 60_000, fetched:now };
    cache.set(issuer, entry);
  }
  const key = entry?.keys.find(k => k.kid === kid);
  if (!key) throw new Error('unknown key');
  return crypto.subtle.importKey('jwk', key, { name:'RSASSA-PKCS1-v1_5', hash:'SHA-256' }, false, ['verify']);
}

export async function authorize(request, env, fetcher = fetch, now = Date.now() / 1000) {
  const issuer = String(env.ACCESS_ISSUER ?? '').trim().replace(/\/$/, '');
  const audience = String(env.ACCESS_AUDIENCE ?? '').trim();
  const allowed = String(env.ACCESS_OWNER_EMAILS ?? '').toLowerCase().split(',')
    .map(s => s.trim()).filter(s => /^[^@\s,]+@[^@\s,]+\.[^@\s,]+$/.test(s));
  // Nothing begins with permissive defaults; previews need the same gate.
  if (!/^https:\/\/[a-z0-9][a-z0-9-]*\.cloudflareaccess\.com$/.test(issuer)
    || !/^[a-zA-Z0-9_-]{12,128}$/.test(audience) || !allowed.length) return {ok:false,status:503};
  const token = request.headers.get('Cf-Access-Jwt-Assertion') ?? '';
  if (!token || token.length > 12_000) return {ok:false,status:401};
  try {
    const fields = token.split('.');
    if (fields.length !== 3) return {ok:false,status:401};
    const [h, p, s] = fields;
    const head = obj(h); const claim = obj(p);
    if (head?.alg !== 'RS256' || !/^[\w.-]{1,150}$/.test(head?.kid ?? '')
      || head?.crit != null || claim?.iss !== issuer
      || !(Array.isArray(claim.aud) ? claim.aud.includes(audience) : claim.aud === audience)
      || typeof claim.exp !== 'number' || claim.exp <= now
      || typeof claim.iat !== 'number' || claim.iat > now + 30
      || (claim.nbf != null && (typeof claim.nbf !== 'number' || claim.nbf > now + 30))
      || typeof claim.sub !== 'string' || !claim.sub) return {ok:false,status:401};
    const email = typeof claim.email === 'string' ? claim.email.toLowerCase() : '';
    if (!allowed.includes(email)) return {ok:false,status:403};
    const key = await signingKey(issuer, head.kid, fetcher);
    const good = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, part(s), new TextEncoder().encode(h + '.' + p));
    return good ? {ok:true} : {ok:false,status:401};
  } catch {
    return {ok:false,status:401};
  }
}
