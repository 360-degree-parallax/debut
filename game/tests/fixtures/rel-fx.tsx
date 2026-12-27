// tests/rel-fx.mjs 전용 화면(DEC-195). ?c=&r=&g=&from=&to=&was=&now= 로 고른 답의 결과를 흉내 낸 VnStage, ?two 두 명, ?tut 실제 TutScene(DAY 2 도하, 새로고침 뒤에도 상태 유지).
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '../../src/ui/css-order';
import '../../src/ui/style.css';
import '../../src/ui/tokens.css';
import '../../src/ui/uxui.css';
import '../../src/ui/ux-small.css';
import { TutScene } from '../../src/ui/TutScene';
import { VnStage, type VnLine, type VnRel } from '../../src/ui/VnStage';
import { act, newStoryGame, R } from '../../src/game';
import { deserialize, serialize } from '../../src/core/save';
import { DB, type StatSet } from '../../src/core/stat';
import { tutScene, tutView } from '../../src/core/tutscene';

const query = new URLSearchParams(location.search);
const num = (k: string) => (query.has(k) ? Number(query.get(k)) : undefined);
// ?fx=T03.chemi+3,team.fandom+5 이벤트 툴에서 첫 답에 더한 지표(tests/vn-gauge.mjs)
if (query.has('fx')) DB.marks['TUT/d2.doha#main'] = { fx: { [tutScene('d2.doha')!.choice!.options[0]!.id]: [...query.get('fx')!.matchAll(/(\w+)\.(\w+)([+-]\d+)/g)].map(([, who, stat, a]): StatSet => ({ who: who!, stat: stat!, op: '+', a: Number(a) })) } };
const newGame = () => {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
  return s;
};
function App() {
  const [s] = useState(() => {
    const saved = query.has('tut') ? sessionStorage.getItem('rel-fx') : null;
    return saved ? deserialize(saved) : newGame();
  });
  const [, set] = useState(0);
  const [chosen, choose] = useState(false);
  Object.assign(window, { game: s });
  const run = (f: (x: typeof s) => unknown) => { f(s); if (query.has('tut')) sessionStorage.setItem('rel-fx', serialize(s)); set(n => n + 1); };
  if (query.has('tut')) return <TutScene s={s} v={tutView(s, R, tutScene('d2.doha')!)} run={run} keep />;
  const who = query.get('who') ?? 'T03', name = ({ T01: '승재', T02: '태건', T03: '도하', T20: '준희' } as Record<string, string>)[who]!;
  const one: VnRel = { id: who, name, c: num('c'), r: num('r'), g: num('g'), from: num('from') ?? 1, to: num('to') ?? 1, was: query.get('was') ?? '', now: query.get('now') ?? '' };
  const rel = query.has('two') ? [one, { id: 'T02', name: '태건', r: -1, from: 0, to: 0 }] : [one];
  const lines: VnLine[] = [{ who, name, text: '매니저님은 이 곡 어디가 좋았어요?' },
    ...(chosen ? [{ who: 'manager', name: '', text: query.has('long') ? '후렴 들어가기 전에 숨 쉬는 데요. 거기서 넷이 같이 멈췄다가 들어가는 게 좋아서 몇 번이고 다시 들었어요. 처음 듣는 사람도 거기서는 같이 숨을 참게 될 것 같아요.' : '후렴 들어가기 전에 숨 쉬는 데요.' }, { who: '', text: '', kind: 'result' as const, rel },
      { who, name, text: '어디가 그렇게 좋아요?' }, { who, name, text: '……' }] : [])];
  return <VnStage state={s} label="관계 변화" clock="DAY 2 · 15:10" art="tut/office" cast={[{ id: who, kind: 'member' }]} lines={lines} onFinish={() => {}}
    choices={chosen ? undefined : <ol class="choices fw-acts">{['후렴 들어가기 전에 숨 쉬는 데요.', '잘 모르겠어요.'].map(o => <li key={o}><button class="choice k-go fw-go" onClick={() => choose(true)}><span class="c-body"><span class="c-label">{o}</span></span></button></li>)}</ol>} />;
}
render(<App />, document.getElementById('app')!);
