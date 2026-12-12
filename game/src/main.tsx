import { render } from 'preact';
import { Album } from './ui/pulse/Album';
import { App } from './ui/App';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './ui/style.css';
import './ui/tokens.css';
import './ui/silver.css'; /* DEC-107 실버 수집 카드 */
import './ui/uxui.css'; /* DEC-135 UX/UI 포스타입 결: 맨 마지막에 덮음 */

const root = document.getElementById('app')!;
if (import.meta.env.MODE !== 'release' && new URLSearchParams(location.search).has('pulseDemo')) {
  void import('./ui/pulse/demo').then(({ samples, testStore }) => {
    render(<Album demo cuts={samples} store={testStore()} />, root);
  });
} else {
  render(<App />, root);
}
