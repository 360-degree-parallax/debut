// DEC-350 「대화방 안에서 바로 통화」: 부재중 말풍선(다시 걸기) · 통화 중 띠. 대사와 답은 Chat.tsx의 대화 자리에 그대로 나온다.
import { useEffect, useState } from 'preact/hooks';
import { render } from '../text/josa';
import { CHAT, roomName } from '../core/chat';
import { given } from '../core/talk';
import type { GameState } from '../core/model';
import './link-call.css';

const Handset = ({ down }: { down?: boolean }) => <svg class={'lk-handset' + (down ? ' down' : '')} viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-3 1Q5 18 3 6Q2 3 4 3Z"/></svg>;

/** 놓친 전화 알림. redial이 없으면(기한 지남 · 따로 갈래가 있는 전화) 기록만 남는다. */
export function MissedCard({ s, member, redial, busy }: { s: GameState; member: string; redial?: () => void; busy?: boolean }) {
  const who = render(CHAT.notes.missedBy!, { 이름: given(roomName(s, member)) });
  return (
    <div class="lk-missed">
      <div class="lk-missed-top">
        <i class="lk-missed-ic"><Handset down/></i>
        <span><b>{CHAT.notes.missed}</b><small>{who}</small></span>
      </div>
      {redial && <button type="button" class="lk-missed-redial" data-lk-redial disabled={busy} onClick={redial}><Handset/>다시 걸기</button>}
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
const BARS = Array.from({ length: 36 }, (_, i) => Math.round(Math.max(.18, Math.abs(Math.sin(i * .55) * Math.sin(i * 1.9 + .6))) * 100));
const FOLD_MS = 350;

/** 통화 중 띠. 끝나면(live=false) 접혔다가 사라짐. clock은 답할 때 저장할 통화 시간. */
export function CallBand({ live, start, soft, clock }: { live: boolean; start: number; soft: boolean; clock: { current: number } }) {
  const [sec, tick] = useState(start);
  const [shown, show] = useState(live);
  const [calm, setCalm] = useState(soft);
  clock.current = sec;
  useEffect(() => {
    if (live) {
      show(true); setCalm(soft);
      const id = setInterval(() => { if (!document.hidden) tick((n) => n + 1); }, 1000);
      return () => clearInterval(id);
    }
    const id = setTimeout(() => show(false), FOLD_MS);
    return () => clearTimeout(id);
  }, [live]);
  if (!shown && !live) return null;
  return (
    <div class={'lk-band' + (calm ? ' calm' : '') + (live ? '' : ' fold')} data-lk-band role="status" aria-label="통화 중">
      <b><Handset/>통화 중 <time>{pad(Math.floor(sec / 60))}:{pad(sec % 60)}</time></b>
      <span class="lk-wave" aria-hidden="true">{BARS.map((h, i) => <i key={i} style={{ height: h + '%', animationDelay: -(i % 13) / 8 + 's' }}/>)}</span>
    </div>
  );
}
