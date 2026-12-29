import type {VnLine} from './vn-logic';

// 대사·화자·컷은 원문에서 가져온다. 대본 길이가 달라진 분기는 임의로 자르지 않는다.
// key = 장면 / 구간 / 해당 분기를 해석한 뒤의 원문 줄 수. 번호는 0부터.
function omit(count:number,...cuts:[number,number][]){
 return Array.from({length:count},(_,i)=>i).filter(i=>!cuts.some(([first,end])=>first<=i&&i<end));
}
const edits:Record<string,number[]>={
 // 첫 주는 문답 안에서 줄을 고르지 않고 독립된 상황만 생략한다.
 'd1.pro-a/main/19':omit(19,[4,6]), // 회사 실존 의심, 간판 뒤집기
 'd1.pro-b/main/24':omit(24,[8,10]), // 소파 정리
 'd1.pro-b/reply/19':omit(19,[12,19]), // 통장 잔고
 'd1.door/main/22':omit(22,[4,14]), // 문밖에서 인사 연습 엿듣기
 'd1.call/main/51':omit(51,[5,14],[26,27]), // 외모 감상과 악수 뒤 독백
 'd1.meet/main/40':omit(40,[28,40]), // 나이 맞히기
 'd1.name/main/29':omit(29,[8,11],[12,17],[21,25]), // 에어컨, 지난 작명소
 'd1.named/main/24':omit(24,[5,14]), // 이름을 들었는지 확인하는 퀴즈
 // 회상 속 프로필 정리, 서랍과 의자 사용법
 'd1.leave/main/45':omit(45,[2,8],[27,31],[39,45]),
 'd1.leave/main/46':omit(46,[3,9],[28,32],[40,46]), // DEC-391 첫날 저녁에 읽을 때(「지난주 금요일.」 없음)
 'd3.time-a/main/32':omit(32,[15,29]),
 // 양치, 지난 촬영본과 머리 모양 이야기
 'd1.greet/main/86':omit(86,[0,13],[60,73]),
 'd1.greet/main/38':omit(38,[12,25]), // DEC-391 연습 대목을 첫 주 목요일에 이미 본 판
 // 다른 출연자의 영화 이야기
 'd2.doha/end/56':omit(56,[23,28]),
 // 친구에게 댓글을 부탁하려다 그만두는 대화
 'final.month/main/54':omit(54,[33,47]),
 // 단체 촬영 중 자세 장난, 개인 촬영 뒤 준희의 추가 포즈
 'w10/main/25':omit(25,[3,12]),
 'w10/reply/36':omit(36,[20,36]),
};
// 선택한 연습에 대한 준희와 승재의 답은 각각 한 장면 전부를 남긴다.
 // 쉬는 시간. 거울을 가린 연습 전후는 연결한다(외모 변화 맞히기는 월요일 w2.brow로 옮김, DEC-395)
edits['w02.lesson/main/64']=omit(64,[28,59]);
for(const n of [70,86,87]){
 // 모니터링 뒤 태건의 가족 전화
 edits['w02.monitor/main/'+n]=omit(n,[n-14,n]);
}

// Store the original page number even when the live scene elides a passage.
// Replays, logs and channel delivery keep the complete resolved text.
export function storyPages(id:string,main:VnLine[],choice:VnLine[],reply:VnLine[],end:VnLine[],short:boolean,
 /** 이벤트 관리자로 고친 장면이면 고치기 전 줄 수. 새로 넣은 줄은 줄이지 않는다 */
 size:{main?:number;reply?:number;end?:number}={}){
 // 첫날 이벤트맵 개정판은 생략할 상황까지 편집된 완성 원고다.
 if (size.main !== undefined && main.some(l=>l.was !== undefined) && /^d1\.(pro-a|pro-b|door|call|meet|name|named|leave)$/.test(id)) short=false;
 const source:VnLine[]=[],indices:number[]=[];
 let offset=0;
 for(const [part,lines] of [['main',main],['choice',choice],['reply',reply],['end',end]] as const){
   const selected=short?edits[id+'/'+part+'/'+((part==='choice'?undefined:size[part])??lines.length)]:undefined;
   for(const [i,line] of lines.entries()){
     if(selected&&!line.add&&!selected.includes(line.n??i))continue;
     source.push(line);
     indices.push(offset+i);
   }
   offset+=lines.length;
 }
 return {lines:source,save:(i:number)=>indices[i]??offset+i-source.length,
   resume:(p?:number)=>p===undefined?undefined:p>=offset?source.length+p-offset:
     Math.max(0,indices.filter(n=>n<=p).length-1)};
}
