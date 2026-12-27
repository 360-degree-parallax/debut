import first from './contact-w09';
import last from './contact-w11';
import type {Episode,Part} from './contact-book';
import type {GameState} from './model';
import type {ChatThread} from './chat-model';
import {movedAt} from './story-mark';

const rows=new Map<number,string>();
for(const row of (first+'\n'+last).split('\n')){
  const sep=row.indexOf(':');
  rows.set(Number(row.slice(0,sep)),row.slice(sep+1).replace(/^_ \*(.+)\*$/,'_ $1'));
}
const read=(a:number,b=a)=>{
  const lines:string[]=[];
  for(let i=a;i<=b;i++)if(rows.has(i))lines.push(rows.get(i)!);
  return lines.join('\n');
};
const join=(...lines:string[])=>lines.filter(Boolean).join('\n');
const labels:Record<number,string>={
  "99": "너희 둘이 합 맞춘 거 하나만 보여 줘 봐.",
  "121": "걔한테도 한 벌 떠 줘. 직장 다니는 내내 춤추던 게 쪽팔리겠니.",
  "143": "내가 반 받을게. 계정 좀 넘겨 줘.",
  "303": "승재. 일단 걔 직캠부터 보겠지.",
  "319": "태건이. 나 저렇게 생긴 애 좋아해.",
  "333": "도하. 나도 재하는 알잖아.",
  "347": "준희. 얘 노래 다 하고 웃을 때.",
  "365": "나 원래 단체로 좋아해.",
  "383": "너희 중에는 없어.",
  "673": "사진 두 장만 찍어 보자. 네가 보고 골라.",
  "689": "너 지금 찍고 싶어서 나 부른 거잖아. 찍어 봐.",
  "707": "사진은 네 맘에 드는 걸로 해. 넌 어제 거 좋다며.",
  "851": "승재야. 무슨 사진인데?",
  "869": "근데 도하야. 아버님은 어쩌다 방을 만드셨어?",
  "891": "나도 거기 좀 넣어 달라고 해야겠다.",
  "1153": "응. 나는 네가 부른 게 더 좋아.",
  "1185": "이 부분은 네가 더 잘했어. 근데 뒤에는 한번 들어 봐.",
  "1221": "너 이 노래 직접 부르고 싶었어?",
  "1433": "누나분 성함도 같이 써 드릴까요 해 봐.",
  "1459": "같이 연습하는 애가 대신 전해 줘도 되냐고 해 봐. 표승재라고.",
  "1485": "회사로 보내 주게 주소 좀 물어봐. 너도 답장 한 줄 써 주고.",
  "1783": "그럼 오늘 쓴 거 앞에다 표시부터 해 둬.",
  "1801": "옛날 거 마저 읽어도 돼? 나 책상 뒤에 궁금해.",
  "1819": "그날 나 너랑 몇 시에 만나면 돼?",
  "1941": "나 여기 있을게. 다 하면 얘기해.",
  "1955": "그 한 줄은 왜 따로 보내 놨어?",
  "2089": "일단 이번 토요일 오전은 저희가 받을게요.",
  "2115": "남아 있는 거 다 받으면 얼마예요? 대표님한테 여쭤볼게요.",
  "2159": "저희도 아직 다음 달에 여기 쓸지 모르겠어요.",
  "2227": "내가 써 줄까? 펜 잠깐만 빌려줘.",
  "2249": "형한테 직접 얘기할래? 내가 잠깐 찍어서 보내 줄까?",
  "2267": "너 그럼 아홉 시보다 조금 일찍 와?"
};
const titles=["나 그 영상 좀 내려주면 안 되냐","형은 저희 중에 누가 제일 나아요?","남도하 얼굴에 점 누가 지웠냐","어머님들끼리 이미 방이 있으세요?","가이드 부르신 분 누구예요?","저 사람이 왜 저를 팔로우해요?","저 떨어지면 이거 지워주세요","토요일 오전 대관 양도합니다"];
export const monthRooms:Record<string,string>={clip:'T01',pick:'group',dot:'T03',familyPhoto:'taeMom',guide:'T20',follow:'T01',draft:'T02',hall:'rentalDesk',passed:'T02',extended:'T02'};
const list=Object.keys(monthRooms);
type Vars=Record<string,string>;
const line=(lines:string):Part=>({lines});
const scene=(label:string,vn:string,to?:string):Part=>({label,vn,...(to?{to}:{})});
const options=(end:number,...at:number[]):Part=>({answers:at.map((n,i)=>({
  label:labels[n]!,vn:read(n+1,(at[i+1]??end)-1)
}))});
const has=(s:GameState,k:string)=>s.chat?.life?.used.includes('side:'+k);
const published=(s:GameState,re:RegExp)=>s.feed?.posts.some(p=>p.kind==='official'&&!p.rx?.pending&&p.at<=s.day*1440+s.minute&&re.test([p.text,p.photo,p.attachment].join(' ')));
const profile=(s:GameState)=>s.feed?.posts.some(p=>p.kind==='official'&&!p.rx?.pending&&p.at>=63*1440&&p.at<=s.day*1440+s.minute&&/프로필|개인 컷/.test([p.photo,p.attachment,p.text].join(' ')));
export function snapshot(s:GameState):Vars{
  const f=s.opening?.t4?.flags??{};
  const history=(room:string)=>s.chat!.threads.filter(t=>t.room===room&&t.read&&t.at<=s.day*1440+s.minute&&t.at<56*1440)
    .flatMap(t=>t.lines.map(l=>l.text)).join('\n');
  const sj=history('T01');
  const letter=s.chat!.threads.find(t=>t.life==='free-letter'&&t.chosen.includes('follow'));
  const card=s.chat!.threads.find(t=>t.life==='side:card'&&t.read);
  return {
    clip:card?.status==='done'||/체육관 영상 보기/.test(sj)?'1':'',
    apply:card?.lines.some(l=>l.text.includes('저희 회사에 오디션'))?'1':'',
    camera:/카메라 예선|같은 날 오디션/.test(sj)?'1':'',
    draft:letter?.chosen[0]==='r0'?'a':letter?.chosen[0]==='r1'?'b':letter?.chosen[0]==='r2'?'c':'',
    photo:f['s:w10.link']??'',shoes:f['s:w09']??'',
    paid:s.chat!.threads.some(t=>t.room==='T20'&&t.read&&t.lines.some(l=>/공연비.{0,12}(입금됐|받았|들어왔)|학교.{0,10}입금됐/.test(l.text)))?'1':'',
    backup:['chief','ceo','T02'].find(k=>has(s,'backup:'+k))??'',
    public:profile(s)?'1':'',dance:published(s,/안무|댄스|춤 영상/)?'1':'',
    prev:['0','1','2'].find(i=>has(s,'draft:answer:'+i))??'0'
  };
}
export function monthEpisode(id:string,v:Vars):Episode{
  const i=Number(v.answer??0),prev=Number(v.prev??0);
  const make=(...parts:Part[])=>({room:monthRooms[id]!,title:titles[id==='passed'||id==='extended'?6:list.indexOf(id)]!,parts});
  switch(id){
    case 'clip':return make(line(v.clip?read(29,39):read(43,49)),scene('사무실',read(53,95)),
      options(167,99,121,143),scene('스피커폰',join(read(169,205),v.apply?read(211,217):read(207),read(221))));
    case 'pick':return make(line(read(265,299)),options(393,303,319,333,347,365,383));
    case 'dot':return make(line(v.public?join('_ PULSE',read(549,575)):join('_ POST',read(579,583))),
      scene('사진가와 통화',read(587,591)),line(join(read(595,611),v.public?read(615,633):read(637,649))),
      scene('다음 날 · 분장실',read(653,669)),options(723,673,689,707));
    case 'familyPhoto':return make(line(join(read(745),v.photo?read(749,765):read(769,783),read(787,801))),
      {label:'단체 LINK 열기',to:'group'},line(read(805,847)),options(919,851,869,891),
      {label:'승재 개인 LINK 열기',to:'T01'},line(read(921,957)),{label:'태건이 어머님 답장',to:'taeMom'},line(read(961,971)));
    case 'guide':return make(line(join('_ POST · RE. RE. RE. 반 키 내린 거 보내요',read(985,989))),
      scene('보컬 연습실',join(read(993,1009),v.paid?read(1013,1025):read(1029,1037))),
      scene('다음 날 · 녹음실',read(1041,1069)),line(read(1073,1097)),
      scene('금요일 · 녹음실',join('_ POST · 오늘로 당겨 주셔서 감사합니다',read(1101,1149))),
      options(1253,1153,1185,1221),scene('녹음 종료',read(1255,1265)),line(read(1269,1293)));
    case 'follow':return make(line(join(read(1301,1317),'_ ↳ 저를',read(1319,1323),
      v.camera?read(1329,1339):read(1343,1361),v.dance?read(1365,1377):read(1381,1391))),
      scene('PULSE',read(1395,1413),'T03'),line(read(1417,1429)),options(1513,1433,1459,1485),
      scene('연습실',read(1515,1543),'T01'),line(i===1?read(1555,1559):read(1549,1551)),
      {answers:[{label:'방문 일정을 확정한다',lines:join('_ 그날 밤',read(1563,1579))},
        {label:'방문을 보류한다',lines:i===2?'_ 회사로 사인을 발송했다.':'_ 방문 일정 미정'}]});
    case 'draft':return make(line(read(1593,1609)),scene('사무실',join(read(1613,1659),
      v.draft==='a'?read(1663,1675):v.draft==='b'?read(1679,1683):v.draft==='c'?read(1687,1695):read(1699,1703))),
      scene('임시 저장 글 2개',join(read(1707,1725),v.shoes?read(1729):read(1733),read(1737,1779))),
      options(1837,1783,1801,1819),line(read(1839,1847)));
    case 'passed':return make(line([read(1855,1863),read(1867,1873),read(1877,1881)][prev]!),
      scene('PULSE · 최종 게시본',read(1885,1905)));
    case 'extended':return make(line(join([read(1913,1915),read(1919),read(1923,1931)][prev]!,read(1935,1937))),
      options(1971,1941,1955));
    case 'hall':return make(line(join('_ POST',read(1983,2009),v.backup==='chief'?read(2015,2021):v.backup==='ceo'?read(2025,2031):v.backup==='T02'?read(2035):'')),
      {label:'토요일 A홀 매니저',to:'hallManager'},line(read(2041,2085)),options(2187,2089,2115,2159),
      line(join('_ 4분 뒤',read(2189,2203))),scene('금요일 · 건물 현관',read(2207,2223)),
      options(2289,2227,2249,2267),scene('사무실',join(read(2291+i*2),read(2297,2317))));
    default:throw new Error(id);
  }
}

const team=(s:GameState)=>!!s.firstWeek08?.free&&['T01','T02','T03','T20'].every(id=>s.members.some(m=>m.id===id));
// 월말 평가 결과를 알리는 둘(passed · extended)의 날이 아닌 조건
function outcome(s:GameState){
  if(!has(s,'draft:done')||has(s,'passed')||has(s,'extended'))return;
  const result=s.opening?.evals?.find(e=>e.debut&&e.day>=77&&e.seen);
  if(result?.extension)return 'extended';
  if(result?.pass&&((s.company.debutDay!=null&&s.company.debutDay<=s.day)||published(s,/데뷔.{0,8}(확정|발표|합니다|했습니다)/)))return 'passed';
}
/** 툴에서 옮긴 연락이 지금 나갈 수 있나(날 말고) */
export const monthReady=(s:GameState,id:string)=>team(s)&&(id==='passed'||id==='extended'?outcome(s)===id:s.company.debutDay==null);
export function dueMonth(s:GameState){
  if(s.day<56||!team(s))return;
  const d=s.day;
  if(d>=84){
    const id=outcome(s);
    if(id&&!movedAt('CONTACT/'+id))return id;
  }
  if(d>=84||s.company.debutDay!=null)return;
  const week=Math.floor(d/7)-8;
  const id=list[week*2]!,other=list[week*2+1]!;
  const free=(x:string)=>!has(s,x)&&!movedAt('CONTACT/'+x);
  if(free(id)&&d%7>=(week===0?2:0))return id;
  if(free(other)&&d%7>=(week===0?4:3))return other;
}
export function monthMail(id:string,v:Vars){
  if(id==='dot'&&!v.public)return read(579).slice(2);
  if(id==='guide')return 'RE. RE. RE. 반 키 내린 거 보내요\n'+read(987,989).replace(/^_ /gm,'');
  if(id==='hall')return read(1983,1989).replace(/^_ /gm,'');
}
export function monthFollow(id:string,i:number){
  if(id==='clip')return [['T01',[read(227,231),read(235,239),read(243,251)][i]!]];
  if(id!=='pick')return [];
  return [
    ['T20',join(read(399,403),i===3?read(407,417):read(421,433))],
    ['T01',join(read(437,445),i===0?read(449,459):read(463,469))],
    ['T03',join(read(473,481),i===2?read(485,491):read(495,501))],
    ['T02',join(read(505,513),i===1?read(517,525):read(529,535))]
  ];
}
export function publicFollow(s:GameState){
  if(!s.feed||!s.chat?.life)return;
  const post=(id:string,member:boolean,body:string,replies:string)=>{
    if(has(s,id))return;
    s.chat!.life!.used.push('side:'+id);
    const lines=replies.replace(/^_ /gm,'').split('\n');
    s.feed!.posts.push({id:'contacts-'+id,at:s.day*1440+s.minute,kind:member?'member':'fan',
      author:member?'T02':'contactFan',...(!member?{byline:{name:'유자',handle:'@유자'}}:{}),
      photo:null,text:body.replace(/^_ /gm,''),likes:0,comments:lines.length,lines,signal:null});
  };
  if(has(s,'dot:done')&&profile(s))post('dotReplies',false,read(725).split('　')[1]!,read(727,731));
  if(has(s,'passed:done'))post('debutLetter',true,read(1887,1895),read(1897,1905));
}
