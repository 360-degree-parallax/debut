import { Still } from './StoryStill';
import { dormLight } from './StoryArt';
// DEC-129 ④ 숙소 개선 · 팬 이벤트 · 대표 품의(「나」 → 회사 칸 아래). 엔진(core/dorm.ts)이 준 글 · 돈만 그림. 결재 점수 · 신임 · 대표 성향은 안 보임.
import { DORM_TEXT, dormView, fanView } from '../core/dorm';
import { handActive } from '../core/hand';
import { isFixed4 } from '../core/opening';
import type { GameState } from '../core/model';
import { act, R } from '../game';
import './dorm.css';

type Run = (f: (s: GameState) => unknown) => void;

function Say({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  return (
    <div class="dm-say" role="status">
      {lines.map((l, i) => <p key={i} class={l.includes('대표:') ? 'bubble dm-ceo' : 'small'}>{l}</p>)}
    </div>
  );
}

/** 숙소 칸: 지금 단계 + 다음 단계(구입비 · 유지비 · 품의 버튼). */
export function DormPanel({ s, run }: { s: GameState; run: Run }) {
  const v = dormView(s, R);
  const f = fanView(s, R);
  const go = v.closed === null;
  const inSchedule = isFixed4(s) && handActive(s, R); // A1: 하루 단위 때는 팬 행사를 주간표 일정 한 칸으로 잡음(공백기 주간 모드는 A2 전까지 여기서)
  return (
    <>
      <section class="dm-sec" aria-label={v.head}>
        <h2>{v.head}</h2>
        <Still wide src={dormLight(s.minute)}/>
        {v.closed ? <p class="hint">{v.closed}</p> : <p class="hint">{v.intro}</p>}
        <div class="dm-now">
          <span class="muted small">{v.now.label}</span>
          <b>{v.now.name}</b>
          <span class="small">{v.now.what}</span>
          {v.now.upkeep && <span class="small">{v.now.upkeepLabel} {v.now.upkeep}</span>}
        </div>
        {v.next && (
          <div class="dm-next">
            <span class="muted small">{v.next.label}</span>
            <b>{v.next.name}</b>
            <span class="small">{v.next.what}</span>
            <span class="small">{v.next.feeLabel} {v.next.fee} · {v.next.upkeepLabel} {v.next.upkeep}</span>
            <button class="dm-go" disabled={!go || v.next.held} onClick={() => run((x) => act.dorm.upgrade(x))}>{v.next.held ? '결재 보류 중' : v.next.sendLabel}</button>
            {v.next.held && <small>{DORM_TEXT.dorm.held}</small>}
            {!v.next.held && !v.next.affordable && <small>{DORM_TEXT.dorm.noMoney}</small>}
          </div>
        )}
        {v.maxText && <p class="small">{v.maxText}</p>}
        <Say lines={v.say} />
      </section>
      <section class="dm-sec" aria-label={f.head}>
        <h2>{f.head}</h2>
        <p class="hint">{f.closed ?? f.intro}</p>
        <ul class="dm-fans">
          {f.events.map((e) => {
            const off = !!f.closed || e.locked || e.cooling || e.held || inSchedule;
            const why = e.locked ? e.lockText : e.cooling ? e.coolText : e.held ? e.heldText : '';
            return (
              <li key={e.id}>
                <b>{e.name}</b>
                <span class="small">{e.what}</span>
                <span class="small">{e.costLabel} {e.cost}</span>
                {why && <span class="muted small">{why}</span>}
                {inSchedule && !why && <span class="muted small">{DORM_TEXT.fan.inSchedule}</span>}
                <button class="dm-go" disabled={off} onClick={() => run((x) => act.dorm.fan(x, e.id))}>{e.label}</button>
              </li>
            );
          })}
        </ul>
        <Say lines={f.say} />
      </section>
    </>
  );
}
