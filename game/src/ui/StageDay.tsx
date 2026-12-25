// 음악방송 날 화면(DEC-204): A 생중계 · 엔딩 고르기 · 컷 / B 대기실 / C 이번 주 순위 · 발표. 가로 전용 · 어두운 톤.
// 규칙 · 판정은 core/stage-day.ts. 여기서는 저장된 결과를 순서대로 그리기만 하고, 숨김 값은 쓰지 않는다.
import { memberBg } from './member-art';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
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
import { portraitUrl } from './Face';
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

type Run = (f: (s: GameState) => unknown) => void;
const T = STAGE_TEXT.ui;
const fill = (tpl: string, v: Record<string, string | number>): string => {
  const x = Object.fromEntries(Object.entries(v).map(([k, y]) => [k, String(y)]));
  return render(tpl, x) ?? tpl;
};
const art = (p: string) => ({ backgroundImage: `url(${portraitUrl(p)})` });
/** 멤버 그림 칸: 꺼짐 = art(p) 그대로 */
const who = (p: string, cut: 'face' | 'chest') => ({ ...art(p), ...memberBg(p, cut) });
const color = (id: string) => memberColor(id)?.bg ?? '#9458ec';
const member = (s: GameState, id: string) => s.members.find((m) => m.id === id);
const showName = (id: string | null) => SHOWS.find((x) => x.id === id)?.name ?? T.showcase;
const skillName = (k: SkillId): string => (SKILL_LABEL as Record<string, string>)[k] ?? k;
const num = (v: number) => v.toLocaleString('ko-KR');

const Screen = ({ kind, children, onClick, label }: { kind: string; children: ComponentChildren; onClick?: () => void; label: string }) => (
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

/** A1. encore = 1위 뒤 다시 보기(색종이, 판정 없음). */
function Stage({ s, t, label, next, quick, encore }: { s: GameState; t?: ShowDay; label: string; next: () => void; quick?: () => void; encore?: boolean }) {
  const fans = s.activity ? fansOf(s.activity, s, R) : { core: 0, light: 0 };
  useCrowd(showCrowd(fans.core + fans.light), label);
  const chat = STAGE_TEXT.liveChat as { name: string; text: string }[];
  return (
    <Screen kind="stage" label={label} onClick={next}>
      <Bg path="activity-cards/A09.webp" pos="50% 16%" shade="linear-gradient(#120c2466,#120c2400 26%,#120c2400 50%,#120c24e6 92%)" />
      <Live text={label} />
      {chat.slice(0, 2).map((c, i) => <div class={`sd-chat n${i}`} key={c.name}><Say who={c.name} text={c.text} /></div>)}
      <Sticks fans={fans.core + fans.light} />
      {encore && <Confetti />}
      <ol class="sd-parts">
        {partRows(s).map((p, i) => (
          <li key={p.id} style={{ '--c': color(p.id), animationDelay: `${i * 2.4}s` } as never} class={i === 0 ? 'first' : ''}>
            <i style={who(`roster/pixel/vn-1221/${p.id}.png`, 'face')} />
            <span><b>{p.title}</b><small>{p.sub}{p.gain > 0 && <em>+{num(p.gain)}</em>}</small></span>
          </li>
        ))}
      </ol>
      <div class="sd-foot">
        {quick && t && <button class="sd-skip" onClick={(e) => { e.stopPropagation(); quick(); }}>{T.quick}</button>}
        <Go onClick={next}>{encore ? T.close : T.tapNext}</Go>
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
      <Bg path="activity-cards/A09.webp" pos="50% 30%" shade="linear-gradient(#120c24cc,#120c24cc)" />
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

/** 엔딩 큰 그림. 새 그림(E01 · E03)이 생기면 자동으로 씀. */
function endingArt(id: string | undefined): { path: string; over?: string; pos: string } {
  // 두 사람: 큰 컷은 두 사람의 있는 그림을 나란히(Cut). 작은 카드에는 준희 그림. V 컷은 결과 카드 · BUZZ에 그대로
  if (id === 'T20' || id === 'duo') return { path: 'activity-cards/A11.webp', pos: '50% 22%' };
  if (id === 'T02') return { path: 'activity-cards/A10.webp', pos: '55% 28%' };
  if (id === 'T01' || id === 'T03') {
    const own = `activity-cards/E${id.slice(1)}.webp`;
    return hasArt(own) ? { path: own, pos: '50% 22%' } : { path: 'activity-cards/A09.webp', over: `art/link-live/${id}.webp`, pos: '50% 30%' };
  }
  return { path: 'activity-cards/A09.webp', pos: '50% 16%' };
}

function Cut({ s, t, run }: { s: GameState; t: ShowDay; run: Run }) {
  const id = t.pick?.id;
  const pic = endingArt(id);
  const name = id === 'duo' ? T.duoName : id ? member(s, id)?.name ?? '' : s.group.name;
  const head = t.kind === 'showcase' ? T.showcase : fill(T.ending, { 쇼: showName(t.show) });
  const buzz = t.pick?.buzz ? s.feed?.buzz?.find((b) => b.id === t.pick!.buzz) : undefined;
  const says = buzz?.excerpt?.slice(0, 3) ?? [];
  const pop = Math.round(t.popularity * 10) / 10, now = Math.round(s.group.popularity * 10) / 10;
  const mot = t.pick && t.pick.motivation > 0 ? { name, by: t.pick.motivation } : null;
  return (
    <Screen kind="cut" label={head}>
      {id === 'duo'
        ? <><i class="sd-half l" style={art('activity-cards/A11.webp')} /><i class="sd-half r" style={art('activity-cards/A10.webp')} /></>
        : <Bg path={pic.path} pos={pic.pos} />}
      {pic.over && <img class="sd-over" src={portraitUrl(pic.over)} alt="" />}
      <i class="sd-bg sd-cut-shade" />
      <h2 class="sd-title"><small>{head}</small>{name}</h2>
      <div class="sd-side">
        <div class="sd-says">
          {says.length ? says.map((x, i) => <Say key={i} who={T.pulse} text={x} />) : <Say who={head} text={t.line} />}
        </div>
        {now !== pop && <p class="sd-up"><span>{T.popularity}<em>{pop} → {now}</em></span><u><i style={{ width: `${Math.min(100, now)}%` }} /></u></p>}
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

/** 그림 속 자리 순서대로. 자리가 없는 멤버는 고른 간격. */
function seated(s: GameState) {
  const at = (id: string, i: number) => (STAGE_TEXT.seats.find((x) => x[0] === id)?.[1] as number | undefined) ?? ((i + 0.5) / s.members.length) * 100;
  return s.members.map((m, i) => ({ m, x: at(m.id, i) })).sort((a, b) => a.x - b.x);
}

function Seat({ s, t, run }: { s: GameState; t: ShowDay; run: Run }) {
  return (
    <Screen kind="seat" label={T.seatTitle}>
      <Bg path="art/story/w13.webp" pos="50% 26%" shade="linear-gradient(#120c24b8,#120c2411 26%,#120c2400 50%,#120c24d9)" />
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
      bg="activity-cards/A10.webp" cast={[{ id, kind: 'member' as const }]} lines={[line]}
      choices={<div class="choices">{choices.map((c) => <button key={c.id} class="choice" onClick={() => run((x) => answerLocker(x, c.id))}><span class="c-label">{c.label}</span></button>)}</div>} />
  );
}

function Backstage({ s, t, run }: { s: GameState; t: ShowDay; run: Run }) {
  const id = t.locker!.sat!;
  const script = lockerScript(t.locker!.reason, id);
  const after = script?.answers.find((a) => a.id === t.locker!.answer)?.after ?? (t.locker!.answer === 'solo' ? T.duoDropped : T.duoKept);
  return (
    <Screen kind="backstage" label={T.strip[2]!}>
      <Bg path="scene/home-stage.webp" pos="50% 66%" shade="linear-gradient(#120c2499,#120c2400 34%,#120c2400 58%,#120c24d9)" />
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
export function WeekBoard({ b, s, close }: { b: Board; s: GameState; close: () => void }) {
  const max = Math.max(1, ...b.teams.map((t) => t.score));
  const title = b.count ? fill(T.boardTitle, { n: b.count }) : T.boardTitleNone;
  return (
    <Screen kind="board" label={title}>
      <h2 class="sd-board-head">{title}</h2>
      <ol class="sd-tickets">
        {b.shows.map((x) => {
          const pic = endingArt(x.pick ?? undefined);
          return (
            <li key={x.day} class={`${x.done ? '' : 'no'} ${x.day === s.day ? 'on' : ''}`} style={x.done ? art(pic.over ?? pic.path) : undefined}>
              {x.done && <em>+{num(x.score)}</em>}
              <span><small>{weekday(s, x.day)}</small>{x.name}</span>
            </li>
          );
        })}
      </ol>
      <ul class="sd-race">
        {b.teams.map((t) => (
          <li key={t.name} class={t.us ? 'us' : ''}>
            <span>{t.name}</span>
            <u>{t.parts ? t.parts.map((v, i) => <i key={i} class={PART_CLASS[i]} style={{ width: `${(v / max) * 100}%` }} />) : <i style={{ width: `${(t.score / max) * 100}%` }} />}</u>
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

function Confetti() {
  return <div class="sd-confetti" aria-hidden="true">{Array.from({ length: 40 }, (_, i) => <i key={i} class={`c${i % 4}`} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 70}%`, animationDelay: `${(i % 10) / 8}s` }} />)}</div>;
}

/** C2 → C3(1위) / C4. 후보가 아니면 C4만. */
export function RankShow({ s, r, close }: { s: GameState; r: WeekRank; close: () => void }) {
  const candidate = !!r.parts && !!r.podium && (r.rank <= 3 || r.nominee);
  const [step, setStep] = useState<'draw' | 'result' | 'encore'>(candidate ? 'draw' : 'result');
  const [done, setDone] = useState(false);
  useEffect(() => { if (step !== 'draw') return; const id = setTimeout(() => setDone(true), 2800); return () => clearTimeout(id); }, [step]);
  const prev = lastRank(s, r);
  const show = rankShowName(s, r);
  useSceneMusic(step === 'draw' ? 'rank-draw' : step === 'encore' ? 'rank-encore' : r.win ? 'rank-win' : 'rank-lose');
  useTension(step !== 'draw' ? null : done ? 'hush' : 'build');
  useCrowd(step === 'result' ? (r.win ? 'win' : candidate ? 'warm' : null) : null, step, 120);
  const shown = useRef(false); // 앙코르를 보고 돌아왔을 때는 다시 울리지 않음
  useEffect(() => {
    if (step !== 'result' || shown.current) return;
    shown.current = true;
    if (candidate) play(r.win ? 'trophy' : 'notify');
  }, [step]);
  if (step === 'draw') {
    const mine = { name: s.group.name, pts: r.total!, us: true };
    const teams = r.podium!.some((t) => t.us) ? r.podium! : [...r.podium!.slice(0, 2), mine];
    // 우리 팀을 가운데에
    const us = teams.find((t) => t.us)!, others = teams.filter((t) => !t.us);
    const cols = [others[0], us, others[1]].filter((x): x is NonNullable<typeof x> => !!x);
    const max = Math.max(1, ...cols.map((t) => t.pts));
    return (
      <Screen kind="draw" label={T.rankHead} onClick={() => (done ? setStep('result') : setDone(true))}>
        <Bg path="activity-cards/A09.webp" pos="50% 30%" shade="linear-gradient(#150e2ae0,#150e2ae8)" />
        <Live text={show ? `${show} · ${T.rankHead}` : T.rankHead} />
        <div class={`sd-cols ${done ? 'done' : ''}`}>
          {cols.map((t) => (
            <div key={t.name} class={`sd-col ${t.us ? 'us' : ''}`}>
              <b>{num(t.pts)}</b>
              <div style={{ '--h': t.pts / max } as never}>
                {t.us ? [3, 2, 1, 0].map((i) => <p key={i} class={PART_CLASS[i]} style={{ flexGrow: Math.max(1, r.parts![i]!), animationDelay: `${i * 0.6}s` }}><span>{T.parts[PARTS[i]!]}</span><em>{num(r.parts![i]!)}</em></p>) : <i />}
              </div>
              <span>{t.name}</span>
            </div>
          ))}
        </div>
        <p class="sd-hint">{done ? T.tapNext : T.skipDraw}</p>
      </Screen>
    );
  }
  if (step === 'encore') return <Stage s={s} label={show || T.win} next={() => setStep('result')} encore />;
  if (r.win) {
    const fans = (r.fans ?? 0) - (prev?.fans ?? ((s.activity?.startFans.core ?? 0) + (s.activity?.startFans.light ?? 0)));
    const weeks = Math.floor((r.day - (s.company.debutDay ?? r.day)) / 7) + 1;
    return (
      <Screen kind={`win ${r.first ? 'first' : ''}`} label={r.first ? T.firstWin : T.win}>
        <Bg path="art/story/monthly-great.webp" pos="50% 22%" shade="linear-gradient(#120c2422 40%,#120c24ee 90%)" />
        {r.first && <Confetti />}
        <h2 class="sd-title big"><small>{fill(T.winSub, { 그룹: s.group.name, n: weeks })}</small>{r.first ? T.firstWin : T.win}</h2>
        <div class="sd-side bottom">
          {fans > 0 && <p class="sd-up"><span>{T.newFans}<em>{fill(T.people, { n: num(fans) })}</em></span></p>}
          <div class="sd-row"><button class="sd-skip" onClick={close}>{T.close}</button><Go onClick={() => setStep('encore')}>{T.encore}</Go></div>
        </div>
      </Screen>
    );
  }
  const top = r.podium?.[0];
  const max = Math.max(1, ...(r.parts ?? []), ...(prev?.parts ?? []));
  return (
    <Screen kind="lose" label={fill(T.thisRank, { n: r.rank })}>
      <Bg path="art/story/w104.webp" pos="18% 20%" shade="linear-gradient(90deg,#120c2422 20%,#150e2ae0 62%),linear-gradient(#120c2400 45%,#120c24e6)" />
      <h2 class="sd-title big"><small>{prev ? fill(T.lastRank, { n: prev.rank }) : T.firstWeek}</small>{fill(T.thisRank, { n: r.rank })}</h2>
      <div class="sd-side">
        {top && r.total != null && <p class="sd-gap">{fill(T.gapTo, { 상대: top.name, n: num(Math.max(1, top.pts - r.total)) })}</p>}
        <ul class="sd-rows">
          {(r.parts ?? []).map((v, i) => {
            const d = prev?.parts ? v - prev.parts[i]! : null;
            return (
              <li key={i}><span>{T.parts[PARTS[i]!]}</span><u><i class={PART_CLASS[i]} style={{ width: `${(v / max) * 100}%` }} /></u><b>{num(v)}</b>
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
