// 탈퇴 대화 · 기사 대응 안내 · 명절 운동대회 · 복면 노래 예능 장면(DEC-093).
// 엔진(core/exit.ts · press.ts · annual.ts)이 만든 글과 공개 값(돈)만 그린다. 라포 · 가드 · 기질 · 보컬 숫자 · 사실 여부는 쓰지 않음.
import { vnClock } from './vn-logic';
import { useState } from 'preact/hooks';
import { annualView, type AnnualScene } from '../core/annual';
import { exitView } from '../core/exit';
import { pendingLife } from '../core/life-night';
import { Money } from './num';
import type { GameState, Incident } from '../core/model';
import { pressHint } from '../core/press';
import { act, R } from '../game';
import './life.css';
import { SportsLive, SportsPick } from './big/Sports';
import { VnStage } from './VnStage';
import { bondView } from '../core/bond-scenes';
import type { VnLine } from './vn-logic';

type Run = (f: (s: GameState) => unknown) => void;

/** App이 다른 모달이 없을 때 그림. 없으면 null. */
export function LifeOverlay({ s, run }: { s: GameState; run: Run }) {
  const p = pendingLife(s);
  if (!p) return null;
  if (p.kind === 'exit') return <ExitScene s={s} run={run} />;
  if (p.kind === 'bond') return <BondScene key={`${p.id}:${p.step ?? ''}:${p.day}`} s={s} run={run} />;
  if (p.kind === 'sportsInvite') return <SportsPick key={sceneKey(p)} s={s} sc={p} run={run} />;
  if (p.kind === 'sportsResult') return <SportsLive key={sceneKey(p)} s={s} sc={p} run={run} />;
  return <Annual key={sceneKey(p)} s={s} sc={p} run={run} />;
}

/** 탈퇴 대화 줄: 「…」 또는 「이름: 「…」」로 시작하면 그 멤버의 말, 그 밖(「{이름}은 고개를 저었다」 같은 서술)은 이름표 없이 서술로. */
export const exitLines = (texts: string[], member: string, name: string): VnLine[] =>
  texts.map((text) => {
    const t = text.trim();
    const said = t.startsWith('「') || (!!name && t.startsWith(`${name}:`) && t.slice(name.length + 1).trim().startsWith('「'));
    return said ? { who: member, name, text } : { who: '', name: '', text, focus: member };
  });

/** 탈퇴 대화 배경: 낮(보통 아침에 뜸)은 대관 연습실, 저녁 · 밤은 숙소 옥상(그림이 저녁 하늘). */
export const exitArt = (step: string, minute: number): string => {
  const h = Math.floor((((minute % 1440) + 1440) % 1440) / 60);
  return h >= 18 || h < 6 ? `exit/${step}-night` : `exit/${step}`;
};

const sceneKey = (p: AnnualScene) => `${p.kind}:${'e' in p ? p.e.key : p.s.id}`;

const BOND_NAMES: Record<string, string> = { T01: '승재', T02: '태건', T03: '도하', T20: '준희' };

/** 관계 장면(B01~B18, core/bond-scenes.ts): 원화가 붙은 줄부터 컷을 띄움. 관계 수치는 보여 주지 않음. */
function BondScene({ s, run }: { s: GameState; run: Run }) {
  const v = bondView(s);
  if (!v) return null;
  const lines: VnLine[] = v.lines.map(({ line: [who, text], cut }) => {
    const base = who === 'N' ? { who: '', text } : who === 'M' ? { who: 'manager', name: '나', text } : { who, name: BOND_NAMES[who] ?? who, text };
    return cut ? { ...base, bondCut: cut } : base;
  });
  const name = BOND_NAMES[v.member] ?? '';
  return (
    <VnStage state={s}
      label={v.title}
      modal="wide"
      art={`bond/${v.id}`}
      chapter={v.title}
      clock={vnClock(s)}
      cast={[{ id: v.member, kind: 'member' }]}
      lines={lines}
      banner={<><p class="life-kicker">{name} · {v.kicker}</p><h2 class="life-title">{v.title}</h2></>}
      choices={(
        <div class="life-bond">
          {v.done
            ? <button class="primary wide life-ok" onClick={() => run((x) => act.life.bondClose(x))}>확인</button>
            : (
              <div class="opts life-opts">
                {v.choices.map((c) => <button key={c.id} class="opt" onClick={() => run((x) => act.life.bondPick(x, c.id))}><span>{c.label}</span></button>)}
              </div>
            )}
        </div>
      )}
    />
  );
}

function ExitScene({ s, run }: { s: GameState; run: Run }) {
  const v = exitView(s, R);
  if (!v) return null;
  const member = s.life?.exit?.member ?? '';
  // 멤버가 말함: 첫 마디 · 이유 · 대화 뒤 이어지는 글. 고르기 · 돈 · 확인은 끝에서 선택지로
  const lines = exitLines([v.open, ...v.reasons, ...v.lines], member, v.name);
  return (
    <VnStage state={s}
      label={v.title}
      modal="wide"
      art={exitArt(v.step, s.minute)}
      chapter={v.title}
      clock={vnClock(s)}
      cast={member ? [{ id: member, kind: 'member' }] : []}
      lines={lines}
      banner={<><p class="life-kicker">{v.name} · 따로 보자는 연락</p><h2 class="life-title">{v.title}</h2></>}
      choices={(
        <div class="life-exit">
          {v.step === 'talk' && (
            <div class="opts life-opts">
              {v.talk.map((o) => <button key={o.id} class="opt" onClick={() => run((x) => act.life.talk(x, o.id))}><span>{o.label}</span></button>)}
            </div>
          )}
          {v.step === 'money' && (
            <>
              {v.intro && <p class="hint life-hint">{v.intro}</p>}
              <div class="opts life-opts">
                {v.money.map((o) => (
                  <button key={o.id} class="opt" disabled={!!o.block} onClick={() => run((x) => act.life.money(x, o.id))}>
                    <span>{o.label}</span>
                    {o.cost !== null && <span class="pct">매달 <Money v={o.cost} /></span>}
                    {o.block && <span class="lock">{o.block}</span>}
                  </button>
                ))}
              </div>
            </>
          )}
          {v.step === 'done' && <button class="primary wide life-ok" onClick={() => run((x) => act.life.closeExit(x))}>확인</button>}
        </div>
      )}
    />
  );
}

function Annual({ s, sc, run }: { s: GameState; sc: AnnualScene; run: Run }) {
  const v = annualView(s, sc, R);
  const [pick, setPick] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const toggle = (id: string) => setPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-(v.pick?.max ?? 1))));
  const answer = (id: string) => run((x) => {
    let e: string | null = null;
    if (sc.kind === 'sportsInvite') e = act.life.sports(x, sc.e.key, id === 'go' ? pick : []);
    else if (sc.kind === 'maskedOffer') e = act.life.masked(x, sc.s.id, id === 'go' ? pick : []);
    else if (sc.kind === 'maskedLeak') act.life.leak(x, sc.s.id, id as 'hush' | 'ignore' | 'tease');
    else act.life.seen(x, sc);
    setErr(e);
  });
  return (
    <VnStage state={s}
      label={v.title}
      modal="wide"
      art={`annual/${sc.kind}`}
      chapter={v.title}
      clock={vnClock(s)}
      lines={v.lines.map((text) => ({ who: '', name: '', text }))}
      banner={<><p class="life-kicker">{v.kicker}</p><h2 class="life-title">{v.title}</h2></>}
      choices={(
        <div class={`life-annual k-${sc.kind}`}>
          {v.hint && <p class="hint life-hint">{v.hint}</p>}
          {v.pick && (
            <div class="life-pick" role="group" aria-label={`멤버 고르기(최대 ${v.pick.max}명)`}>
              {v.pick.members.map((m) => (
                <button key={m.id} class={`life-chip ${pick.includes(m.id) ? 'on' : ''}`} aria-pressed={pick.includes(m.id)} onClick={() => toggle(m.id)}>
                  <b>{m.name}</b>{m.note && <small>{m.note}</small>}
                </button>
              ))}
            </div>
          )}
          {err && <p class="err">{err === '인원' ? '너무 많이 골랐다.' : '지금은 고를 수 없다.'}</p>}
          <div class="life-acts">
            {v.choices.map((c, i) => (
              <button key={c.id} class={i === 0 ? 'primary' : ''} disabled={c.id === 'go' && !pick.length} onClick={() => answer(c.id)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}
    />
  );
}

/** 기사 대응 사건 카드 위: 세 길의 바로 · 나중(글) + 덮기 비용. */
export function PressNote({ s, inc }: { s: GameState; inc: Incident }) {
  const h = pressHint(s, inc.id, R);
  if (!h) return null;
  return (
    <div class="press-note">
      <p class="press-kind">{h.kind} · 덮기 · 밝히기 · 기다리기</p>
      <ul>{h.lines.map((l) => <li key={l.id}>{l.text}</li>)}</ul>
      <p class="small muted">덮는 데 <Money v={h.cost} />{h.money ? '' : ' — 잔고가 모자라 인맥을 쓴다'}</p>
    </div>
  );
}
