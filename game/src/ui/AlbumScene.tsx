// #378 「이번 앨범에서 보여 줄 장면」 고르기. 회의 안에서는 dn-sheet, 밤 HOME에서는 sun-sheet에 같은 목록을 띄움.
import { useState } from 'preact/hooks';
import {
  AIM_TEXT as T, aimOptions, chipName, confirmTeaserScene, recallView, setAim, setTeaserScene, teaserOptions, teaserScene,
  type AimOption, type AimPick,
} from '../core/album-aim';
import { takeRows, takesOf } from '../core/album-take';
import { SONG_TEXT } from '../core/song';
import type { GameState } from '../core/model';
import { render } from '../text/josa';
import { R } from '../game';
import { Sheet } from './kit';
import './album-aim.css';

type Run = (f: (s: GameState) => unknown) => void;

/** 보기 → (first · pair면) 사람. 다 고르면 pick. */
function Choices({ s, options, none, chosen, pick }: {
  s: GameState; options: AimOption[]; none: string; chosen?: string; pick: (p: AimPick | null) => void;
}) {
  const [kind, setKind] = useState<AimOption | null>(null);
  const [first, setFirst] = useState<string | null>(null);
  const name = (id: string) => s.members.find((m) => m.id === id)?.name ?? '';
  if (!kind) return <div class="aa-list" data-aim-options>
    {options.map((o) => <button type="button" key={o.kind} class={'aa-opt' + (chosen === o.kind ? ' on' : '')} data-aim={o.kind}
      onClick={() => (o.who.length ? setKind(o) : pick({ kind: o.kind }))}>{o.label}</button>)}
    <button type="button" class={'aa-opt' + (chosen ? '' : ' on')} data-aim="none" onClick={() => pick(null)}>{none}</button>
  </div>;
  const pair = kind.kind === 'pair';
  return <div class="aa-people" data-aim-people={kind.kind}>
    <p>{!pair ? T.pick.first : first ? render(T.pick.pairNext, { A: name(first) }) : T.pick.pairFirst}</p>
    <div class="aa-list">
      {kind.who.filter((id) => id !== first).map((id) => <button type="button" key={id} class="aa-opt" data-member={id}
        onClick={() => (pair && !first ? setFirst(id) : pick({ kind: kind.kind, who: first ? [first, id] : [id] }))}>{name(id)}</button>)}
      <button type="button" class="aa-opt aa-back" data-aim-back onClick={() => { setKind(null); setFirst(null); }}>{T.pick.back}</button>
    </div>
  </div>;
}

/** 회의의 목표: 칩 하나와 시트. sheet는 회의 화면(Stage) 바로 아래에 둠. */
export function useAim(s: GameState, run: Run) {
  const [open, setOpen] = useState(false);
  const aim = s.team?.meeting?.aim;
  const chip = <button type="button" class="m-chip aa-chip" data-aim-chip aria-haspopup="dialog" onClick={() => setOpen(true)}>
    {aim ? chipName(aim, s.members.length) : T.chip}</button>;
  const recall = open ? recallView(s, SONG_TEXT.concept.keepLine as Record<string, string>) : null;
  const sheet = recall && <div class="dn-sheet aa-sheet" data-sheet="aim" role="dialog" aria-label={T.chip}>
    <button type="button" class="m-chip dn-close" data-close onClick={() => setOpen(false)}>{T.pick.close}</button>
    <h3>{T.chip}</h3>
    {recall.keep && <p class="aa-recall" data-keep>{recall.keep}</p>}
    {recall.scene && (recall.talk.length
      ? <details class="aa-recall" data-recall><summary>{recall.scene}</summary>{recall.talk.map((l, i) => <p key={i}><b>{l.who}</b>　{l.say}</p>)}</details>
      : <p class="aa-recall" data-recall>{recall.scene}</p>)}
    <Choices s={s} options={aimOptions(s, R)} none={T.options.self} chosen={aim?.kind} pick={(p) => { run((x) => setAim(x, p, R)); setOpen(false); }} />
  </div>;
  return { chip, sheet };
}

const teaserText = (s: GameState, comeback: number) => {
  const scene = teaserScene(s, comeback);
  return scene ? chipName(scene, s.members.length) : T.teaser.none;
};
const TeaserChoices = ({ s, run, comeback, done }: { s: GameState; run: Run; comeback: number; done: () => void }) =>
  <Choices s={s} options={teaserOptions(s, comeback)} none={T.teaser.none} chosen={teaserScene(s, comeback)?.kind}
    pick={(p) => { run((x) => setTeaserScene(x, comeback, p)); done(); }} />;

/** 회의 결과 화면의 「티저에 담을 장면」 한 줄. 일정이 없으면 아무것도 없음. */
export function useTeaserScene(s: GameState, run: Run, comeback: number, style: Record<string, string>) {
  const [open, setOpen] = useState(false);
  const item = s.teasers?.[String(comeback)]?.items.find((x) => x.step === 'teaser');
  if (!item) return { chip: null, sheet: null };
  const chip = <button type="button" class="m-chip aa-chip aa-teaser" data-teaser-scene style={style} disabled={item.published} onClick={() => setOpen(true)}>
    <small>{item.published ? T.teaser.label : T.teaser.line}</small>　{teaserText(s, comeback)}</button>;
  const sheet = open && !item.published && <div class="dn-sheet aa-sheet" data-sheet="teaser-scene" role="dialog" aria-label={T.teaser.title}>
    <button type="button" class="m-chip dn-close" data-close onClick={() => setOpen(false)}>{T.pick.close}</button>
    <h3>{T.teaser.title}</h3>
    <TeaserChoices s={s} run={run} comeback={comeback} done={() => setOpen(false)} />
  </div>;
  return { chip, sheet };
}

/** 밤 HOME의 고르기 시트. 그냥 닫아도 확인한 것으로 남음. */
export function TeaserSheet({ s, run, comeback, close }: { s: GameState; run: Run; comeback: number; close: () => void }) {
  const dismiss = () => { run((x) => confirmTeaserScene(x, comeback)); close(); };
  return <Sheet class="sun-sheet aa-home" label={T.teaser.title} onDismiss={dismiss}>
    <header><b>{T.teaser.title}</b><button type="button" onClick={dismiss}>{T.pick.close}</button></header>
    <p class="aa-now">{teaserText(s, comeback)}</p>
    {takeRows(takesOf(s, comeback), null).map((t) => <p key={t.kind} class="aa-take" data-take={t.kind}><b>{t.label}</b>　{t.text}</p>)}
    <TeaserChoices s={s} run={run} comeback={comeback} done={close} />
  </Sheet>;
}
