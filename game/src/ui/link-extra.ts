import chat from '../../data/chat.json';

const habits = new Map(Object.entries(chat.profiles.habitText.photoMeta).map(([id, slot]) => [id, slot.text]));
// 취미 사진이 없는 멤버도 팬 반응 캡처는 보낸다(DEC-358)
const senders = ['T01','T02','T03','T20'];
const titles = new Map([
  ['lf_capture','팬 반응 캡처'],
  ['alumni:retire:0','노을 진 동네 사진'],
  ['alumni:retire:1','아침 식탁 사진'],
]);
const image = (key:string) => 'art/link-extra/'+key.replace(/:/g,'-')+'.webp';

const arcShots = new Map([
  ['ma:push:1',{id:'arc:group',src:'art/link-pfp/ma-seungjae-group-shot.webp',alt:'표승재가 찍은 단체 사진'}],
  ['ma:push:2',{id:'arc:shoes',src:'art/link-pfp/plain-sneakers.webp',alt:'표승재의 흰 운동화'}],
]);
export function extraPhoto(tpl:string|undefined, from:string, meta?:string) {
  if (!tpl) return;
  if(from==='T01' && arcShots.has(tpl))return arcShots.get(tpl);
  const key = meta && habits.get(from) === meta ? 'habit:'+from : tpl;
  const alt = key === tpl ? titles.get(key) : meta;
  if (!alt) return;
  if (key.startsWith('alumni:')) {
    if (!from.startsWith('alumni:')) return;
    return { id:key, src:image(key), alt };
  }
  if (!senders.includes(from)) return;
  return { id:key==='lf_capture' ? key+':'+from : key, src:image(key), alt };
}

export const extraPhotos = [
  ...Array.from(arcShots.values(),shot=>({id:shot.id,who:'T01',image:shot.src,title:shot.alt})),
  ...Array.from(habits, ([who,title]) => ({id:'habit:'+who, who, image:image('habit:'+who), title})),
  ...Array.from(titles, ([key,title]) => (key==='lf_capture' ? senders : ['퇴소 후 근황'])
    .map(who => ({id:key==='lf_capture' ? key+':'+who : key, who, image:image(key), title}))).flat(),
];
