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
if (mountLandscape(root)) {
  // 게임은 가로 뷰포트 안에서 한 번만 시작한다.
} else if (import.meta.env.MODE !== 'release' && new URLSearchParams(location.search).has('pulseDemo')) {
  void Promise.all([import('./ui/pulse/demo'), import('./ui/pulse/Album')]).then(([{ samples, testStore }, { Album }]) => {
    render(<Album demo cuts={samples} store={testStore()} />, root);
  });
} else {
  render(<ErrorScreen><App /><Feedback /></ErrorScreen>, root);
}

if (import.meta.env.PROD && window === window.top && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .catch(error => console.warn('DEBUT 서비스 워커 등록 실패', error));
  }, { once: true });
}
