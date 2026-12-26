// 탈퇴 대화 · 기사 대응 안내 · 명절 운동대회 · 복면 노래 예능 장면(DEC-093).
// 엔진(core/exit.ts · press.ts · annual.ts)이 만든 글과 공개 값(돈)만 그린다. 라포 · 가드 · 기질 · 보컬 숫자 · 사실 여부는 쓰지 않음.
import { vnClock } from './vn-logic';
import type { AnnualScene } from '../core/annual';
import { pendingLife } from '../core/life-night';
import { Money } from './num';
import type { GameState, Incident } from '../core/model';
import { pressHint } from '../core/press';
import { act, R } from '../game';
import './life.css';
import { SportsLive, SportsPick } from './big/Sports';
import { MaskedScene } from './big/Masked';
import { ExitScreen } from './big/Exit';
import { VnStage } from './VnStage';
import { hasArt } from '../art';
import { storyPath } from './StoryArt';
import { bondView } from '../core/bond-scenes';
import { seenView } from '../core/seen';
import { PRACTICE_BG } from './new-art';
import type { VnLine } from './vn-logic';

type Run = (f: (s: GameState) => unknown) => void;

/** App이 다른 모달이 없을 때 그림. 없으면 null. */
export function LifeOverlay({ s, run }: { s: GameState; run: Run }) {
  const p = pendingLife(s);
  if (!p) return null;
  if (p.kind === 'exit') return <ExitScreen key={`${s.life!.exit!.member}:${s.life!.exit!.day}`} s={s} run={run} />;
  if (p.kind === 'bond') return <BondScene key={`${p.id}:${p.step ?? ''}:${p.day}`} s={s} run={run} />;
  if (p.kind === 'seen') return <SeenScene key={`${p.member}:${p.step}:${p.day}`} s={s} run={run} />;
  if (p.kind === 'sportsInvite') return <SportsPick key={sceneKey(p)} s={s} sc={p} run={run} />;
  if (p.kind === 'sportsResult') return <SportsLive key={sceneKey(p)} s={s} sc={p} run={run} />;
  return <MaskedScene key={sceneKey(p)} s={s} sc={p} run={run} />;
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
    <VnStage enter state={s}
      label={v.title}
      modal="wide"
      art={`bond/${v.id}`}
      chapter={v.title}
      clock={vnClock(s)}
      cast={[{ id: v.member, kind: 'member' }]}
      lines={lines}
      // 「이름 · 관계」는 이름 판과 겹치는 말이라 띄우지 않음(DEC-262). 주제가 있는 알림 줄은 그대로
      banner={v.kicker === '관계' ? undefined : <><p class="life-kicker">{name} · {v.kicker}</p><h2 class="life-title">{v.title}</h2></>}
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

const SEEN_BG = { practice: PRACTICE_BG, studio: 'scene/portrait/recording-booth.webp', field: 'scene/portrait/backstage.webp' } as const;
/** 오늘 직접 본 장면(DEC-341, core/seen.ts): 매니저가 간 방에서 있었던 일. 수치는 바뀌지 않아 보여 줄 값도 없음 */
function SeenScene({ s, run }: { s: GameState; run: Run }) {
  const v = seenView(s);
  if (!v) return null;
  return (
    <VnStage enter state={s}
      label={v.title}
      modal="wide"
      bg={SEEN_BG[v.place]}
      chapter={v.title}
      clock={vnClock(s)}
      cast={[...new Set([v.member, v.with])].map((id) => ({ id, kind: 'member' as const }))}
      lines={v.lines.map(({ who, text, cut }): VnLine => ({ ...(who === '' ? { who, text } : { who, name: who === 'manager' ? '나' : BOND_NAMES[who] ?? who, text }), ...(hasArt(storyPath('seen/' + cut)) ? { storyCut: 'seen/' + cut } : {}) }))}
      choices={(
        <div class="life-bond" data-seen={v.member}>
          {v.done
            ? <button class="primary wide life-ok" onClick={() => run((x) => act.life.seenClose(x))}>확인</button>
            : <div class="opts life-opts">{v.choices.map((c) => <button key={c.id} class="opt" onClick={() => run((x) => act.life.seenPick(x, c.id))}><span>{c.label}</span></button>)}</div>}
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
