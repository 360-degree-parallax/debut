import type {VnLine} from './vn-logic';
import {tutorialPages} from './tutorial-brief';

// 대사·화자·컷은 원문에서 가져온다. 대본 길이가 달라진 분기는 임의로 자르지 않는다.
// key = 장면 / 구간 / 해당 분기를 해석한 뒤의 원문 줄 수. 번호는 0부터.
function omit(count:number,...cuts:[number,number][]){
 return Array.from({length:count},(_,i)=>i).filter(i=>!cuts.some(([first,end])=>first<=i&&i<end));
}
const edits:Record<string,number[]>={
 // 첫 주는 문답 안에서 줄을 고르지 않고 독립된 상황만 생략한다.
 'd1.pro-a/main/24':omit(24,[4,6],[19,24]), // 회사 실존 의심, 간판 뒤집기
 'd1.pro-b/main/25':omit(25,[8,10]), // 소파 정리
 'd1.pro-b/reply/20':omit(20,[13,20]), // 통장 잔고
 'd1.door/main/23':omit(23,[4,15]), // 문밖에서 인사 연습 엿듣기
 'd1.call/main/52':omit(52,[5,14],[26,28]), // 외모 감상과 악수 뒤 독백
 'd1.meet/main/40':omit(40,[28,40]), // 나이 맞히기
 'd1.name/main/29':omit(29,[8,11],[12,17],[21,25]), // 에어컨, 지난 작명소
 'd1.named/main/24':omit(24,[5,14]), // 이름을 들었는지 확인하는 퀴즈
 'd1.leave/main/47':[1,3,12,13,16,20,22,25,26,27,37,39,45,46],
 'd2.morning/main/33':[0,1,3,8,9,11,14,15,18,20,21,25,30,31],
 'd2.office/main/39':[0,4,8,16,17,18,19,30,32,33,36,38],
 'final.month/main/47':[0,1,3,5,13,14,15,16,17,18,19,20,40,41,42,43,45,46],
 'final.train/main/19':[0,1,3,5,6,7,8,13,14,15,17,18],
 'final.train.reply/main/21':[0,1,2,3,4,5,6,7,15,16,17,18,19,20],
 'd2.junhee/main/35':[0,2,22,24,26,29,30,31,33,34],
 'd2.junhee/reply/18':[0,3,4,6,8,9,10,11],
 'd3.time-a/main/32':[0,5,7,8,15,16,18,23,24,30,31],
 'd3.time-a/end/46':[0,1,2,3,4,5,7,15,16,18,31,32,33,38,39],
 'd1.greet/main/86':[55,57,73,77,78,79,80,81,82,84,85],
 'd1.greet/reply/12':[0,1,2,9,10,11],
 'd1.greet/reply/10':[0,3,4,5,6,7,9],
 'd3.files/reply/28':[0,2,4,5,11,13,14,15,22,26,27],
 'd3.files/reply/31':[0,2,3,5,11,21,22,25,29,30],
 'd3.files/end/39':[0,2,3,4,5,6,27,32,34,35,36],
 'd4.morning/main/116':[0,28,29,30,44,49,51,53,78,98,99],
 'b.drama/main/25':[0,1,4,7,8,10,15,16,24],
 'd2.doha/main/21':[2,5,7,11,14,19,20],
 'd2.doha/reply/34':[2,5,14,15,20,21,28,30,31,32,33],
 'd2.doha/reply/32':[0,3,4,5,10,11,12],
 'd2.doha/reply/26':[3,5,7,9,20,21,23],
 'd2.doha/end/56':[20,21,37,39,41,42,43,45,50,51],
 'd4.group/main/39':[0,1,2,6,10,12,13,16,19,26,27,28,30,32,33,36,37,38],
 'd7.exit/end/17':[0,1,2,6,7,10,12,14,16],

 'w08/end/15':[0,1,4,5,8,10,11,14],
 'w10/main/25':[0,2,11,12,14,15,16,18,20,21,22,24],
 'w10/reply/36':[0,1,13,15,16,17,18,19],
 'w10/reply/34':[0,1,2,3,30,31,33],
 'w10/end/21':[1,2,3,5,6,7,11,15,16,17,18,19],
};
// Keep the inserted ticket message and photo before "지금?".
for(const n of [33,34,35]){
 edits['w08/main/'+n]=[0,1,2,3,5,7,8,9,13,16,...Array.from({length:n-30},(_,i)=>22+i),n-8,n-7,n-3,n-1];
}
for(const count of [91,99,101]){
 const callback=count===99?[27,28,29,31,32,33]:count===101?[29,30,31,33]:[];
 edits['w02.lesson/main/'+count]=[...callback,...[35,39,41,45,48,53,54,55,94,96,97].map(i=>i+count-99)];
}
for(const count of [70,86,87]){
 const callback=count===86?[8,10,14,19,20,23]:count===87?[11,12,18,22,23]:[];
 edits['w02.monitor/main/'+count]=[0,...callback,...[24,35,37,38,64,65,67,68].map(i=>i+count-86)];
}
for(const n of [26,30])edits['d3.files/main/'+n]=[0,2,4,7,8,9,10,11,13,16,17,...(n===30?[25,26,27,28]:[]),n-1];

const bridges:Record<string,Record<number,string>>={
 'd4.morning':{0:'남도하가 사람 흉내를 잘 낸다. “그럼 나는?” 했더니 셋이 벌써 웃는다.',78:'저는 승재 형 소개해도 돼요?'},
 'final.month':{13:'단톡에 단체 사진이 두 장 올라왔다. 잠깐, 두 번째 게 낫나?'},
};

// d1.leave와 d1.greet는 각각 2주와 3주에 재생된다.
const firstWeek=new Set(['d1.pro-a','d1.pro-b','d1.door','d1.call','d1.call-b','d1.meet','d1.name','d1.named','d1.first-practice','d1.night']);

// Store the original page number even when the live scene elides a passage.
// Replays, logs and channel delivery keep the complete resolved text.
export function storyPages(id:string,main:VnLine[],choice:VnLine[],reply:VnLine[],end:VnLine[],short:boolean){
 const source:VnLine[]=[],indices:number[]=[];
 let offset=0;
 for(const [part,lines] of [['main',main],['choice',choice],['reply',reply],['end',end]] as const){
   const selected=short?edits[id+'/'+part+'/'+lines.length]:undefined;
   for(const i of selected??lines.keys()){
     const line=lines[i]!;
     const text=selected && part==='main' ? bridges[id]?.[i] : undefined;
     source.push(text?{...line,text}:line);
     indices.push(offset+i);
   }
   offset+=lines.length;
 }
 // Keep the answer boundary stable when picking a choice on the last page.
 const head=indices.filter(i=>i<main.length).length;
 const grouped=tutorialPages(source.slice(0,head),short && !firstWeek.has(id));
 const pages=[...grouped.lines,...source.slice(head)];
 const starts=pages.map((_,i)=>indices[grouped.save(i)]!);
 return {lines:pages,save:(i:number)=>starts[i]??offset+i-pages.length,
   resume:(p?:number)=>p===undefined?undefined:p>=offset?pages.length+p-offset:
     Math.max(0,starts.filter(n=>n<=p).length-1)};
}
