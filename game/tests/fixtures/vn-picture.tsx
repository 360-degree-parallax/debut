// tests/vn-picture.mjs 전용 화면: 실제 VnStage에 장면 그림 한 장을 올림. ?story=키 | ?bond=컷 | ?ceo=컷 | ?picture=경로 | ?bg=장소, &pick 이면 답 줄.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '../../src/ui/css-order';
import '../../src/ui/style.css';
import '../../src/ui/tokens.css';
import '../../src/ui/uxui.css';
import '../../src/ui/ux-small.css';
import { VnStage } from '../../src/ui/VnStage';
import { act, newStoryGame } from '../../src/game';

const query = new URLSearchParams(location.search);
const cut = { storyCut: query.get('story') ?? undefined, bondCut: query.get('bond') ?? undefined, ceoCut: (query.get('ceo') ?? undefined) as never };
function App() {
  const [s] = useState(() => {
    const s = newStoryGame(3);
    act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
    return s;
  });
  return <VnStage state={s} picture={query.get('picture')} bg={query.get('bg')} label="장면" clock="DAY 9 · 12:00" chapter="연습실" cast={query.has('picture') || query.has('bg') ? [] : [{ id: 'T03', kind: 'member' }]}
    lines={[{ ...cut, who: 'T03', name: '남도하', text: '오늘 남는 시간엔 뭘 할까요? 저는 뭐든 좋은데 매니저님 생각이 먼저 듣고 싶어요.' }]}
    choices={query.has('pick') ? <ol class="choices fw-acts">{['연습실에 남는다', '밥부터 먹자고 한다'].map((o) => <li key={o}><button class="choice k-go fw-go"><span class="c-body"><span class="c-label">{o}</span></span></button></li>)}</ol> : undefined} />;
}
render(<App />, document.getElementById('app')!);
