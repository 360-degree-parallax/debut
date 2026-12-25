// 그만두겠다는 밤 「출입증」(07-ideation/exit-pass): ① 반납 → ② 이유와 답 → ③ 계약 조건 → ④ 남음 · 떠남.
// 판정 · 값은 core/exit 그대로. 어느 답이 맞는지 화면 · 화면 읽기 어디에도 표시하지 않음.
import { useState } from 'preact/hooks';
import type { CSSProperties } from 'preact';
import { memberBg } from '../member-art';
import { memberSituation } from '../bgm';
import { useSceneMusic } from '../scene-music';
import { exitView } from '../../core/exit';
import { ensureCareer } from '../../core/manager-career';
import { act, R } from '../../game';
import type { GameState } from '../../core/model';
import { hasArt } from '../../art';
import { cssUrl } from '../Face';
import { Money } from '../num';
import { ranks } from '../OfficeDesk';
import { prefersReduced } from '../fx-core';
import { TEAM } from '../team-view';
import { exitPicture, exitStep, headTail, said, twoLines, type ExitPicture, type ExitSlot } from '../exit-screen';
import { bust } from './art';
import { BIG, fill } from './concert-text';
import { at, Big, fs, u } from './BigStage';
import { Pass } from './Pass';

type Run = (f: (x: GameState) => unknown) => void;
type View = NonNullable<ReturnType<typeof exitView>>;
const X = BIG.exit;

export function ExitScreen({ s, run }: { s: GameState; run: Run }) {
  const v = exitView(s, R);
  const id = s.life?.exit?.member ?? '';
  const [sat, sit] = useState(false);
  const stay = v?.step === 'done' && v.result !== 'leave'; // 남기로 한 뒤에는 그 멤버의 테마 곡
  useSceneMusic(!v ? null : stay ? 'exit-stay' : v.step === 'done' ? 'exit-leave' : 'exit-talk', stay ? memberSituation(id) : undefined);
  if (!v) return null;
  const step = exitStep(v, sat);
  if (step === 'night') return <Night s={s} v={v} id={id} sit={() => sit(true)} />;
  if (step === 'answer' || step === 'money') return <Answer v={v} id={id} run={run} />;
  if (step === 'gone') return <Gone s={s} v={v} run={run} id={id} />;
  return <Stayed v={v} id={id} run={run} paid={step === 'paid'} />;
}

/** 문장마다 한 줄 */
const Lines = ({ text }: { text: string }) => <>{twoLines(text).map((t, i) => <span key={i} class="ex-line">{i ? ' ' : ''}{t}</span>)}</>;

/** 출입증 사진. 표에 없으면 지금 쓰는 반신 */
function badgePhoto(id: string): CSSProperties {
  const p = exitPicture(id, 'badge', hasArt);
  return p.src ? { backgroundImage: cssUrl(p.src), backgroundPosition: p.pos }
    : { backgroundImage: cssUrl(bust(id)), backgroundPosition: p.pos, ...memberBg(bust(id), 'chest') };
}

/** 얼굴 한 장. 새 그림은 화면 전체, 임시 그림은 side 쪽 칸, 표에 없으면 반신 */
function Face({ id, slot, side, name }: { id: string; slot: ExitSlot; side: 'left' | 'right'; name: string }) {
  const p: ExitPicture = exitPicture(id, slot, hasArt);
  const style: CSSProperties = p.src ? { backgroundImage: cssUrl(p.src), backgroundPosition: p.pos }
    : { backgroundImage: cssUrl(bust(id)), ...memberBg(bust(id), 'arms') };
  return <i class={`ex-face ${p.full ? 'full ' : ''}${p.src ? '' : 'half '}${side}`} style={style} role="img" aria-label={name} />;
}

function Night({ s, v, id, sit }: { s: GameState; v: View; id: string; sit: () => void }) {
  const [still] = useState(prefersReduced);
  const line = (X.returnLines as Record<string, string>)[id] ?? X.returnLines.etc;
  const company = [s.company.name, X.pass].filter(Boolean).join(' · ');
  const me = s.manager.name || TEAM.office.manager;
  const rank = ranks[ensureCareer({ ...s }).rank];
  return (
    <Big cls="bx life-exit ex ex-dusk" label={v.title}>
      <i class="ex-bg" aria-hidden="true" />
      <Pass x={736} y={83} w={226} r={9} card={{ photo: { backgroundImage: cssUrl('art/manager-id.png'), backgroundPosition: '50% 12%' }, name: me, sub: rank, label: `${me} ${rank}`, mine: true }} />
      <div class={`ex-drop${still ? '' : ' moving'}`}>
        <Pass x={513} y={103} w={242} r={-5} strap="lanyard" card={{ photo: badgePhoto(id), name: v.name, sub: company, label: `${v.name} ${company}` }} />
      </div>
      <div class="ex-night" style={at(42, 96, 450, 244)}>
        <p class="ex-sr">{v.name}</p>
        <h2 style={{ fontSize: fs(38) }}><Lines text={line} /></h2>
        <p style={{ fontSize: `max(${u(19)}, 14px)` }}>{X.returnSub}</p>
      </div>
      <button type="button" class="px-btn-main ex-go opt" style={at(40, 362, 235, 56)} onClick={sit}>{X.sit}</button>
    </Big>
  );
}

function Answer({ v, id, run }: { v: View; id: string; run: Run }) {
  const money = v.step === 'money';
  const months = fill(X.term, { n: R.life.exit.money.months });
  const [first, second, ...rest] = v.reasons.map(said);
  const refused = v.lines.at(-1) ?? '';
  return (
    <Big cls="bx life-exit ex ex-ask" label={v.title}>
      <Face id={id} slot="talk" side="left" name={v.name} />
      <div class="ex-col">
        <p class="ex-who">{v.name}</p>
        {money
          ? <><p class="ex-say" aria-hidden="true">{said(refused)}</p><p class="ex-sr">{refused}</p></>
          : <><p class="ex-say"><Lines text={first ?? ''} /></p>
            {second && <p class="ex-say2">{second}</p>}
            {rest.map((t) => <p key={t} class="ex-sr">{t}</p>)}</>}
        <div class="ex-rows">
          {money
            ? v.money.map((o) => (
              <button key={o.id} type="button" class="ex-row opt" disabled={!!o.block} onClick={() => run((x) => act.life.money(x, o.id))}>
                <span>{o.label}</span>
                {o.cost !== null && (o.block
                  ? <small class="life-hint"><span aria-hidden="true">{X.short}</span><span class="ex-sr">{X.monthly} <Money v={o.cost} /> · {months} · {o.block}</span></small>
                  : <small class="life-hint">{X.monthly} <Money v={o.cost} /> · {months}</small>)}
              </button>))
            : v.talk.map((o) => <button key={o.id} type="button" class="ex-row opt" onClick={() => run((x) => act.life.talk(x, o.id))}><span>{o.label}</span></button>)}
        </div>
      </div>
    </Big>
  );
}

/** ④-가 말로 남음(걸어 주기) · ④-나 돈으로 남음(돌려주기) */
function Stayed({ v, id, run, paid }: { v: View; id: string; run: Run; paid: boolean }) {
  const line = v.lines.at(-1) ?? '';
  const [big, small] = paid ? headTail(line) : [said(line), ''];
  return (
    <Big cls={`bx life-exit ex ex-stayed${paid ? ' paid' : ''}`} label={v.title}>
      <Face id={id} slot={paid ? 'money' : 'stay'} side="right" name={v.name} />
      <div class="ex-result" style={at(40, 60, paid ? 270 : 250, 280)}>
        {!paid && <p class="ex-who">{v.name}</p>}
        <h2 style={{ fontSize: fs(paid ? 31 : 39) }} aria-hidden="true">{big}</h2>
        {small && <p aria-hidden="true">{small}</p>}
        <p class="ex-sr">{line}</p>
      </div>
      <button type="button" class="px-btn-main ex-go life-ok" style={at(40, 362, 235, 56)} onClick={() => run((x) => act.life.closeExit(x))}>{paid ? X.give : X.hang}</button>
    </Big>
  );
}

/** ④-다 떠남: 고리 수 = 떠나기 전 인원, 마지막 고리는 빔 */
function Gone({ s, v, run, id }: { s: GameState; v: View; run: Run; id: string }) {
  const [big, small] = headTail(v.lines.at(-1) ?? '');
  const money = v.lines.length > 2 ? v.lines.at(-2)! : ''; // 돈으로도 못 잡았을 때의 말
  const n = s.members.length + 1; // 그 순간 s.members에서는 이미 빠져 있음
  const gap = Math.min(144, 570 / n), w = Math.min(128, gap - 12);
  const day = exitPicture(id, 'gone', hasArt); // 떠나는 날 그림이 있는 멤버만(빈 고리 뒤에)
  return (
    <Big cls="bx life-exit ex ex-dusk ex-gone" label={X.gone}>
      <i class="ex-bg" aria-hidden="true" />
      {day.src && <i class="ex-bg ex-day" style={{ backgroundImage: 'linear-gradient(90deg,#0f0a1bd9 24%,#0f0a1b66 52%,#0f0a1b99),' + cssUrl(day.src), backgroundPosition: 'center,' + day.pos }} aria-hidden="true" />}
      <i class="ex-rail" style={at(388, 78, 1200, 26)} aria-hidden="true" />
      {Array.from({ length: n }, (_, i) => {
        const m = s.members[i];
        const company = [s.company.name, X.pass].filter(Boolean).join(' · ');
        return <Pass key={m?.id ?? 'empty'} x={897 - (n - 1 - i) * gap - w / 2} y={178} w={w} r={m ? [-2, 1.5, -1][i % 3] : 0} strap="hook"
          card={m && { photo: badgePhoto(m.id), name: m.name, sub: company, label: `${m.name} ${company}` }} />;
      })}
      <div class="ex-result" style={at(40, 70, 310, 270)}>
        {money && <><p class="ex-first" aria-hidden="true">{said(money)}</p><p class="ex-sr">{money}</p></>}
        <h2 style={{ fontSize: fs(39) }}>{big}</h2>
        {small && <p>{small}</p>}
      </div>
      <button type="button" class="px-btn-main ex-go life-ok" style={at(40, 362, 235, 56)} onClick={() => run((x) => act.life.closeExit(x))}>{BIG.common.ok}</button>
    </Big>
  );
}
