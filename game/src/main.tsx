import { mountLandscape } from './mobile-landscape';
import { render } from 'preact';
import './ui/css-order'; // CSS 덮는 순서 고정(맨 먼저)
import { App } from './ui/App';
import { Feedback } from './ui/Feedback';
import { ErrorScreen } from './ui/desk/Status';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './ui/style.css';
import './ui/tokens.css';
import './ui/silver.css'; /* DEC-107 실버 수집 카드 */
import './ui/uxui.css'; /* DEC-135 UX/UI 포스타입 결: 맨 마지막에 덮음 */
import './ui/ux-small.css'; /* UX 점검(2026-12-13) 작은 개선 모음 */

const root = document.getElementById('app')!;
const tested = import.meta.env.MODE !== 'release' && (window as { __debutTest?: { mode?: string } }).__debutTest;
// 이벤트 툴의 「답마다 비교」는 게임 화면이 아니라 표라서 가로 틀을 두지 않는다
const table = !!tested && tested.mode === 'compare';
const framed = !table && mountLandscape(root); // 게임은 가로 뷰포트 안에서 한 번만 시작한다.
if (table) void import('./dev/Compare').then((m) => m.compareAll(root));
else if (import.meta.env.MODE !== 'release' && '__debutTest' in window) {
  // 이벤트 툴의 테스트 플레이(?test). 출시판에는 없다
  void import('./dev/TestPlay').then((m) => (framed ? m.badge(root) : m.play(root)));
} else if (!framed) {
  render(<ErrorScreen><App /><Feedback /></ErrorScreen>, root);
}

if (import.meta.env.PROD && window === window.top && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .catch(error => console.warn('DEBUT 서비스 워커 등록 실패', error));
  }, { once: true });
}
