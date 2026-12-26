// 저장(시안 KA2x): 사진 세 칸 = 수동 슬롯 3개. 게임 중에는 전체 메뉴에서, 시작 화면에서는 불러오기만.
import { useState } from 'preact/hooks';
import text from '../../../data/desk.json';
import editionText from '../../../data/edition-ui.json';
import { closedFlowError } from '../../core/opening';
import { resumePoint, saveMeta } from '../../core/save-slots';
import { dayCard, DAY_ART, REST_ART } from '../../core/team-record';
import { fixedFour } from './four';
import { Pic } from '../NotebookPic';
import type { GameState } from '../../core/model';
import { F, R } from '../../game';
import { weekday, calOf } from '../../core/calendar';
import { at, Btn, fs, Txt } from '../act/kit';
import { saveStore, slotStore } from '../save-store';
import '../notebook-desk.css';
import { SaveBox } from '../SaveBox';
import { Sheet } from '../kit';
import { Confirm, Full } from './shell';

const T = text.save;
const E = editionText.settings;
const db = slotStore();
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const PLACE = { reading: '첫 주 대화', oneSong: '곡 제작', meeting: '컴백 회의', pending: '활동 결과', week: '주간 운영', day: '하루 일정' } as const;
const RANK = { manager: '매니저', senior: '선임', chief: '실장' } as const;
const num = (s: string, n: number) => s.replace('{n}', String(n));

// 활동 그림이 없는 날(연습 · 휴식)은 네 명 그림을 주마다 바꿔 씀. 네 명 팀이 아니면 책상 그림(사람 없음).
const PLAIN = ['art/story/w1-10-vn.webp', 'art/story/extend.webp', 'art/story/w88.webp'];
export function photoOf(g: GameState, day: number): string {
  try {
    const c = dayCard(g, R, day);
    if (c.art && c.art !== DAY_ART && c.art !== REST_ART) return c.art;
  } catch { /* 그림 표에 없는 날 */ }
  return fixedFour(g) ? PLAIN[(Math.floor(day / 7) + day) % PLAIN.length]! : 'art/story/eval1_done.webp';
}

/** 사진 칸의 글 · 그림. */
function card(g: GameState) {
  const m = saveMeta(g);
  const pic = photoOf(g, g.day);
  return {
    pic, title: `${m.week}주차 ${DAYS[weekday(g.day, calOf(g, F))]}요일`,
    sub: `DAY ${g.day + 1} · ${PLACE[resumePoint(g).kind]}`,
    who: `${m.group || g.company.name} · ${g.manager.name} ${RANK[g.career?.rank ?? 'manager']}`,
  };
}

type Ask = { kind: 'over' | 'erase' | 'load'; i: number };

export function Saves({ s, dev = false, load }: { s?: GameState; dev?: boolean; load?: (g: GameState, manual?: boolean) => void }) {
  const [, setRev] = useState(0);
  const [msg, tell] = useState('');
  const [ask, setAsk] = useState<Ask>();
  const [picking, setPicking] = useState(false);
  const [files, setFiles] = useState(false);
  const slots = db.list().map((item) => ({ item, saved: item.status === 'ok' ? db.read(item.index) : null }));
  const free = slots.find((x) => x.item.status === 'empty');
  const full = slots.every((x) => x.item.status !== 'empty');
  const done = (note: string) => { tell(note); setRev((n) => n + 1); };
  const write = (i: number) => { if (s) done(db.write(i, s) || T.kept); };
  const restore = (i: number) => {
    const r = db.read(i);
    if (!r.state) return tell(r.note || T.broken);
    const err = !dev && closedFlowError(r.state, R);
    if (err) return tell(err);
    if (load) return load(r.state, true);
    const store = saveStore();
    store.read((g) => dev || !closedFlowError(g, R));
    const issue = store.write(r.state);
    if (issue) return tell(issue);
    location.reload();
  };
  const yes = () => {
    const a = ask!;
    setAsk(undefined); setPicking(false);
    if (a.kind === 'over') write(a.i);
    else if (a.kind === 'erase') done(db.delete(a.i) || T.erased);
    else restore(a.i);
  };
  const now = s && card(s);
  return <>
    <Txt x={40} y={26} size={34}>{T.title}</Txt>
    {(!msg || picking) && <Txt x={42} y={74} size={17} soft>{picking ? T.pickOver : now ? `${T.sub}　(${T.nowAt} ${now.title})` : T.sub}</Txt>}
    {slots.map(({ item, saved }, n) => {
      const i = item.index, x = 34 + n * 268, tilt = [-4, 2, -2][n] ?? 0;
      const g = saved?.state, c = g && card(g);
      return <div key={i} class="dk-slot" data-slot={i} style={{ position: 'static' }}>
        {c ? <button type="button" class="dk-pol" style={{ ...at(x, 118 + (n === 1 ? -6 : 0), 240, 262), rotate: tilt + 'deg' }}
          onClick={() => setAsk({ kind: picking ? 'over' : 'load', i })}>
          <Pic s={g!} path={c.pic} />
          <b style={fs(20)}>{c.title}</b>
          <span style={fs(14.5)}>{c.sub}</span>
          <span style={fs(13)} class="dk-who">{c.who}{item.status === 'ok' && item.edited ? ' · ' + T.edited : ''}</span>
        </button>
          : <button type="button" class="dk-pol empty" style={{ ...at(x, 118, 240, 262), rotate: tilt + 'deg' }} disabled={!s || item.status !== 'empty'} onClick={() => write(i)}>
            <b style={fs(40)}>＋</b>
            <span style={fs(18)}>{item.status === 'empty' ? T.empty : item.status === 'newer' ? T.newer : T.broken}</span>
          </button>}
        {s && item.status !== 'empty' && item.status !== 'newer' && <div class="dk-slot-acts" style={at(x, 392, 240, 44)}>
          <button type="button" style={fs(16)} onClick={() => setAsk({ kind: 'over', i })}>{T.over}</button>
          <button type="button" style={fs(16)} onClick={() => setAsk({ kind: 'erase', i })}>{T.erase}</button>
        </div>}
      </div>;
    })}
    {s && <Btn cls="dk-file" x={full ? 424 : 650} y={20} w={170} h={48} on={false} onClick={() => setFiles(true)}>{T.file}</Btn>}
    {s && <Btn cls="dk-keep" x={full ? 604 : 570} y={full ? 20 : 390} w={full ? 224 : 240} h={full ? 48 : 52} onClick={() => { if (free) write(free.item.index); else setPicking(true); }}>{T.keep}</Btn>}
    <p class="dk-note" role="status" style={{ ...at(42, 74, 380, 32), ...fs(15), margin: 0, overflow: "auto" }}>{picking ? '' : msg}</p>
    {ask && <Confirm danger={ask.kind === 'erase'} title={num(ask.kind === 'over' ? T.overAsk : ask.kind === 'erase' ? T.eraseAsk : T.loadAsk, ask.i)}
      note={ask.kind === 'load' ? T.loadNote : ask.kind === 'erase' ? T.eraseNote : T.overNote}
      yes={T[ask.kind]} no={T.no} onYes={yes} onNo={() => setAsk(undefined)} />}
    {files && s && load && <Sheet class="dk-files" label={T.file} onDismiss={() => setFiles(false)}>
      <button type="button" class="dk-files-x" onClick={() => setFiles(false)}>{text.book.close}</button>
      <SaveBox s={s} load={load} dev={dev} />
    </Sheet>}
  </>;
}

/** 시작 화면 · 설정에서 저장 화면만 따로. */
export function SavesScreen({ s, dev, load, reset, close }: { s?: GameState; dev?: boolean; load?: (g: GameState, manual?: boolean) => void; /** 처음부터 다시(전체 메뉴에서 열 때) */ reset?: () => void; close: () => void }) {
  const [ask, setAsk] = useState(false);
  return <Full kind="save" label={T.title} onCancel={close} bg="art/story/eval1_done.webp" shade="linear-gradient(#120c24c0,#120c24ec)">
    <Saves s={s} dev={dev} load={load} />
    <Btn cls="dk-x" x={880} y={12} w={96} h={48} on={false} onClick={close}>{text.book.close}</Btn>
    {reset && <Btn cls="dk-reset" x={856} y={392} w={120} h={48} on={false} onClick={() => setAsk(true)}>{E.restartAsk}</Btn>}
    {ask && <Confirm danger title={E.restart} note={E.restartNote} yes={E.restartYes} no={E.restartNo} onYes={() => { setAsk(false); reset!(); }} onNo={() => setAsk(false)} />}
  </Full>;
}
