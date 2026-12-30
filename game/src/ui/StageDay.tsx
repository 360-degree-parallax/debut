import { background } from './backgrounds';
// 음악방송 날 화면(DEC-204): A 생중계 · 엔딩 고르기 · 컷 / B 대기실 / C 이번 주 순위 · 발표. 가로 전용 · 어두운 톤.
// 규칙 · 판정은 core/stage-day.ts. 여기서는 저장된 결과를 순서대로 그리기만 하고, 숨김 값은 쓰지 않는다.
import { crowdPoints } from '../core/crowd';
import { memberBg } from './member-art';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren, Ref } from 'preact';
import { useSceneMusic } from './scene-music';
import { useCrowd } from './crowd';
import { showCrowd } from './crowd-map';
import { play } from './sfx';
import { useTension } from './tension';
import { SHOWS, fansOf, type WeekRank } from '../core/activity';
import {
  STAGE_TEXT, afterCut, afterStage, answerLocker, chooseEnding, closeShow, endingCards, lastRank, lockerScript, rankShowName,
  sit, toStage, weekBoard, PARTS, type Board, type ShowDay,
} from '../core/stage-day';
import { SKILLS, CORE_SKILLS, type GameState, type SkillId } from '../core/model';
import { roleOf } from '../core/team';
import { render } from '../text/josa';
import { hasArt } from '../art';
import { F, R } from '../game';
import { MemberFace, portraitUrl } from './Face';
import { bustArt } from './new-art';
import { prefersReduced } from './fx-core';
import { haptic } from './haptic';
import { WIN_MS, winArt, winBeats, type WinArt } from './win-screen';
import WIN_ART from '../../data/win-art.json';
import { memberColor, vnClock } from './vn-logic';
import { skillGains } from './team-view';
import { VnStage } from './VnStage';
import { SKILL_LABEL } from '../core/labels';
import { calOf, weekday as weekdayOf } from '../core/calendar';
import { liveView } from '../core/newsong-live';
import { NewSong } from './act/NewSong';
import { Article, Showcase } from './road/Showcase';
import { LastLook } from './LastLook';
import { sceneArt } from './scene-art';
import { PlaceShot } from './PlaceShot';

type Run = (f: (s: GameState) => unknown) => void;
const T = STAGE_TEXT.ui;
const fill = (tpl: string, v: Record<string, string | number>): string => {
  const x = Object.fromEntries(Object.entries(v).map(([k, y]) => [k, String(y)]));
  return render(tpl, x) ?? tpl;
};
const art = (p: string) => ({ backgroundImage: `url(${portraitUrl(p)})` });
/** 멤버 그림 칸: 꺼짐 = art(p) 그대로 */
const who = (p: string, cut: 'face' | 'chest') => ({ ...art(p), ...memberBg(p, cut, { screen: 'story' }) });
const color = (id: string) => memberColor(id)?.bg ?? '#9458ec';
const member = (s: GameState, id: string) => s.members.find((m) => m.id === id);
const showName = (id: string | null) => SHOWS.find((x) => x.id === id)?.name ?? T.showcase;
const skillName = (k: SkillId): string => (SKILL_LABEL as Record<string, string>)[k] ?? k;
const num = (v: number) => v.toLocaleString('ko-KR');

const Screen = ({ kind, children, onClick, label }: { kind: string; children: ComponentChildren; onClick?: (e: Event) => void; label: string }) => (
  <div class={`sd sd-${kind}`} role="dialog" aria-modal="true" aria-label={label} onClick={onClick}>{children}</div>
);
const Bg = ({ path, pos = '50% 20%', shade }: { path: string; pos?: string; shade?: string }) => (
  <><i class="sd-bg" style={{ ...art(sceneArt(path)), backgroundPosition: pos }} />{shade && <i class="sd-bg" style={{ backgroundImage: shade }} />}</>
);
const Live = ({ text }: { text: string }) => <p class="sd-live"><i>{T.live}</i>{text}</p>;
const Go = ({ children, onClick }: { children: ComponentChildren; onClick: () => void }) => (
  <button class="sd-go" onClick={(e) => { e.stopPropagation(); onClick(); }}>{children}</button>
);
const Say = ({ who, text }: { who: string; text: string }) => <p class="sd-say"><b>{who}</b>{text}</p>;

/** 관객 불빛: 보이는 팬 수에 따라 단계(자리는 고정). */
function Sticks({ fans }: { fans: number }) {
  const n = STAGE_TEXT.crowd.reduce((x, [min, count]) => (fans >= min! ? count! : x), 0);
  const at = (i: number, m: number) => ((i * 7919 + 13) % m) / m;
  return (
    <div class="sd-sticks" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} class={`c${i % 3}`} style={{ left: `${at(i, 101) * 100}%`, bottom: `${at(i, 37) * 46 - 10}px`, '--r': `${at(i, 41) * 40 - 20}deg`, animationDelay: `${at(i, 29) * 1.2}s` } as never} />
      ))}
    </div>
  );
}

/** 파트 띠 두세 줄: 곡 파트를 맡은 멤버 차례로. 파트가 없으면 가장 잘하는 실력 이름만. */
function partRows(s: GameState) {
  const rank = { 메인: 3, 리드: 2, 서브: 1 } as Record<string, number>;
  const names = { vocal: '보컬', dance: '댄서', rap: '래퍼' } as const;
  const rows = s.members.map((m) => {
    const parts = roleOf(s, m.id)?.parts ?? {};
    const axis = (['vocal', 'dance', 'rap'] as const).filter((a) => parts[a] && parts[a] !== '서브').sort((a, b) => rank[parts[b]!]! - rank[parts[a]!]!)[0];
    const k: SkillId = axis ?? [...CORE_SKILLS, 'stage' as SkillId].filter((x) => SKILLS.includes(x)).sort((a, b) => m.skills[b] - m.skills[a])[0]!;
    // TEAM 화면과 같은 값(team-view skillGains)
    const g = skillGains(s, m.id).find((x) => x.id === k)!;
    const { gain, grade } = g;
    return {
      id: m.id, weight: axis ? rank[parts[axis]!]! : 0,
      title: axis ? fill(T.partSong, { 이름: m.name, 축: `${parts[axis]}${names[axis]}` }) : m.name,
      sub: fill(gain > 0 ? T.partGain : T.partFlat, { 실력: skillName(k), 결과: grade }), gain,
    };
  });
  return rows.sort((a, b) => b.weight - a.weight || b.gain - a.gain).slice(0, 3);
}

/** A1. */
function Stage({ s, t, label, next, quick }: { s: GameState; t: ShowDay; label: string; next: () => void; quick?: () => void }) {
  const fans = s.activity ? fansOf(s.activity, s, R) : { core: 0, light: 0 };
  useCrowd(showCrowd(fans.core + fans.light), label);
  const chat = STAGE_TEXT.liveChat as { name: string; text: string }[];
  return (
    <Screen kind="stage" label={label} onClick={next}>
      <Bg path={GROUP} pos="50% 20%" shade="linear-gradient(#120c2466,#120c2400 26%,#120c2400 50%,#120c24e6 92%)" />
      <Live text={label} />
      {chat.slice(0, 2).map((c, i) => <div class={`sd-chat n${i}`} key={c.name}><Say who={c.name} text={c.text} /></div>)}
      <Sticks fans={fans.core + fans.light} />
      <ol class="sd-parts">
        {partRows(s).map((p, i) => (
          <li key={p.id} style={{ '--c': color(p.id), animationDelay: `${i * 2.4}s` } as never} class={i === 0 ? 'first' : ''}>
            <i style={who(`roster/pixel/vn-1221/${p.id}.png`, 'face')} />
            <span><b>{p.title}</b><small>{p.sub}{p.gain > 0 && <em>+{num(p.gain)}</em>}</small></span>
          </li>
        ))}
      </ol>
      <div class="sd-foot">
        {quick && <button class="sd-skip" onClick={(e) => { e.stopPropagation(); quick(); }}>{T.quick}</button>}
        <Go onClick={next}>{T.tapNext}</Go>
      </div>
    </Screen>
  );
}

function Pick({ s, run }: { s: GameState; run: Run }) {
  const grew = (id: string) => {
    const top = [...skillGains(s, id)].sort((a, b) => b.gain - a.gain)[0];
    return top && top.gain > 0 ? skillName(top.id) : null;
  };
  const cards = endingCards(s, R, grew);
  return (
    <Screen kind="pick" label={T.pickTitle}>
      <Bg path={GROUP} pos="50% 20%" shade="linear-gradient(#120c24cc,#120c24cc)" />
      <Live text={T.soon} />
      <h2 class="sd-head">{T.pickTitle}</h2>
      <div class={`sd-cams n${cards.length}`}>
        {cards.map((c) => (
          <button key={c.id} class="sd-cam" data-sfx="shutter" style={{ '--c': color(c.members[0]!) } as never} onClick={() => run((x) => chooseEnding(x, R, c.id))}>
            <span class="sd-faces">{c.members.map((id) => <i key={id} style={who(`roster/pixel/vn-1221/${id}.png`, 'chest')} />)}</span>
            <span class="sd-cam-text"><b>{c.name}</b><small>{c.reason}</small></span>
          </button>
        ))}
      </div>
    </Screen>
  );
}

const PLACE = 'scene/portrait/backstage.webp';
const GROUP = 'art/stand/four-stage.webp';
/** 새 그림 한 장이 있는 사람. 태건은 반신을 장소 위에 세움 */
const CARD: Record<string, { path: string; pos: string }> = {
  T01: { path: 'activity-cards/C13.webp', pos: '50% 20%' },
  T02: { path: 'art/story/settle-T02.webp', pos: '46% 20%' },
  T03: { path: 'activity-cards/C05.webp', pos: '48% 20%' },
  T20: { path: 'activity-cards/A11.webp', pos: '50% 22%' },
};
type Pic = { path: string; solo?: string; pos: string };

/** 엔딩 큰 그림. 새 그림(E01 · E03)이 생기면 자동으로 씀. 그 전에는 장소 위에 새 멤버(옛 그림은 쓰지 않음). */
function endingArt(id: string | undefined): Pic {
  // 두 사람: 큰 컷은 두 사람 그림을 나란히(Cut)
  if (id === 'T20' || id === 'duo') return CARD.T20!;
  if (id === 'T01' || id === 'T02' || id === 'T03') {
    const own = `activity-cards/E${id.slice(1)}.webp`;
    return hasArt(own) ? { path: own, pos: '50% 22%' } : { path: PLACE, solo: id, pos: '50% 40%' };
  }
  return { path: GROUP, pos: '50% 20%' };
}

/** 이번 주 무대 카드: 카드마다 다른 그림. 같은 그림이 겹치면 반신(단체는 돌아가며 한 사람)으로. */
function ticketArt(picks: (string | undefined)[], ids: string[]): Pic[] {
  const used = new Set<string>();
  const solo = (id: string): Pic => ({ path: PLACE, solo: id, pos: '50% 40%' });
  return picks.map((pick) => {
    const id = pick === 'duo' ? 'T20' : pick;
    const own = id ? CARD[id] : undefined;
    let pic: Pic = own ?? { path: GROUP, pos: '50% 20%' };
    if (used.has(pic.path)) pic = solo(own && id ? id : ids.find((x) => !used.has(x)) ?? ids[0]!);
    used.add(pic.solo ?? pic.path);
    return pic;
  });
}

function Cut({ s, t, run }: { s: GameState; t: ShowDay; run: Run }) {
  const id = t.pick?.id;
  const pic = endingArt(id);
  const name = id === 'duo' ? T.duoName : id ? member(s, id)?.name ?? '' : s.group.name;
  const head = t.kind === 'showcase' ? T.showcase : fill(T.ending, { 쇼: showName(t.show) });
  const buzz = t.pick?.buzz ? s.feed?.buzz?.find((b) => b.id === t.pick!.buzz) : undefined;
  const says = buzz?.excerpt?.slice(0, 3) ?? [];
  const pop = crowdPoints(t.popularity, 'popularity', R), now = crowdPoints(s.group.popularity, 'popularity', R);
  const mot = t.pick && t.pick.motivation > 0 ? { name, by: t.pick.motivation } : null;
  return (
    <Screen kind="cut" label={head}>
      {id === 'duo'
        ? <><i class="sd-half l" style={art(CARD.T20!.path)} /><i class="sd-half r" style={art(CARD.T02!.path)} /></>
        : pic.solo ? <PlaceShot pic={{ place: pic.path, who: [pic.solo], pos: pic.pos }} y={.36} iw={.62} cls="sd-over" />
        : pic.path === GROUP ? <i class="sd-bg sd-group" style={art(GROUP)} />
        : <Bg path={pic.path} pos={pic.pos} />}
      <i class="sd-bg sd-cut-shade" />
      <h2 class="sd-title"><small>{head}</small>{name}</h2>
      <div class="sd-side">
        <div class="sd-says">
          {says.length ? says.map((x, i) => <Say key={i} who={T.pulse} text={x} />) : <Say who={head} text={t.line} />}
        </div>
        {now !== pop && <p class="sd-up"><span>{T.popularity}<em>{pop} → {now}</em></span><u><i style={{ width: `${Math.min(100, s.group.popularity)}%` }} /></u></p>}
        {now === pop && mot && <p class="sd-up"><span>{fill(T.motivation, { 이름: mot.name })}<em>+{mot.by}</em></span></p>}
        {now !== pop && mot && <p class="sd-up slim"><span>{fill(T.motivation, { 이름: mot.name })}<em>+{mot.by}</em></span></p>}
        <Go onClick={() => run((x) => afterCut(x, R))}>{T.leave}</Go>
      </div>
    </Screen>
  );
}

function Strip({ t, at }: { t: ShowDay; at: number }) {
  const times = STAGE_TEXT.times[t.kind === 'prerec' ? 'prerec' : 'live'];
  return (
    <ol class="sd-strip">
      {T.strip.map((n, i) => <li key={n} class={i < at ? 'done' : i === at ? 'on' : ''}>{i === at && <em>{times[i]}</em>}{n}</li>)}
    </ol>
  );
}
function note(s: GameState, t: ShowDay, id: string): string {
  if (t.locker?.reason === 'duo') return (member(s, id)?.state.stamina ?? 100) < R.studio.lowStamina ? T.lowStamina : T.beforeStage;
  return (t.locker && lockerScript(t.locker.reason, id)?.note) || T.beforeStage;
}

const SEAT_BG = background('BG57-02');

/** 그림 속 자리 순서대로. 자리가 없는 멤버는 고른 간격. */
function seated(s: GameState) {
  const seats = sceneArt(SEAT_BG) === SEAT_BG ? STAGE_TEXT.seats : STAGE_TEXT.seatsStand;
  const at = (id: string, i: number) => (seats.find((x) => x[0] === id)?.[1] as number | undefined) ?? ((i + 0.5) / s.members.length) * 100;
  return s.members.map((m, i) => ({ m, x: at(m.id, i) })).sort((a, b) => a.x - b.x);
}

function Seat({ s, t, run }: { s: GameState; t: ShowDay; run: Run }) {
  return (
    <Screen kind="seat" label={T.seatTitle}>
      <Bg path={SEAT_BG} pos="50% 26%" shade="linear-gradient(#120c24b8,#120c2411 26%,#120c2400 50%,#120c24d9)" />
      <Strip t={t} at={1} />
      <div class="sd-seats">
        {seated(s).map(({ m, x: at }) => {
          const open = t.locker!.members.includes(m.id);
          return (
            <button key={m.id} data-member={m.id} disabled={!open} style={{ '--c': color(m.id), '--x': at } as never} onClick={() => run((x) => sit(x, m.id))}>
              <b>{m.name}</b>{open && <small>{note(s, t, m.id)}</small>}
            </button>
          );
        })}
      </div>
      <h2 class="sd-ask">{T.seatTitle}</h2>
      <button class="sd-skip sd-corner" onClick={() => run((x) => sit(x, null))}>{T.toStage}</button>
    </Screen>
  );
}

function Locker({ s, t, run }: { s: GameState; t: ShowDay; run: Run }) {
  const id = t.locker!.sat!;
  const m = member(s, id);
  const script = lockerScript(t.locker!.reason, id);
  // 두 사람 질문(DEC-182)은 화면 말만. 멤버 대사는 _todo codex
  const line = script ? { who: id, name: m?.name ?? '', text: script.line } : { who: '', name: m?.name ?? '', text: T.duoAsk };
  const choices = script
    ? script.answers.map((a) => ({ id: a.id, label: a.label }))
    : [{ id: 'duo', label: T.duoBoth }, { id: 'solo', label: T.duoSolo }];
  return (
    <VnStage state={s} fixedOutfit="stage-day" key={`locker-${t.day}`} label={T.strip[1]!} chapter={T.strip[1]!} clock={vnClock({ day: s.day, minute: Number(STAGE_TEXT.times[t.kind === 'prerec' ? 'prerec' : 'live'][1]!.slice(0, 2)) * 60 })} modal="wide" class="sd-vn" book={false}
      bg={PLACE} cast={[{ id, kind: 'member' as const }]} lines={[line]}
      choices={<div class="choices">{choices.map((c) => <button key={c.id} class="choice" onClick={() => run((x) => answerLocker(x, c.id))}><span class="c-label">{c.label}</span></button>)}</div>} />
  );
}

function Backstage({ s, t, run }: { s: GameState; t: ShowDay; run: Run }) {
  const id = t.locker!.sat!;
  const script = lockerScript(t.locker!.reason, id);
  const after = script?.answers.find((a) => a.id === t.locker!.answer)?.after ?? (t.locker!.answer === 'solo' ? T.duoDropped : T.duoKept);
  return (
    <Screen kind="backstage" label={T.strip[2]!}>
      <Bg path={background('BG39-02')} pos="50% 50%" shade="linear-gradient(#120c2499,#120c2400 34%,#120c2400 58%,#120c24d9)" />
      <Strip t={t} at={2} />
      <div class="sd-msg" style={{ '--c': color(id) } as never}>
        <i style={who(`roster/pixel/vn-1221/${id}.png`, 'face')} />
        <p><b>{member(s, id)?.name}</b>{after}</p>
      </div>
      <div class="sd-foot"><Go onClick={() => run(toStage)}>{T.watch}</Go></div>
    </Screen>
  );
}

const PART_CLASS = ['p0', 'p1', 'p2', 'p3'];
/** 칸 게이지. parts가 있으면 음원 → 앨범 → 방송 → 투표 차례로 색을 나눠 칠함. */
function Cells({ v, max, n, parts, one }: { v: number; max: number; n: number; parts?: number[]; one?: number }) {
  const on = Math.round((Math.min(v, max) / max) * n);
  const all = parts?.reduce((a, b) => a + b, 0) || 1;
  return <u class="sd-cells" aria-hidden="true">{Array.from({ length: n }, (_, i) => {
    let cls = i < on ? (one === undefined ? 'r' : PART_CLASS[one]!) : '';
    if (cls && parts) {
      let sum = 0;
      cls = PART_CLASS[parts.findIndex((q) => { sum += q; return i < (on * sum) / all; })] ?? 'p3';
    }
    return <i key={i} class={cls} />;
  })}</u>;
}

export function WeekBoard({ b, s, close }: { b: Board; s: GameState; close: () => void }) {
  const max = Math.max(1, ...b.teams.map((t) => t.score)) * 1.08;
  const title = b.count ? fill(T.boardTitle, { n: b.count }) : T.boardTitleNone;
  const pics = ticketArt(b.shows.map((x) => (x.done ? x.pick ?? undefined : undefined)), s.members.map((m) => m.id));
  return (
    <Screen kind="board" label={title}>
      <h2 class="sd-board-head">{title}</h2>
      <ol class="sd-tickets">
        {b.shows.map((x, i) => {
          const pic = pics[i]!;
          return (
            <li key={x.day} class={`${x.done ? '' : 'no'} ${x.day === s.day ? 'on' : ''}`} style={x.done && !pic.solo ? { ...art(pic.path), backgroundPosition: pic.pos } : undefined}>
              {x.done && pic.solo && <PlaceShot pic={{ place: pic.path, who: [pic.solo] }} y={.36} iw={1.05} cap={1.4} />}
              <span><small>{weekday(s, x.day)}{x.done && <em>+{num(x.score)}</em>}</small>{x.name}</span>
            </li>
          );
        })}
      </ol>
      <ul class="sd-race">
        {b.teams.map((t) => (
          <li key={t.name} class={t.us ? 'us' : ''}>
            <span>{t.name}</span>
            <Cells v={t.score} max={max} n={46} parts={t.parts ?? undefined} />
            <b>{num(t.score)}</b>
          </li>
        ))}
      </ul>
      <div class="sd-board-side">
        <p><small>{b.rank === 1 ? T.lead : T.toFirst}</small>{fill(T.points, { n: num(b.gap) })}</p>
        <Go onClick={close}>{T.go}</Go>
      </div>
    </Screen>
  );
}
const weekday = (s: GameState, day: number) => T.weekday[weekdayOf(day, calOf(s, F))];

/** 1위 화면의 네 칸. 4인 그림이면 한 장 위에 덮개만 칸으로 나눔. lit = 왼쪽부터 켜진 칸 수 */
function Panels({ art: a, lit }: { art: WinArt; lit: number }) {
  return (
    <div class="sd-panels" aria-hidden="true">
      {a.four && <img class="sd-four" alt="" draggable={false} src={portraitUrl(a.four)} />}
      {a.panels.map(({ id, art: card }, i) => (
        <div key={id} class={`sd-panel ${i < lit ? 'on' : ''}`} data-man={id} style={{ '--i': i, '--n': a.panels.length } as never}>
          {a.four ? null : card
            ? <img alt="" draggable={false} src={portraitUrl(card.src)} style={{ '--fx': card.face[0], '--fy': card.face[1], '--z': card.zoom } as never} />
            : hasArt(bustArt(id)) ? <i class="sd-panel-half" style={who(bustArt(id), 'chest')} /> : <span class="sd-panel-face"><MemberFace id={id} size={120} /></span>}
          <b />
        </div>
      ))}
    </div>
  );
}

/** 1위 뒤 앵콜: 판정 없는 축하 무대. 네 사람 그림 · 응원봉 · 닫기. */
function Encore({ s, a, close, btn }: { s: GameState; a: WinArt; close: (e: Event) => void; btn: Ref<HTMLButtonElement> }) {
  const fans = s.activity ? fansOf(s.activity, s, R) : { core: 0, light: 0 };
  const title = fill(T.encoreTitle, { 그룹: s.group.name });
  useCrowd(showCrowd(fans.core + fans.light), title);
  return (
    <Screen kind="encore" label={title} onClick={close}>
      {a.full ? <Bg path={WIN_ART.encore} pos="50% 30%" /> : <Panels art={a} lit={a.panels.length} />}
      <i class="sd-bg sd-encore-shade" />
      <Sticks fans={fans.core + fans.light} />
      <h2 class="sd-encore-title">{title}</h2>
      <button type="button" ref={btn} class="sd-encore-close px-btn-main" onClick={close}>{T.close}</button>
    </Screen>
  );
}

/** C2 → C3(1위) / C4. 후보가 아니면 C4만. */
export function RankShow({ s, r, close }: { s: GameState; r: WeekRank; close: () => void }) {
  const candidate = !!r.parts && !!r.podium && (r.rank <= 3 || r.nominee);
  const [step, setStep] = useState<'draw' | 'result' | 'encore'>(candidate ? 'draw' : 'result');
  const [done, setDone] = useState(false);
  // 막대가 차는 정도(0~1). 2.4초에 다 참. 누르면 끝까지.
  const [fillAt, setFill] = useState(() => (prefersReduced() ? 1 : 0));
  useEffect(() => {
    if (step !== 'draw') return;
    if (done || prefersReduced()) { setFill(1); setDone(true); return; }
    const t0 = performance.now();
    const tick = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / 2400);
      setFill(p);
      if (p >= 1) { clearInterval(tick); setDone(true); }
    }, 60);
    return () => clearInterval(tick);
  }, [step, done]);
  const winning = r.win && step === 'result';
  const cast = winArt(s.members.map((m) => m.id), hasArt);
  // 첫 1위 화면의 박자. 「움직임 줄이기」면 마지막부터
  const beats = winBeats(!!r.first, cast.panels.length);
  const [at, setAt] = useState(() => (prefersReduced() ? beats.length - 1 : 0));
  const beat = beats[Math.min(at, beats.length - 1)]!;
  const word = winning && beat.word;
  useEffect(() => {
    if (!winning || beat.done) return;
    const id = setTimeout(() => setAt(at + 1), beat.ms);
    return () => clearTimeout(id);
  }, [winning, at]);
  // 마지막 모습이 된 직후(앵콜은 뜬 직후)에는 연타가 버튼까지 가지 않게 잠깐 막음
  const ready = winning && beat.done ? 'win' : step === 'encore' ? 'encore' : '';
  const armed = useRef('');
  const main = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    armed.current = '';
    if (!ready) return;
    const id = setTimeout(() => { armed.current = ready; main.current?.focus({ preventScroll: true }); }, WIN_MS.guard);
    return () => clearTimeout(id);
  }, [ready]);
  const press = (f: () => void) => (e: Event) => { e.stopPropagation(); if (armed.current === ready) f(); };
  const skip = () => setAt(beats.length - 1);
  useEffect(() => {
    if (!winning && step !== 'encore') return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.repeat) e.preventDefault(); // 누르고 있는 키가 다음 화면까지 넘기지 않게
      else if (winning && !beat.done) { e.preventDefault(); skip(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [winning, step, beat.done]);
  const prev = lastRank(s, r);
  const show = rankShowName(s, r);
  // 1위 음악 · 효과음 · 함성은 글자가 뜨는 순간. 그 전까지는 조용히
  const quiet = winning && !beat.word;
  useSceneMusic(step === 'draw' || quiet ? 'rank-draw' : step === 'encore' ? 'rank-encore' : r.win ? 'rank-win' : 'rank-lose');
  useTension(step === 'draw' ? (done ? 'hush' : 'build') : quiet ? 'hush' : null);
  useCrowd(step !== 'result' ? null : r.win ? (word ? 'win' : null) : candidate ? 'warm' : null, step, r.win ? 0 : 120);
  const sounded = useRef(false);
  useEffect(() => {
    if (step !== 'result' || (r.win && !word) || sounded.current) return;
    sounded.current = true;
    if (candidate) play(r.win ? 'trophy' : 'notify');
    if (r.first) haptic('celebrate');
  }, [step, word]);
  // 읽어 주기는 마지막 모습에서 한 번
  const [spoken, speak] = useState('');
  const fans = (r.fans ?? 0) - (prev?.fans ?? ((s.activity?.startFans.core ?? 0) + (s.activity?.startFans.light ?? 0)));
  const sub = fill(T.winSub, { 그룹: s.group.name, n: Math.floor((r.day - (s.company.debutDay ?? r.day)) / 7) + 1 });
  const headline = r.first ? T.firstWin : T.win;
  const gained = fans > 0 ? fill(T.people, { n: num(fans) }) : '';
  useEffect(() => {
    if (ready === 'win') speak([headline, sub, gained && `${T.newFans} ${gained}`].filter(Boolean).map((x) => `${x}.`).join(' '));
  }, [ready]);
  if (step === 'draw') {
    const mine = { name: s.group.name, pts: r.total!, us: true };
    const teams = r.podium!.some((t) => t.us) ? r.podium! : [...r.podium!.slice(0, 2), mine];
    const us = teams.find((t) => t.us)!;
    const shown = Math.round(us.pts * fillAt);
    // 1위인 주만 2위 자리에서 시작해, 총점이 상대를 넘는 순간 한 칸 올라감. 순위는 이미 정해진 그대로.
    const second = teams[1];
    const below = teams[0] === us && !!second && shown <= second.pts && !done;
    const slot = (i: number) => (below && i < 2 ? 1 - i : i);
    const max = Math.max(1, ...teams.map((t) => t.pts)) * 1.04;
    let left = shown;
    const parts = (r.parts ?? []).map((v) => { const x = Math.max(0, Math.min(v, left)); left -= x; return x; });
    return (
      <Screen kind="draw" label={T.rankHead} onClick={() => (done ? setStep('result') : setDone(true))}>
        <Bg path={GROUP} pos="50% 20%" shade="linear-gradient(#120c24e0,#120c2400 26%)" />
        <h2 class="sd-draw-head">{show || T.rankHead}{show && <small>{T.rankHead}</small>}</h2>
        <ol class={`sd-ranks ${done ? 'done' : ''}`}>
          {teams.map((t, i) => (
            <li key={t.name} class={t.us ? 'us' : ''} style={{ '--i': slot(i) } as never}>
              <p><em>{slot(i) + 1}</em><span>{t.name}</span><b>{num(t.us ? shown : t.pts)}</b></p>
              <Cells v={t.us ? shown : t.pts} max={max} n={49} parts={t.us ? parts : undefined} />
              {t.us && <dl>{(r.parts ?? []).map((_, k) => <div key={k}><dt class={PART_CLASS[k]}>{T.parts[PARTS[k]!]}</dt><dd>{num(parts[k]!)}</dd></div>)}</dl>}
            </li>
          ))}
        </ol>
        <p class="sd-hint">{done ? (r.rank === 1 && teams[0] === us ? T.climbed : T.tapNext) : T.skipDraw}</p>
      </Screen>
    );
  }
  if (step === 'encore') return <Encore s={s} a={cast} close={press(close)} btn={main} />;
  if (r.win) {
    const lead = headline.endsWith(T.win) ? headline.slice(0, -T.win.length) : '';
    return (
      <Screen kind={`win ${r.first ? 'first' : ''} ${beat.dark ? 'dark' : ''} ${beat.word ? 'word' : ''} ${beat.done ? 'done' : ''}`} label={headline} onClick={skip}>
        <Panels art={cast} lit={beat.lit} />
        <i class="sd-bg sd-win-shade" />
        <div class="sd-win-foot">
          <h2 class="sd-win-word">{lead}<em>{headline.slice(lead.length)}</em></h2>
          {beat.done && (
            <>
              <div class="sd-win-lines">
                <p>{sub}</p>
                {gained && <p class="sd-win-fans">{T.newFans} <b>{gained}</b></p>}
              </div>
              <button type="button" ref={main} class="sd-win-go px-btn-main" onClick={press(() => setStep('encore'))}>{T.encore}</button>
            </>
          )}
        </div>
        {beat.done && <button type="button" class="sd-win-close" onClick={press(close)}>{T.close}</button>}
        <p class="sd-sr" role="status">{spoken}</p>
      </Screen>
    );
  }
  const top = r.podium?.[0];
  const max = Math.max(1, ...(r.parts ?? []), ...(prev?.parts ?? [])) * 1.3;
  return (
    <Screen kind="lose" label={fill(T.thisRank, { n: r.rank })}>
      <Bg path={GROUP} pos="30% 20%" shade="linear-gradient(#120c24e0,#120c2400 26%,#120c2400 52%,#120c24e6)" />
      <h2 class="sd-title big"><small>{prev ? fill(T.lastRank, { n: prev.rank }) : T.firstWeek}</small>{fill(T.thisRank, { n: r.rank })}</h2>
      <div class="sd-side">
        {top && r.total != null && <p class="sd-gap">{fill(T.gapTo, { 상대: top.name, n: num(Math.max(1, top.pts - r.total)) })}</p>}
        <ul class="sd-rows">
          {(r.parts ?? []).map((v, i) => {
            const d = prev?.parts ? v - prev.parts[i]! : null;
            return (
              <li key={i}><span>{T.parts[PARTS[i]!]}</span><Cells v={v} max={max} n={18} one={i} /><b>{num(v)}</b>
                <small class={d != null && d < 0 ? 'down' : ''}>{d == null ? '' : fill(T.lastDiff, { 남은: `${d >= 0 ? '+' : '−'}${num(Math.abs(d))}` })}</small></li>
            );
          })}
        </ul>
        <div class="sd-row"><Go onClick={close}>{T.nextWeek}</Go></div>
      </div>
    </Screen>
  );
}

/** 오늘 무대 화면(A · B · C1). ActivityOverlay가 부름. */
export function ShowOverlay({ s, run }: { s: GameState; run: Run }) {
  const t = s.activity!.today!;
  useSceneMusic(`show-${t.step}`);
  // DEC-219 쇼케이스는 전용 화면, 데뷔 쇼케이스 뒤에는 첫 기사 사진
  if (t.step === 'article') return <Article s={s} t={t} run={run} ok={T.leave} />;
  // DEC-351 결과 화면 앞에 한 번: 공개 전 라이브
  if (liveView(s)) return <NewSong s={s} run={run} />;
  if (t.kind === 'showcase' && (t.step === 'live' || t.step === 'cut')) return <Showcase s={s} t={t} run={run} label={T.showcase} ok={T.leave} />;
  if (t.step === 'seat') return <Seat s={s} t={t} run={run} />;
  if (t.step === 'locker') return <Locker s={s} t={t} run={run} />;
  if (t.step === 'backstage') return <Backstage s={s} t={t} run={run} />;
  if (t.step === 'live') return <Stage s={s} t={t} label={showName(t.show)} next={() => run((x) => afterStage(x, R))} quick={t.kind === 'showcase' ? undefined : () => run((x) => afterStage(x, R, true))} />;
  if (t.step === 'pick') return <Pick s={s} run={run} />;
  if (t.step === 'cut') return <Cut s={s} t={t} run={run} />;
  if (t.step === 'lookAsk' || t.step === 'lookReplay' || t.step === 'lookLater') return <LastLook t={t} step={t.step} run={run} />;
  const b = weekBoard(s, R);
  if (!b) return null;
  return <WeekBoard b={b} s={s} close={() => run(closeShow)} />;
}

/** 오늘 화면의 「이번 주 순위」 → C1(읽기만). */
export function WeekBoardButton({ s }: { s: GameState }) {
  const [open, setOpen] = useState(false);
  const b = open ? weekBoard(s, R) : null;
  return (
    <>
      <button class="sd-open" onClick={() => setOpen(true)}>{T.rankOpen}</button>
      {b && <WeekBoard b={b} s={s} close={() => setOpen(false)} />}
    </>
  );
}
