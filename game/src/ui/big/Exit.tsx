// 떠나려는 멤버(DEC-221 UC5x 밤 · UA5x 답 · UB5x 남은 뒤). 판정 · 값은 core/exit 그대로. 어느 답이 맞는지 표시하지 않는다.
// 웃는 그림을 쓰지 않음: 멤버마다 무던한 그림 한 장(NIGHT). 사진은 남기로 한 뒤에만, 실제로 얻은 것에서.
import { memberBg, memberArtOn } from '../member-art';
import { useState } from 'preact/hooks';
import { memberSituation } from '../bgm';
import { useSceneMusic } from '../scene-music';
import { exitView } from '../../core/exit';
import { given } from '../../core/talk';
import { act, R } from '../../game';
import type { GameState } from '../../core/model';
import feed from '../../../data/feed.json';
import incidents from '../../../data/incidents.json';
import { render } from '../../text/josa';
import { cssUrl } from '../Face';
import { galleryDef } from '../gallery-defs';
import { Money } from '../num';
import { artOf, card, vn } from './art';
import { BIG, fill } from './concert-text';
import { at, Big, Btn, fs, Head, Pic, T } from './BigStage';
import { sceneArt } from '../scene-art';
import { scenePos } from '../scene-focus';

type Run = (f: (x: GameState) => unknown) => void;
type View = NonNullable<ReturnType<typeof exitView>>;
const X = BIG.exit;
/** 혼자 남은 밤 그림(웃지 않는 것). 없으면 정면 상반신. */
const NIGHT: Record<string, { art: string; pos: string }> = {
  ...Object.fromEntries(['T01', 'T02'].map((id) => [id, { art: `art/story/exit-${id}.webp`, pos: scenePos(`art/story/exit-${id}.webp`, 610 / 459) }])),
  T03: { art: card('T10'), pos: '50% 30%' },
  T20: { art: card('T12'), pos: '50% 30%' },
};
/** 밝은 그림 위에서도 왼쪽 제목이 읽히게 풀어 주는 어둠. */
const NIGHT_FADE = 'linear-gradient(90deg,#120c24 0,#120c24d9 14%,#120c2499 28%,transparent 46%),';
/** 짐을 챙겨 떠나는 날의 그림(낮). 없는 사람은 빈 방. */
const GONE: Record<string, string> = { T03: 'art/story/exit-T03.webp' };
const ROOF = 'scene/portrait/dorm-rooftop.webp';
/** 「{이름}: 「…」」에서 말만. */
const said = (t: string) => { const i = t.indexOf('「'); return i >= 0 ? t.slice(i + 1, t.lastIndexOf('」')) : t; };

export function ExitScreen({ s, run }: { s: GameState; run: Run }) {
  const v = exitView(s, R);
  const id = s.life?.exit?.member ?? '';
  const [sat, sit] = useState(false);
  const stay = v?.step === 'done' && v.result !== 'leave'; // 남기로 한 뒤에는 그 멤버의 테마 곡
  useSceneMusic(!v ? null : stay ? 'exit-stay' : v.step === 'done' ? 'exit-leave' : 'exit-talk', stay ? memberSituation(id) : undefined);
  if (!v) return null;
  if (v.step === 'done') return v.result === 'leave' ? <Gone s={s} v={v} run={run} id={id} /> : <Stayed s={s} v={v} run={run} id={id} />;
  if (v.step === 'talk' && !sat) return <Night v={v} id={id} sit={() => sit(true)} />;
  return <Answer v={v} id={id} run={run} />;
}

function Night({ v, id, sit }: { v: View; id: string; sit: () => void }) {
  const art = NIGHT[id];
  return (
    <Big cls="bx life-exit" label={v.title} bg={{ art: ROOF, shade: 'linear-gradient(#120c24c0,#120c24e8)' }}>
      <i class="bx-art from-left" style={{ ...at(150, 0, 843, 459), backgroundImage: (art ? NIGHT_FADE : '') + 'linear-gradient(transparent 62%,#120c24d0),' + cssUrl(art?.art ?? vn(id, 'A0')), backgroundPosition: (art ? 'center,' : '') + 'center,' + (art?.pos ?? '50% 20%'), backgroundSize: art ? 'cover' : 'cover,contain', ...(!art && memberArtOn() ? exitLook(vn(id, 'A0')) : {}) }} aria-hidden="true" />
      <T x={40} y={34} size={38} w={520}>{X.night}<br />{fill(X.only, { 이름: given(v.name) })}</T>
      <p class="bs-say" style={{ ...at(40, 168, 330), fontSize: fs(18) }}>{said(v.open)}</p>
      <button type="button" class="bs-btn opt" style={{ ...at(40, 302, 300, 64), fontSize: fs(20) }} onClick={sit}>{X.sit}</button>
    </Big>
  );
}

function Answer({ v, id, run }: { v: View; id: string; run: Run }) {
  const art = NIGHT[id];
  const money = v.step === 'money';
  return (
    <Big cls="bx life-exit" label={v.title} bg={{ art: ROOF, shade: 'linear-gradient(#120c24d8,#120c24f4)' }}>
      <i class="bx-art" style={{ ...at(0, 0, 610, 459), backgroundImage: cssUrl(art?.art ?? vn(id, 'A0')), backgroundPosition: (art?.pos ?? '50% 20%'), ...(art ? {} : memberBg(vn(id, 'A0'), 'arms')) }} role="img" aria-label={v.name} />
      <div class="bx-why" style={{ ...at(540, 14, 424, money ? 126 : 118), fontSize: fs(money ? 16 : 18) }}>
        {money ? <><p class="bx-lost">{v.lines.at(-1)}</p><p class="life-hint">{v.intro}</p></>
          : <>{v.reasons.map((r) => <p key={r}>{said(r)}</p>)}<small>{render(X.first, { 이름: given(v.name) })}</small></>}
      </div>
      <div class="bx-answers" style={at(540, money ? 152 : 142, 424, money ? 300 : 310)}>
        {money
          ? v.money.map((o) => <button key={o.id} type="button" class="bs-btn ghost opt" style={{ fontSize: fs(17) }} disabled={!!o.block} onClick={() => run((x) => act.life.money(x, o.id))}>
            <span>{o.label}</span>{(o.cost !== null || o.block) && <small>{o.cost !== null && <>매달 <Money v={o.cost} /></>}{o.block ? ' · ' + o.block : ''}</small>}</button>)
          : v.talk.map((o) => <button key={o.id} type="button" class="bs-btn ghost opt" style={{ fontSize: fs(16.5) }} onClick={() => run((x) => act.life.talk(x, o.id))}><span>{o.label}</span></button>)}
      </div>
    </Big>
  );
}

/** 그 멤버와 실제로 얻은 사진(사진첩) · 첫 기록 · 함께 선 공연. 없으면 줄어듦. */
function memories(s: GameState, id: string): { art: string; cap: string }[] {
  const out: { art: string; cap: string }[] = [];
  const take = s.firstTakes?.[id];
  if (take?.practice) out.push({ art: `first-takes/${id}.webp`, cap: X.practice });
  if (id === 'T01' && s.gallery?.['record:T01']) out.push({ art: galleryDef('record:T01')!.image, cap: X.record });
  if (take?.stage) out.push({ art: artOf([id], 1), cap: X.stage });
  if (s.concert?.history.some((h) => !h.cancelled && h.program?.some((t) => t.members.includes(id)))) out.push({ art: artOf([id], 2), cap: X.show });
  const got = Object.entries(s.gallery ?? {}).sort((a, b) => a[1].at - b[1].at).map(([key]) => galleryDef(key))
    .filter((d) => !!d && (d.who === id || d.who === '단체') && d.source !== '팀 기록' && d.id !== 'record:T01');
  for (const d of got) if (out.length < 4 && !out.some((o) => o.art === d!.image)) out.push({ art: d!.image, cap: d!.title });
  return out.slice(0, 4);
}

const FRAMES: [number, number, number, number, number][] = [[44, 128, 196, 142, -5], [256, 140, 186, 146, 3], [452, 122, 186, 146, -2], [86, 292, 196, 128, 4]];

/** 남기로 한 얼굴(DEC-347). 없는 사람은 자리를 잡은 날의 그림. */
const STAY: Record<string, string> = { T02: 'art/story/exit-stay-T02.webp' };

function Stayed({ s, v, id, run }: { s: GameState; v: View; id: string; run: Run }) {
  const shots = memories(s, id);
  const face = STAY[id] ?? `art/story/settle-${id}.webp`;
  return (
    <Big cls="bx bx-stay life-exit" label={v.title} bg={{ art: ROOF, shade: 'linear-gradient(#120c24b0,#120c24e8)' }}>
      <Pic art={face} x={652} y={30} w={300} h={300} r={2} pos={scenePos(face, 1, '50% 30%')} label={v.name} />
      <T x={40} y={28} size={34}>{render(X.memory, { 이름: given(v.name) })}</T>
      {!!shots.length && <T x={42} y={78} size={18} color="#D5C9EA" weight={600}>{X.memorySub}</T>}
      {shots.map((m, i) => { const [x, y, w, h, r] = FRAMES[i]!; return <Pic key={m.art} art={sceneArt(m.art)} x={x} y={y} w={w} h={h} r={r} pos={scenePos(m.art, w / h, '50% 26%')} cap={m.cap} label={m.cap} />; })}
      <p class="bs-say" style={{ ...at(300, shots.length > 3 || shots.length === 0 ? 330 : 300, 400), fontSize: fs(16) }}>{v.lines.at(-1)}</p>
      <Btn x={736} y={376} w={218} class="life-ok" onClick={() => run((x) => act.life.closeExit(x))}>{BIG.common.ok}</Btn>
    </Big>
  );
}

function Gone({ s, v, run, id }: { s: GameState; v: View; run: Run; id: string }) {
  const quiet = [incidents.incidents.find((i) => i.id === 'exit_after')?.text, feed.link.exit_leave].filter(Boolean) as string[];
  return (
    <Big cls="bx bx-gone life-exit" label={X.gone} bg={{ art: GONE[id] ?? 'art/story/w54.webp', pos: GONE[id] ? '50% 0%' : '50% 40%', shade: 'linear-gradient(90deg,#120c24f0,#120c2460 60%,#120c2430),linear-gradient(transparent 50%,#120c24f0)' }}>
      <T x={40} y={30} size={36}>{X.gone}</T>
      <div class="bx-lines" style={{ ...at(42, 90, 480, 190), fontSize: fs(17) }}>{v.lines.map((l, i) => <p key={i}>{l}</p>)}</div>
      <T x={42} y={296} size={14} color="#D5C9EA" weight={700}>{X.goneSub}</T>
      {s.members.slice(0, 5).map((m, i) => <Head key={m.id} id={m.id} x={42 + i * 66} y={320} s={56} name={m.name} />)}
      <div class="bx-lines" style={{ ...at(42, 388, 650, 64), fontSize: fs(15) }}>{quiet.map((l) => <p key={l}>{l}</p>)}</div>
      <Btn x={760} y={386} w={194} class="life-ok" onClick={() => run((x) => act.life.closeExit(x))}>{BIG.common.ok}</Btn>
    </Big>
  );
}

/** DEC-253 새 그림이 켜졌을 때: 위 겹 그늘은 그대로 두고 아래 겹만 자른 반신으로. 꺼져 있으면 부르지 않음. */
function exitLook(path: string) {
  const m = memberBg(path, 'arms');
  if (!m.backgroundImage) return {};
  return { backgroundImage: `linear-gradient(transparent 62%,#120c24d0),${m.backgroundImage}`, backgroundSize: `cover,${m.backgroundSize}`, backgroundPosition: `center,${m.backgroundPosition}`, backgroundRepeat: 'no-repeat' };
}
