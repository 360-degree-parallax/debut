// LINK · 관계 갈래
import './talk-link.mjs';
import './talk-bond.mjs';
import './talk-chat.mjs';
import './talk-scenes.mjs';
import './talk-daily.mjs';
import './talk-life.mjs';
import './talk-contacts.mjs';
import './talk-rest.mjs';
import './talk-visit.mjs';
import './talk-together.mjs';
import './talk-meet.mjs'; // 값 번호는 부른 차례로 매겨져 글 식별값에 들어간다. 새 파일은 맨 뒤에
import './talk-weekend.mjs';
import './talk-rival.mjs';
import './talk-work.mjs';
import './talk-pair.mjs';
import './talk-take.mjs';
import { smooth } from './names.mjs';
import { have } from './talk-lib.mjs';

// 「이름　글」이 한 줄에 붙은 것은 말한 사람 자리로 옮긴다
const NAMED = /^(@\S+|검토자 \d+|김 선생님|안준희|친구|신랑|승재 할머니)\u3000(.+)$/s, story = (t) => t.replace(/사연 [a-z]+ (풀림|닫힘)/g, '사연 $1');
const fix = (l) => {
  const m = l[0] === '' && NAMED.exec(l[1]); if (m) [, l[0], l[1]] = m;
  if (l[0] && l[1].startsWith(l[0] + ': ')) l[1] = l[1].slice(l[0].length + 2);
  l[1] = smooth(story(l[1]));
};
for (const { beats } of have.values()) for (const b of beats) {
  for (const l of [...b.lines, ...(b.after ?? []), ...(b.ask ?? []).flatMap((o) => o.lines ?? [])]) fix(l);
  for (const o of b.ask ?? []) if (o.fx) o.fx = o.fx.map(story);
}
export default [...have.values()];
