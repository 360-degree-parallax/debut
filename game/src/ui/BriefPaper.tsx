// 「날 사이 신문 한 장」: 아침 브리핑 줄을 신문 한 장처럼(제목 한 줄 + 짧은 기사들 + 소식 띠). 화면 표시 전용 · 숨은 값 없음.
import type { GameState, Message } from '../core/model';
import { DayNo } from './num';
import './brief-paper.css';

/** 기사 띠에 올릴 소식: 뉴스 채널 · 오늘이나 어제 것 · 최신순 · 최대 n개. 순수 함수. */
export function pickPaperNews(s: Pick<GameState, 'inbox' | 'day'>, n = 2): Message[] {
  return s.inbox
    .filter((m) => m.channel === 'news' && m.day >= s.day - 1)
    .sort((a, b) => b.day - a.day || b.minute - a.minute)
    .slice(0, n);
}

export function BriefPaper({ label, tag, lines, s }: { label: string; tag: string; lines: string[]; s: GameState }) {
  const [head, ...rest] = lines;
  const news = pickPaperNews(s);
  return (
    <details class="paper">
      <summary class="paper-mast">
        <span class="paper-label">{label}</span>
        <span class="paper-day"><DayNo d={s.day + 1} /></span>
      </summary>
      <div class="paper-rule" aria-hidden="true" />
      <div class="paper-body">
        <p class="paper-head">{head}</p>
        {rest.length > 0 && <ul class="paper-items">{rest.map((l, i) => <li key={i}>{l}</li>)}</ul>}
        {news.length > 0 && (
          <div class="paper-strip">
            {news.map((m) => <p key={m.id} class="paper-news"><b class="paper-tag">{tag}</b><span>{m.text}</span></p>)}
          </div>
        )}
      </div>
    </details>
  );
}
