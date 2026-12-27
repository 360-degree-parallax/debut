// 주간 요청(DEC-120): 요청한 사람 · 한 줄 · 진행. HOME 「오늘 정리」에 놓는다(DEC-424). 엔진은 core/raising.ts.
import type { GameState } from '../core/model';
import { askLabel, askResults, raisingText, weeklyAsks } from '../core/raising';
import { act } from '../game';
import { FaceCrop, FacePh } from './DayParts';
import { NpcFace, npcHas } from './Npc';
import './asks.css';

const T = (k: string, v?: Record<string, string>) => raisingText(`ui.${k}`, v);
type Run = (f: (s: GameState) => unknown) => void;

/** 요청한 사람 얼굴: 대표는 NPC 그림, 멤버는 둥근 얼굴. */
function AskFace({ who }: { who: string }) {
  if (who === 'ceo') return npcHas('ceo') ? <span class="ask-face"><NpcFace who="ceo" size={32} /></span> : <FacePh label="대" size={32} round />;
  return <FaceCrop id={who} size={32} round />;
}

/** 주간 요청 띠(카드 판 위): 요청한 사람 얼굴 + 한 줄 + 진행 n/m. 지난주 결과는 한 번만 보여 주고 확인하면 접힘. */
export function AsksBand({ s, run }: { s: GameState; run: Run }) {
  const asks = weeklyAsks(s);
  const results = askResults(s);
  const nm = (id: string) => (id === 'ceo' ? '' : s.members.find((m) => m.id === id)?.name ?? '');
  if (!asks.length && !results.length) return null;
  return (
    <section class="asks" aria-label={raisingText('ask.head')}>
      {results.length > 0 && (
        <div class="ask-results" role="status">
          <div class="ask-rhead">
            <b class="ask-rh">{T('resultsHead')}</b>
            <button type="button" class="ask-ok" onClick={() => run((x) => act.raising.seen(x))}>{T('resultsClose')}</button>
          </div>
          <ul>
            {results.map((o) => (
              <li key={o.id} class={o.ok ? 'ok' : 'miss'}>
                <AskFace who={o.who} />
                <span class="ask-txt">{raisingText(o.outcomeKey, { 이름: nm(o.who) })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {asks.length > 0 && (
        <ul class="ask-list">
          {asks.map((a) => (
            <li key={a.id} class={a.done >= a.need ? 'done' : ''}>
              <AskFace who={a.who} />
              <span class="ask-txt">{askLabel(s, a)}</span>
              <span class="ask-n" role="img" aria-label={`${a.done}/${a.need}`}><b>{a.done}</b>/{a.need}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
