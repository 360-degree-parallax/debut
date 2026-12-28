// 초상화 검사: 이름이 아니라 실제 내용으로 형식 · 크기 · 투명 여부를 본다. 편집 화면과 반영기가 같이 쓴다(브라우저에서도 돌아가야 해서 node 모듈을 쓰지 않는다).
export const ART_MAX = 400_000, SIDE = [256, 2048];

/** base64 → 바이트. 깨졌으면 null */
export function bytesOf(text) { try { return /^[A-Za-z0-9+/]+={0,2}$/.test(text) ? Uint8Array.from(atob(text), (c) => c.charCodeAt(0)) : null; } catch { return null; } }
/** 그림의 실제 모습 { type, w, h, alpha } 또는 null */
export function look(b) {
  const tag = (i, t) => [...t].every((c, k) => b[i + k] === c.charCodeAt(0)), u24 = (i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16), be = (i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  if (b.length < 33) return null;
  if (b[0] === 0x89 && tag(1, 'PNG\r\n') && tag(12, 'IHDR')) {
    let clear = b[25] === 4 || b[25] === 6;
    for (let i = 8; i + 8 < b.length && !tag(i + 4, 'IDAT'); i += be(i) + 12) if (tag(i + 4, 'tRNS')) clear = true;
    return { type: 'png', w: be(16), h: be(20), alpha: clear };
  }
  if (!tag(0, 'RIFF') || !tag(8, 'WEBP')) return null;
  if (tag(12, 'VP8X')) return { type: 'webp', w: u24(24) + 1, h: u24(27) + 1, alpha: !!(b[20] & 0x10) };
  if (tag(12, 'VP8L')) return { type: 'webp', w: (u24(21) & 0x3fff) + 1, h: ((u24(22) >> 6) & 0x3fff) + 1, alpha: !!(b[24] & 0x10) };
  if (tag(12, 'VP8 ')) return { type: 'webp', w: (b[26] | (b[27] << 8)) & 0x3fff, h: (b[28] | (b[29] << 8)) & 0x3fff, alpha: false };
  return null;
}
/** 써도 되는 그림인가. 문제 한 줄 또는 null */
export function imageRule(b, ext) {
  if (b.length > ART_MAX) return `${ART_MAX / 1000}KB까지 넣을 수 있어요.`;
  const i = look(b);
  if (!i) return 'PNG나 WebP 그림이 아니에요.';
  if (ext && i.type !== ext) return `이름은 ${ext}인데 실제로는 ${i.type} 그림이에요.`;
  return Math.min(i.w, i.h) < SIDE[0] || Math.max(i.w, i.h) > SIDE[1] ? `한 변이 ${SIDE[0]}~${SIDE[1]}픽셀이어야 해요. 지금은 ${i.w}×${i.h}예요.` : null;
}

/** SHA-256(16진수). 파일 이름을 내용으로 정해, 그림을 바꾸면 늘 새 파일이 된다 */
export function sha(bytes) {
  const primes = []; for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
  const frac = (x) => ((x - Math.floor(x)) * 2 ** 32) | 0, K = primes.map((p) => frac(Math.cbrt(p))), H = primes.slice(0, 8).map((p) => frac(Math.sqrt(p))), r = (x, n) => (x >>> n) | (x << (32 - n));
  const m = new Uint8Array(((bytes.length + 72) >> 6) << 6), v = new DataView(m.buffer), w = new Int32Array(64);
  m.set(bytes); m[bytes.length] = 0x80; v.setUint32(m.length - 4, bytes.length * 8);
  for (let at = 0; at < m.length; at += 64) {
    for (let i = 0; i < 64; i++) w[i] = i < 16 ? v.getInt32(at + i * 4) : (w[i - 16] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const x = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, y = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + x) | 0; d = c; c = b; b = a; a = (x + y) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((x, i) => { H[i] = (H[i] + x) | 0; });
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
