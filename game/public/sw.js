// 게임과 저장 데이터는 캐시하지 않고 연결이 끊긴 시작 화면만 처리한다(DEC-223: 게임 안 끊김 화면과 같은 모양, 그림 한 장만 담아 둠).
const ART = new URL('art/story/extend.webp', self.registration.scope).href;
self.addEventListener('install', event => {
  event.waitUntil(caches.open('debut-offline-1').then(c => c.add(ART)).catch(() => undefined));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (request.url === ART) { event.respondWith(fetch(request).catch(() => caches.match(ART))); return; }
  if (request.mode !== 'navigate' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(fetch(request).catch(() => new Response(`<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>데뷔만 시키고 퇴사하겠습니다</title>
<style>html,body{margin:0;height:100%}body{background:#120c24 url("${ART}") 50% 30%/cover;color:#fff;font-family:'Noto Sans KR',system-ui,sans-serif;word-break:keep-all}
body:before{content:'';position:fixed;inset:0;background:linear-gradient(#120c2450,#120c2450 42%,#120c24f4 86%)}
main{position:fixed;left:4%;right:4%;bottom:6%;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px}
h1{margin:0 0 6px;font-size:clamp(20px,4vw,38px)}p{margin:0;color:#d5c9ea}
a{display:inline-block;padding:15px 34px;border-radius:16px;font-weight:800;color:#fff;text-decoration:none;background:linear-gradient(100deg,#7142ca,#9a5cf0);box-shadow:0 0 0 1.5px #bafffc}</style>
<main><div><h1>인터넷이 끊겼어요</h1><p>인터넷 연결을 확인해 주세요.</p></div><a href="./">다시 연결하기</a></main></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  )));
});
