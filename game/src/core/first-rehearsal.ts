import script from '../../data/day1-practice.json';
import { timedLines } from './day1-practice';
import type { TutScene } from './tutscene';

const roles: Record<string,string> = {표승재:'T01',진태건:'T02',남도하:'T03',안준희:'T20'};
export function rehearsalLines(blocks:typeof script.opening) {
  return timedLines(0,'manager',blocks,420).map(({who,text})=>({who:who ? roles[who]??who : '',text}));
}
const bridge = [
  '처음에는 노래가 끝날 때마다 박수를 쳤다.',
  '세 번째까지는 그랬던 것 같다.',
  '네 번째인가 다섯 번째쯤에야 저 애들이 매번 처음부터 끝까지 같은 노래를 틀어 놓고 조금씩 다른 데를 고치고 있다는 걸 알았다.',
  '그때부터는 나도 나름대로 틀린 데를 찾아보려고 했다.',
  '쉽지 않았다.',
  '진태건:방금 어땠어요?', '나:나는 이번 게 제일 좋았어.', '진태건:그래요?', '나:응.',
  '진태건:승재야. 매니저님은 이번 게 제일 좋으시대.', '표승재:저 넘어질 뻔한 거요?',
  '…….', '나는 의자를 조금 더 앞으로 당겼다.'
];
const lines=rehearsalLines;
const q=script.question;
export const firstRehearsal:TutScene={
  id:'d1.first-practice',slot:'intro',art:'tut/practice',chapter:'WEEK 01 · 맨 앞자리',
  lines:[...lines(script.opening),{who:'T20',text:q.line}],
  choice:{id:'practice',options:[
    {id:'yes',label:q.yes,lines:lines(script.film)},
    {id:'no',label:q.no,lines:lines(script.watch)}
  ]},
  after:lines([{at:200,lines:bridge},...script.afternoon.slice(-3)])
};
