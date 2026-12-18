import { evaluationCut } from './StoryArt';
import ST from '../../data/studio.json';
import { points } from '../core/points';
// 월말 · 데뷔 평가 장면(DEC-117, 새 저장만): A급 도장 카드(얇은 은박 2px) — 통과 · 미달 도장 + 기준 대 팀 본업 평균(공개 값만).
// 데뷔 평가 미달이면 같은 카드에 연장 장면(기존 글 opening.json lines.debutFail · debutShort). 숨김 값 · 신임 변화량은 안 보임.
import { vnClock } from './vn-logic';
import { useEffect } from 'preact/hooks';
import openingJson from '../../data/opening.json';
import { MORNING, evalView } from '../core/morning';
import type { GameState } from '../core/model';
import { openEval, stageNeed } from '../core/opening';
import { PRESSURE_TEXT } from '../core/pressure-state';
import { act, R } from '../game';
import { hasArt } from '../art';
import { FW } from '../core/firstweek';
import { VnStage } from './VnStage';
import { play } from './sfx';
import { playJingle } from './jingle';
import { evalJingle } from './jingle-map';
import './eval-scene.css';

const LINES = (openingJson as unknown as { lines: Record<'debutFail' | 'debutShort', string> }).lines;
type Run = (f: (s: GameState) => unknown) => void;

export function EvalScene({ s, run }: { s: GameState; run: Run }) {
  const e = openEval(s);
  const v = e ? evalView(e) : null;
  useEffect(() => { if (v && !playJingle(evalJingle(v.pass))) play(v.pass ? 'great' : 'fail'); }, [e?.step, e?.day]);
  if (!v) return null;
  const ext = v.extension;
  const ids=s.members.map(m=>m.id);
  const shot=evaluationCut(ids,!!e?.debut,v.pass,v.ceoLine.kind==='pass');
  const extensionShot=shot==='delay' && ext ? 'extend' : undefined;
  const reaction=ST.exam[((e?.step??0)+(v.pass?0:1))%ST.exam.length];
  const speaker=s.members.find(m=>m.id===reaction?.id);
  const scene = 'scene/ceo-office.webp';
  // 2026-12-18 플레이 검수: 월말 평가에는 인기 기준이 안 보여 데뷔 평가에서야 인기가 모자란 걸 알았음. 데뷔 전 월말 평가면 다음 데뷔 평가 인기를, 모자라면 올리는 길을 한 줄로
  const later = e && !e.debut && s.company.debutDay == null ? stageNeed(s, R) : null;
  const how = (later && !later.pass) || (e?.debut && e.stage && !e.stage.pass) ? PRESSURE_TEXT.evalStage.how ?? '' : '';
  return (
    <VnStage state={s}
      attrs={e && !e.debut ? {"data-monthly":String(e.step)} : undefined}
      label={v.name}
      modal="wide"
      bg={hasArt(scene) ? scene : null}
      art={v.pass ? 'eval/pass' : 'eval/fail'}
      chapter={v.name}
      clock={vnClock(s)}
      cast={[{ id: 'ceo', kind: 'npc' }]}
      lines={[
        { storyCut:shot, who: 'ceo', name: FW.roles.ceo ?? '', text: v.ceoLine.text }, // 대표 한마디가 도장보다 먼저
        ...(ext ? [{ storyCut:extensionShot, who: 'ceo', name: FW.roles.ceo ?? '', text: ext.short > 0 ? LINES.debutShort.replace('{n}', String(points(ext.short, R))) : ext.stage ? PRESSURE_TEXT.evalStage.fail : LINES.debutFail }] : []),
      ]}
      choices={(
        <div class="evs">
          <p class="evs-head"><b>{v.name}</b><span class="muted small">DAY {v.day + 1}</span></p>
          <div class={`stamp evs-stamp ${v.pass ? 'foil-frame' : 'is-fail'}`}>
            <b class="st-grade">{v.stamp}</b>
          </div>
          <dl class="evs-rows">
            {v.rows.map((r,i) => <div key={r.label}><dt>{r.label}</dt><dd>{i<2?points(Number(r.value), R):r.value}</dd></div>)}
            {later && <div key="later"><dt>{PRESSURE_TEXT.evalStage.later}</dt><dd>{later.value} / {later.target}</dd></div>}
          </dl>
          {how && <p class="evs-ext evs-how">{how}</p>}
          {ext && <p class="evs-ext"><b>{ext.head}</b> <span class="muted">{ext.days}</span></p>}
          {v.drill && <p class="evs-ext evs-drill"><b>{v.drill.head}</b> <span class="muted">{v.drill.text}</span></p>}
          {speaker&&reaction&&<p class="evs-ext"><b>{speaker.name}</b>　{v.pass?reaction.pass:reaction.fail}</p>}
          <button class="primary wide" onClick={() => run((x) => act.closeEval(x))}>{MORNING.eval.ok}</button>
        </div>
      )}
    />
  );
}
