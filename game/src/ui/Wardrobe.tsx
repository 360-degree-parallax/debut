import { memberName } from './Attendance';
import { portraitUrl } from './Face';
import { shownCostumesOf } from './costume-guard';
import { bustArt } from './new-art';

// DEC-224: 임시 의상 화면. 상반신 의상 화면을 새로 만들기 전까지 네 멤버 상반신과 입고 있는 옷만 보임
const members = [
  { id:'T01', tone:'#a1d6ff' }, { id:'T02', tone:'#ff737b' },
  { id:'T03', tone:'#ffd376' }, { id:'T20', tone:'#d8c4ff' },
];

export function Wardrobe() {
  return <div class="look-room">{members.map(({id,tone})=>{
    const name = memberName(id);
    const products = shownCostumesOf(id); // 상반신 대조 전 상품은 걸러짐. 지금은 팀 연습복만
    return <figure key={id} class="look-card" style={{'--tone':tone}} data-costume-count={products.length}>
      <img src={portraitUrl(bustArt(id))} alt={name+' 팀 연습복'}/>
      <figcaption><strong>{name}</strong><span>팀 연습복　<em>착용 중</em></span></figcaption>
    </figure>;
  })}</div>;
}
