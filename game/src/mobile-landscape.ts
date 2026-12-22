import { githubFeedback, reportEndpoint } from './feedback';
import { FEEDBACK_CHANNEL, FEEDBACK_SPOT, feedbackPosition, readFeedbackSpot, FEEDBACK_TAP, feedbackKeyboardBox, FEEDBACK_TAB } from './feedback-rail';

// 같은 게임 문서를 유지해야 회전 도중 대사·입력·저장 타이머가 다시 시작되지 않는다.
// 터치 기기의 내부 뷰포트는 항상 가로이므로 CSS 미디어 쿼리, innerWidth, 터치 좌표가 일치한다.
// iOS 홈 화면 웹 앱이 가로로 돌 때 레이아웃 뷰포트를 화면보다 짧게(상태 막대 높이만큼) 잡아
// 아래에 검은 띠가 남는 경우가 있다(아이폰 실기 캡처: 393px 중 334px). 웹 앱은 늘 화면 전체를 쓰므로
// 폭이 화면과 같고 높이만 조금 모자라면 화면 높이로 채운다. 키보드·분할 화면처럼 크게 줄어든 경우는 그대로 둔다.
export function fillScreenHeight(view: { w: number; h: number }, screenSize: { w: number; h: number }): number | null {
  const long = Math.max(screenSize.w, screenSize.h), short = Math.min(screenSize.w, screenSize.h);
  if (!view.w || !view.h || !short) return null;
  const land = view.w > view.h;
  const w = land ? long : short, h = land ? short : long;
  const gap = h - view.h;
  return Math.abs(view.w - w) <= 1 && gap > 0 && gap <= 100 ? h : null;
}

// PC도 큰 가로폰과 같은 게임 좌표계를 쓴다. 작은 창에서만 균일하게 축소한다.
const largePhone = { w: 932, h: 430 };
function landscapeScale(long: number, short: number) {
  const base = Math.min(long / 1024, short / 480);
  return short <= 540
    ? Math.min(1, long / 720, short / 360, Math.max(.85, base))
    : Math.max(short / 540, base);
}

export function mountLandscape(root: HTMLElement): boolean {
  if (window !== window.top) return false;
  const touch = matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  // 기존 화면별 회귀 검사는 실제 문서 폭을 직접 지정한다.
  const params = new URLSearchParams(location.search);
  if (!touch && import.meta.env.MODE !== 'release' && params.has('dev') && params.has('layoutProbe')) return false;

  const frame = document.createElement('iframe');
  frame.title = 'DEBUT';
  const url = new URL(location.href);
  url.searchParams.set('gameViewport', 'wide');
  frame.src = url.href;
  frame.style.cssText = 'display:block;border:0;position:absolute;transform-origin:0 0';
  root.style.cssText = 'position:fixed;inset:0;overflow:hidden;background:#0a0a0a;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  const feedback = (githubFeedback() || !!reportEndpoint()) && (import.meta.env.MODE === 'release' || !params.has('pulseDemo'));
  const rail = document.createElement('div');
  rail.setAttribute('role', 'group');
  rail.className = 'feedback-rail';
  rail.setAttribute('aria-label', '게임 도구');
  const report = document.createElement('button');
  report.type = 'button';
  report.className = 'feedback-trigger';
  report.setAttribute('aria-label', '화면 제보');
  report.setAttribute('aria-haspopup', 'dialog');
  report.disabled = true;
  const label = document.createElement('span');
  label.textContent = '제보';
  report.append(label);
  rail.append(report);
  const stage = document.createElement('div');
  stage.style.cssText = 'position:absolute;inset:0;margin:auto';
  if (!touch) {
    root.style.background = 'var(--fl-frame, #241747)';
    stage.style.borderRadius = 'min(22px, 4vw, 5vh)';
    stage.style.overflow = 'hidden';
  }
  stage.append(frame);
  root.append(stage);
  let point: {x:number; y:number} | undefined;
  let spot: {x:number; y:number} | undefined;
  try { spot = readFeedbackSpot(localStorage.getItem(FEEDBACK_SPOT)); } catch { /* 저장 공간을 못 쓰면 처음 자리 */ }
  let layout: {w:number; h:number; turn:boolean; safe:number[]};
  const gameSize = () => layout.turn ? {long:layout.h, short:layout.w} : {long:layout.w, short:layout.h};
  function positionButton() {
    const {w,h,turn,safe} = layout;
    const pos = feedbackPosition(w,h,turn,safe,point);
    if (point) point = {x:pos.x, y:pos.y};
    rail.style.left = pos.left + 'px';
    rail.style.top = pos.top + 'px';
    rail.style.transform = turn ? 'rotate(90deg)' : 'none';
    return pos;
  }
  if (feedback) {
    stage.append(rail);
    rail.style.width = FEEDBACK_TAB.w + 'px';
    rail.style.height = FEEDBACK_TAB.h + 'px';
    let drag: {id:number; x:number; y:number; startX:number; startY:number} | undefined;
    let moved = false;
    report.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || report.disabled) return;
      moved = false;
      const {x,y} = positionButton();
      drag = {id:e.pointerId, x,y, startX:e.clientX, startY:e.clientY};
      report.setPointerCapture(e.pointerId);
    });
    report.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
      if (!moved && Math.hypot(dx,dy) < 6) return;
      moved = true;
      point = {x:drag.x + (layout.turn ? dy : dx), y:drag.y + (layout.turn ? -dx : dy)};
      positionButton();
    });
    report.addEventListener('lostpointercapture', e => {
      if (drag?.id !== e.pointerId) return;
      drag = undefined;
      if (!moved || !point) return;
      const {long,short} = gameSize();
      spot = {x:Math.min(1, point.x / long), y:Math.min(1, point.y / short)};
      try { localStorage.setItem(FEEDBACK_SPOT, JSON.stringify(spot)); } catch { /* 이번 한 번만 옮겨진다 */ }
    });
    report.addEventListener('click', e => {
      if (moved && e.detail !== 0) return;
      frame.contentWindow?.dispatchEvent(new Event(FEEDBACK_CHANNEL.open));
    });
    window.addEventListener(FEEDBACK_CHANNEL.ready, () => { report.disabled = false; });
    window.addEventListener(FEEDBACK_CHANNEL.opened, () => { rail.hidden = true; report.disabled = true; });
    // 게임 화면의 시트가 「제보」 자리를 덮는 동안에는 단추를 숨김
    window.addEventListener(FEEDBACK_CHANNEL.cover, () => { rail.hidden = true; });
    window.addEventListener(FEEDBACK_CHANNEL.uncover, () => { rail.hidden = false; });
    window.addEventListener(FEEDBACK_CHANNEL.closed, () => { rail.hidden = false; report.disabled = false; report.focus({ preventScroll: true }); });
    // 아래 탭의 「제보」 칸이 눌릴 수 있게 보이면 손잡이는 숨김. 시트 · 장면이 탭을 덮으면 다시 나옴.
    // 화면 전환 · 전환 효과가 제각각이라 주기적으로 확인한다.
    setInterval(() => {
      const doc = frame.contentDocument, tab = doc?.querySelector('.mt-report');
      const r = tab?.getBoundingClientRect();
      const top = r?.width ? doc!.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
      rail.style.visibility = top && top === tab ? 'hidden' : '';
    }, 300);
  }
  // navigator.standalone은 iOS 홈 화면 웹 앱에서만 true다(안드로이드 웹 앱은 화면 크기에 시스템 막대가 섞여 쓰지 않는다).
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;

  const fit = () => {
    if (standalone) {
      root.style.height = '';
      const fill = fillScreenHeight({ w: root.clientWidth, h: root.clientHeight }, { w: screen.width, h: screen.height });
      if (fill) root.style.height = fill + 'px';
    }
    const css = getComputedStyle(root);
    const width = root.clientWidth, height = root.clientHeight;
    if (!width || !height) return;
    const fitRatio = touch ? 1 : Math.min(1, width / largePhone.w, height / largePhone.h);
    const w = touch ? width : largePhone.w * fitRatio;
    const h = touch ? height : largePhone.h * fitRatio;
    stage.style.width = w + 'px';
    stage.style.height = h + 'px';
    const turn = touch && h > w;
    const long = turn ? h : w, short = turn ? w : h;
    const scale = touch ? landscapeScale(long, short) : landscapeScale(largePhone.w, largePhone.h) * fitRatio;
    const edges = ['top','right','bottom','left'];
    const inset = [css.paddingTop,css.paddingRight,css.paddingBottom,css.paddingLeft];
    frame.style.width = long / scale + 'px';
    if (feedback) {
      layout = {w,h,turn,safe:inset.map(v => Math.ceil(parseFloat(v) || 0))};
      if (spot) point = {x:spot.x * gameSize().long, y:spot.y * gameSize().short};
      positionButton();
    }
    frame.style.height = short / scale + 'px';
    frame.style.left = (turn ? w : 0) + 'px';
    frame.style.top = '0px';
    frame.style.transform = (turn ? 'rotate(90deg) ' : '') + 'scale(' + scale + ')';

    // 안전 영역은 바깥 화면에서 한 번만 측정하고 회전한 게임 좌표계에 맞춘다.
    const doc = frame.contentDocument?.documentElement;
    if (doc) {
      edges.forEach((edge,i)=>doc.style.setProperty('--game-'+edge,
        (Math.ceil(parseFloat(inset[(i+Number(turn))%4]!)/scale))+'px'));
      doc.dataset.fitted = 'true';
      if (feedback) doc.style.setProperty('--feedback-tap-size', Math.ceil(FEEDBACK_TAP / scale)+'px');
    }
    // 키보드가 입력란을 덮으면 화면 크기를 바꾸지 않고 입력란까지 이동한다.
    // PC 창 크기 변경은 위에서 이미 반영했다. 가상 키보드 보정은 터치 기기에만 적용한다.
    const view = touch ? window.visualViewport : null;
    const active = frame.contentDocument?.activeElement;
    const inputActive = active?.matches('input, textarea, [contenteditable=true]');
    // Keep the dock in the visual viewport through pointer-down and the keyboard's
    // closing animation, even when focus moves from the textarea to Submit.
    const reportOpen = !!frame.contentDocument?.querySelector('.feedback-sheet[open]');
    const visual = view && view.scale === 1 && reportOpen
      ? feedbackKeyboardBox({ width: long, height: short }, { top: view.offsetTop, height: view.height }, scale, turn)
      : undefined;
    if (doc) {
      for (const key of ['width', 'height', 'left', 'top'] as const) {
        const prop = '--feedback-visible-' + key;
        if (visual) doc.style.setProperty(prop, visual[key] + 'px');
        else doc.style.removeProperty(prop);
      }
    }
    if (view && view.scale === 1 && active && inputActive && !reportOpen) {
      const rect = active.getBoundingClientRect();
      const bottom = (turn ? rect.right : rect.bottom) * scale;
      const shift = Math.max(0, bottom + 12 - view.height - view.offsetTop);
      if (shift) frame.style.top = -shift + 'px';
    }
  };
  fit();
  new ResizeObserver(fit).observe(root);
  // 홈 화면 웹 앱 복귀 시 바뀐 안전 영역을 같은 게임 문서에 반영한다.
  window.addEventListener('pageshow', fit);
  window.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);
  frame.addEventListener('load', () => {
    frame.contentDocument?.addEventListener('focusin', fit);
    frame.contentDocument?.addEventListener('focusout', () => requestAnimationFrame(fit));
    fit();
  });
  return true;
}
