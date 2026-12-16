// 게임과 저장 데이터는 캐시하지 않고 연결이 끊긴 시작 화면만 처리한다.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(fetch(request).catch(() => new Response(`<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>데뷔만 시키고 퇴사하겠습니다</title>
<style>body{background:#0a0a0a;color:white;font:16px system-ui;text-align:center;margin:20vh auto}a{display:inline-block;padding:12px 24px;background:#36235d;color:white;border-radius:12px}</style>
<h1>데뷔만 시키고 퇴사하겠습니다</h1><p>인터넷 연결을 확인해 주세요.</p><a href="./">다시 시도</a></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  )));
});
