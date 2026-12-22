import { githubFeedback, reportEndpoint } from '../feedback';
import { FEEDBACK_CHANNEL } from '../feedback-rail';

/** 아래 탭이 있는 화면의 「제보」 자리: 탭 줄 끝의 좁은 칸. 바깥 화면의 손잡이는 이 칸이 보이면 숨는다.
 *  탭이 아니므로 button 태그를 쓰지 않는다(탭 수 · 탭 모양 규칙과 섞이지 않게). */
export function ReportTab() {
  const on = (githubFeedback() || !!reportEndpoint()) && new URLSearchParams(location.search).has('gameViewport');
  if (!on) return null;
  const open = () => window.dispatchEvent(new Event(FEEDBACK_CHANNEL.open));
  return <span class="mt-report" role="button" tabIndex={0} aria-label="화면 제보" aria-haspopup="dialog" onClick={open}
    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>제보</span>;
}
