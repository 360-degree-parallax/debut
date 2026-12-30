// 졸업 날의 마지막 질문(기운 사진 칸을 눌러 넓혀 보고 정한다) → 팀 결과 → 네 사람 → 나의 후일담. 순서와 판정은 core/finale.ts · core/path-end.ts.
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { answerPath, turnPath } from '../core/finale';
import { fourLines, mineText, teamLines } from '../core/path-end';
import { END, judge, resultOf, type Verdict } from '../core/path-judge';
import { score, type Field } from '../core/path';
import { fillText, speaker } from '../core/event-run';
import { outsideName } from '../core/outside';
import { given } from '../core/talk';
import { josa } from '../text/josa';
import { R } from '../game';
import { cssUrl } from './Face';
import { at, Bg, LastShot, Safe, Scene, Screen, useGate } from './Finale';
import { PxFace } from './pixel';
import { sceneArt } from './scene-art';
import './path.css';

type Run = (f: (x: GameState) => unknown) => void;
const T = END.ui;
interface Way { key: string; name: string; tag: string; act: string; text: string; art: string; pos?: string; fix: string; marks: [number, string][] }
/** 조건으로 쓴 기록 가운데 마지막 두 가지와 그 주 */
const marksOf = (s: GameState, v: Verdict): [number, string][] => {
  const need = new Set(resultOf(v.id)!.need.flatMap((n) => ('work' in n ? [n.work] : [])));
  return v.works.filter((w) => need.has(w)).map((w) => ({ w, at: s.path!.works[w]! })).sort((a, b) => a.at.week - b.at.week || a.at.day - b.at.day).slice(-2).map(({ w, at }) => [at.week, END.works[w]!.name]);
};
function waysOf(s: GameState): Way[] {
  const j = judge(s);
  const way = (key: string, v: Verdict, tag: string): Way => { const r = resultOf(v.id)!; return { key, name: r.name, tag, act: r.act, text: r.preview, art: r.art, pos: r.pos, fix: T.fix!.replace(/\{이름\}:?(\S+\/\S+)/, (_, p) => r.name + josa(r.name, p)), marks: marksOf(s, v) }; };
  if (j.forced) return [way(j.forced.id, j.forced, T.askOffer!)];
  return [...END.fields.flatMap((f) => { const v = j.fields[f.id]; return v ? [way(f.id, v, T.askField!.replace('{n}', String(score(s, f.id as Field))))] : []; }), ...j.offers.map((v) => way(v.id, v, T.askOffer!)),
    { key: '-', name: T.refuse!, tag: T.refuseTag!, act: T.refuseAct!, text: T.refuseNote!, art: T.refuseArt!, pos: T.refusePos, fix: T.refuseFix!, marks: [] }];
}
function Ask({ s, run }: { s: GameState; run: Run }) {
  const go = useGate(), ways = waysOf(s), [key, pick] = useState(ways[0]!.key);
  return <Screen id="path">
    <div class="pq" role="group" aria-label={T.ask}>
      {ways.map((w, i) => { const on = w.key === key; return <div key={w.key} class={'pq-p' + (on ? ' on' : '')} data-way={w.key} style={{ '--i': i } as never}>
        <i class="pq-bg" style={{ backgroundImage: cssUrl(sceneArt(w.art)), backgroundPosition: w.pos ?? '50% 50%' }} />
        {on ? <div class="pq-d" aria-live="polite">
          <b>{w.act}</b><p>{w.text}</p>
          {w.marks.length > 0 && <ul>{w.marks.map(([week, name]) => <li key={name}><b>{T.weekOf!.replace('{n}', String(week))}</b>{name}</li>)}</ul>}
          <div class="pq-go"><button type="button" class="fn-cta" data-fix onClick={go(() => run((x) => answerPath(x, R, w.key === '-' ? undefined : w.key)))}>{w.fix}</button>{w.key !== '-' && <small>{T.fixNote}</small>}</div>
        </div> : <button type="button" class="pq-n" onClick={() => pick(w.key)}><b>{w.name}</b><small>{w.tag}</small></button>}
      </div>; })}
    </div>
    <div class="pq-q"><i style={{ backgroundImage: cssUrl('art/story/w08-junhee-peek.webp') }} /><div><b>{T.ask}</b><p>{T.askNote}</p></div></div>
  </Screen>;
}
function Result({ s, run }: { s: GameState; run: Run }) {
  const go = useGate(), e = s.path!.end!, r = resultOf(e.id), step = e.step, mine = mineText(s);
  const next = <button type="button" class="fn-p fn-cta" data-next style={at(848, 420, 160, 44)} onClick={go(() => run((x) => turnPath(x, R)))}>{T.next}</button>;
  if (!r) return <Screen id="path-lost"><Bg place="road" /><Safe><p class="fn-p fn-t body" style={at(32, 200, 900)}>{T.lost}</p>{next}</Safe></Screen>;
  if (step === 'team') return <Screen id="path-team">
    <Bg place="stage" /><Scene ids={s.members.map((m) => m.id)} w={440} y={130} step={.222} /><i class="pe-shade" />
    <Safe><p class="fn-p fn-t soft" style={at(32, 20, 300)}>{T.resultOf}</p>
      <h2 class="fn-p fn-t h1" style={at(32, 44, 900)}>{r.title}</h2>
      <div class="fn-p pe-lines" style={at(32, 166, 790, 298)}>{teamLines(s).map((x, i) => <p key={i} class={'fn-t body' + (x.who ? ' say' : '')}>{x.who && <b>{given(speaker(s, x.who))}</b>}<span>{fillText(s, x.text)}</span></p>)}</div>{next}</Safe>
  </Screen>;
  if (step === 'four') return <Screen id="path-four">
    <Bg place="backstage" cls="fn-blur" /><i class="fn-shade photo" />
    <Safe><h2 class="fn-p fn-t h2" style={at(32, 22, 700)}>{T.four}</h2>
      <div class="fn-p pe-four" style={at(32, 74, 976, 330)}>{fourLines(s).map((x) => <div key={x.id} data-member={x.id}><PxFace id={x.id} /><div><b class="fn-t h3">{given(x.name)}</b><p class="fn-t body">{fillText(s, x.text)}</p></div></div>)}</div>{next}</Safe>
  </Screen>;
  const face = s.members.some((m) => m.id === mine?.id);
  return <Screen id="path-mine">
    <Bg place="road" /><i class="fn-shade date" />
    <Safe><figure class="fn-p fn-print fn-keep" style={at(44, 70, 420, 300, { '--r': '-3deg' })}><LastShot s={s} /></figure>
      <h2 class="fn-p fn-t h2" style={at(520, 66, 480)}>{T.mine}</h2>
      {mine && <div class="fn-p pe-mine" style={at(520, 118, 480, 280)}>{face ? <PxFace id={mine.id} /> : <b class="fn-t h3">{outsideName(mine.id)}</b>}<p class="fn-t body">{fillText(s, mine.text)}</p></div>}{next}</Safe>
  </Screen>;
}
export const PathFinale = ({ s, run }: { s: GameState; run: Run }) => (s.path?.end ? <Result key={s.path.end.step} s={s} run={run} /> : <Ask s={s} run={run} />);
