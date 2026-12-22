// tests/vn-answer.mjs 전용 화면: 실제 TutScene(DAY 1 프롤로그의 답 2개 → 답 하나)과 답이 5개인 VnStage.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '../../src/ui/css-order';
import '../../src/ui/style.css';
import '../../src/ui/tokens.css';
import '../../src/ui/uxui.css';
import '../../src/ui/ux-small.css';
import { TutScene } from '../../src/ui/TutScene';
import { VnStage } from '../../src/ui/VnStage';
import { act, newStoryGame, R } from '../../src/game';
import { tutScene, tutView } from '../../src/core/tutscene';

const query = new URLSearchParams(location.search);
const many = query.has('many');
const scene = query.get('scene') ?? 'd1.pro-b';
const OPTS = ['연습실에 남아서 넷이 후렴을 맞춰 본다', '각자 모자란 부분만 골라 개인 연습을 한다', '대표에게 대관 시간을 늘려 달라고 말해 본다', '오늘은 일찍 끝내고 밥부터 먹자고 한다',
  '어제 찍은 영상을 다 같이 다시 보면서 틀린 곳을 하나씩 적어 본 다음에 내일 연습 순서를 다시 정하자고 말해 본다'];
function App() {
  const [s] = useState(() => {
    const s = newStoryGame(3);
    act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
    return s;
  });
  const [, set] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  Object.assign(window, { picked, game: s });
  const run = (f: (x: typeof s) => unknown) => { f(s); set(n => n + 1); };
  if (!many) return <TutScene s={s} v={tutView(s, R, tutScene(scene)!)} run={run} keep controls={false} endLabel="연습실로 가기" />;
  return <VnStage state={s} label="답 다섯" clock="DAY 9 · 12:00" chapter={query.has('week') ? 'WEEK 1 · 연습실' : undefined} art="tut/office" cast={[{ id: 'T03', kind: 'member' }]}
    lines={[{ who: 'T03', name: '남도하', text: '오늘 남는 시간엔 뭘 할까요? 저는 뭐든 좋은데 매니저님 생각이 먼저 듣고 싶어요.' }]}
    choices={<ol class="choices fw-acts">{OPTS.slice(0, Number(query.get('many')) || OPTS.length).map((o, i) => <li key={i}><button class="choice k-go fw-go" onClick={() => setPicked(x => [...x, i])}><span class="c-body"><span class="c-label">{o}</span></span></button></li>)}</ol>} />;
}
render(<App />, document.getElementById('app')!);
