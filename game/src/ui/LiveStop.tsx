// 돌발 이야기 · 중간 연락으로 하루가 멈췄을 때(DEC-427). 보던 진행 화면을 그대로 두고, 위에서 실시간 알림이 내려온다.
// 누르면 장면이 있는 돌발은 비주얼노벨로, 톡 · 단톡 · 메일 · 기사는 탭을 옮기지 않고 오른쪽 칸에서 읽고 답한다.
import { useEffect, useMemo, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState, Incident } from '../core/model';
import { incidentDef, optionOpen } from '../core/incidents';
import { allows8 } from '../core/free-eight';
import { optionBlock } from '../core/shoot-partner';
import { R } from '../game';
import RUN from '../../data/day-running.json';
import { answerLabel, cardOf, changeLines, replyOf } from './incident-done';
import { talkNote, useArrival } from './incident-place';
import { clockOf } from './day-arc-view';
import { MiniFace } from './night-moon';
import { NoteToast } from './NoteToast';
import { memberImg } from './member-art';
import { portraitUrl } from './Face';
import { outfitArt } from './wear';
import { ceoImg } from './ceo-art';
import { wornOutfit } from '../core/wardrobe';
import { shortName } from './pulse/short-name';
import { PracticeLive } from './PracticeLive';
import { lineMs, type stopPart } from './practice-live';

/** 알림 왼쪽 그림 칸의 가로÷세로(practice-live.css .note-art) */
const ASPECT = 150 / 78;
type Run = (f: (s: GameState) => void) => void;
export interface LiveAsk { inc: Incident; choose: (inc: Incident, opt: string) => void; /** 답과 반응을 다 읽음 */ done: () => void; /** 아직 알림만 온 때: 누르면 열림 */ open?: () => void }

/** 온 돌발을 알리는 실시간 알림: 위에서 내려와 누를 때까지 머묾. 톡은 본문 없이 왔다는 것만, 나머지는 무슨 일인지 제목만 */
function Notice({ s, inc, open }: { s: GameState; inc: Incident; open: () => void }) {
  useArrival(inc);
  const def = incidentDef(inc.id)!, ch = def.channel, cut = def.title.match(/^(.+?)(?: 메일| 알림)?: (.+)$/); // 「대표 메일: 급한 촬영」은 대표 / 급한 촬영
  const id = ch === 'mail' || ch === 'group' ? undefined : inc.members[0], ceo = cut?.[1] === '대표';
  // 단톡은 그 일의 두 사람(없으면 모두), 나머지는 그 멤버. 아무도 없는 메일은 봉투
  const who = ch === 'group' && inc.members.length < 2 ? s.members.map((m) => m.id) : id ? [id] : inc.members;
  const pic = (m: string) => memberImg(portraitUrl(outfitArt(m, wornOutfit(s, m))), 'close', { screen: 'home', aspect: ASPECT / Math.max(1, who.length) });
  return <NoteToast data-live-notice={inc.id} who={id ?? 'group'} at={inc.minute} go={open} label={cut ? cut[1]! : id ? shortName(s.members.find((m) => m.id === id)?.name ?? '') : RUN.from[ch as keyof typeof RUN.from] ?? s.group.name}
    text={ch === 'dm' ? inc.blocking ? RUN.notice.urgent : RUN.notice.dm : cut?.[2] ?? def.title}
    art={ceo ? <img alt="" {...ceoImg('close', ASPECT)} /> : who.length ? who.map((m) => <img key={m} alt="" {...pic(m)} />) : <MiniFace face={{ icon: 'mail' }} />} />;
}

function Ask({ s, inc, choose, done }: LiveAsk & { s: GameState }) {
  const shown = useRef(performance.now()), def = incidentDef(inc.id)!, open = inc.status === 'open';
  const m = s.inbox.find((x) => x.incident === inc.uid), name = (id?: string) => s.members.find((x) => x.id === id)?.name ?? '';
  const from = def.channel === 'dm' ? name(inc.members[0]) : RUN.from[def.channel as 'group' | 'mail' | 'news'];
  const reply = open ? undefined : replyOf(s, inc), rows = open ? [] : changeLines(s, cardOf(s, inc)?.changes ?? []);
  const after = [reply?.text, ...rows.map((r) => (r.who && r.who !== '나' ? r.who + ' ' : '') + r.text)].filter((x): x is string => !!x);
  // 다 읽을 만큼 두었다가 저절로 하루를 잇는다. 누르면 바로
  useEffect(() => { if (open) return; const t = setTimeout(done, Math.max(2600, after.reduce((n, x) => n + lineMs(x), 0))); return () => clearTimeout(t); }, [open]);
  return <div class="plive-ask" data-live-ask={inc.status} data-inc-place data-inc-done={inc.status} onClick={open ? undefined : done}><section class="st-call" aria-live="polite">
    <b>{from}　{clockOf(inc.minute / 60)}</b>
    {(m?.text ?? def.title).split('\n').map((x, i) => <p key={i}>{x}</p>)}
    {open ? <div>{def.options.filter((o) => !optionBlock(s, o, R)?.hide).map((o) => {
      const note = talkNote(s, inc, o);
      return <button type="button" key={o.id} data-live-pick={o.id} disabled={!optionOpen(s, o, R) || !allows8(s, inc, o.id, R)}
        onClick={() => { if (performance.now() - shown.current > 400) choose(inc, o.id); }}><span>{o.label}</span>{note && <small>{note}</small>}</button>;
    })}</div> : <div class="plive-told"><p class="mine">{answerLabel(inc)}</p>{after.map((x, i) => <p key={i} class={reply && i === 0 ? '' : x.includes('−') ? 'lost' : 'got'}>{x}</p>)}</div>}
  </section></div>;
}

export function LiveStop({ s, run, stop, checkIn, resume, ask }: {
  s: GameState; run: Run; stop: NonNullable<ReturnType<typeof stopPart>>; checkIn?: ComponentChildren; resume?: () => void; ask?: LiveAsk;
}) {
  const parts = useMemo(() => [stop.part], [s.day, s.minute]);
  return <PracticeLive key={s.day + ':' + s.minute} s={s} parts={parts} run={run} close={() => {}} stopped={{ done: stop.done, tap: ask?.open, top: ask?.open && <Notice key={ask.inc.uid} s={s} inc={ask.inc} open={ask.open} />, foot: ask?.open ? null : ask ? <Ask key={ask.inc.uid} s={s} {...ask} />
    : checkIn ? <div class="plive-ask">{checkIn}</div>
    : resume && <button type="button" data-live-resume onClick={resume}>{RUN.resume}</button> }} />;
}
/** 자리를 옮기지 않고 오른쪽 칸에서 답하는 돌발: 장면(현장 사건 · 문 앞 이야기)을 뺀 전부 */
export const askHere = (inc: Incident): boolean => incidentDef(inc.id)!.channel !== 'system' && !inc.story?.door && !inc.id.startsWith('door_')
  && !(inc.id === 'sick' && inc.chosen === 'clinic' && !!inc.page8 && !inc.page8.short);
