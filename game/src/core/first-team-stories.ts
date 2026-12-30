import { pairKey, type GameState, type Incident, type TaskOrder } from './model';
import { inEight, say8, type Take } from './free-eight';

export interface Story {
  door?:import('./door-story').Door;
  pair?: string;
  prepared?: boolean;
  filmed?: boolean;
  published?: boolean;
  returned?: boolean;
  report?: { title: string; body: string; check: string; statement: string; truth: boolean };
  outcome?: string;
}

interface Pitch {
  from: string;
  ask: string;
  again: string;
  ready: string;
  later: string;
  room: string;
  caption: string;
  fan: string;
  after: string;
}

// 연습실에서 본 일과 공개 영상에 실제로 들어간 부분을 구분한다.
export const pitches: Record<string, Pitch> = {
  'T01|T02': {
    from:'T01', ask:'태건이 형이 저 처음에 춤 알려 준 거요\n그거 다시 찍어도 돼요?\n형은 그날 거 지운 줄 알아요',
    again:'형한테 그날 거 보여 줬어요\n옆에 서서 같이 해 보니까 저는 아직도 거기서 쉬더라고요',
    ready:'옛날 건 빼고요\n지금 둘이 하는 것만 찍을게요', later:'그럼 형한테만 보내 주고 지울게요',
    room:'진태건이 자꾸 오른쪽을 비워 놨다. 표승재가 거기 서자 그제야 처음부터 셌다.',
    caption:'진태건 · 표승재 〈둘, 셋〉\n00:06 진태건이 두 번 손뼉을 친다. 표승재가 한 박자 쉬고 들어온다.',
    fan:'승재 들어오자마자 태건이 손 내려가는 거 봐', after:'형이 저 들어올 때까지 계속 박수 치고 있었네요\n소리만 들어서 몰랐어요',
  },
  'T01|T03': {
    from:'T01', ask:'매니저님 혹시 여덟번째레인 보셨어요?\n도하랑 수영장 문 잠그는 거 한번 찍어 보면 어떨까요',
    again:'저번에 수영장 문 잠그는 거요\n도하가 연습실 열쇠 빌려 왔대요',
    ready:'네 그럼 저희가 맞출게요', later:'그럼 저희끼리 한번 해 보고 다시 연락드릴게요',
    room:'남도하가 종이를 도로 붙였다. 표승재가 아까 찍어 둔 사진을 보고 종이를 조금 왼쪽으로 옮겼다.',
    caption:'표승재 · 남도하 〈그거 몇 화예요?〉',
    fan:'저기 문은 왜 열리는 거예요', after:'도하가 가방 누구 거냐는 댓글에 답 달아도 되냐는데요',
  },
  'T01|T20': {
    from:'T20', ask:'저 승재 형이랑 둘이 찍어도 돼요??\n제가 짠 거 형이 좀 봐줬는데\n처음에 손 드는 데는 제가 한 거예요',
    again:'매니저님 저 이번엔 제 거 먼저 찍어 놓고 형한테 보여 주려고요\n나중에 둘이 한 거랑 붙여 봐도 돼요?',
    ready:'형한테 제가 말할게요!!\n두 개 다 찍자고요', later:'아 네 그럼 저 혼자 연습해 둘게요',
    room:'표승재가 손을 들었다가 내렸다.\n“준희야. 너 아까 여기 어떻게 했어?”\n안준희가 내 쪽을 봤다. 아까 찍은 걸 달라는 소리였다.',
    caption:'안준희 · 표승재 〈처음 여덟 박자〉\n00:03 안준희 혼자. 00:11 같은 자리에서 표승재가 한 손을 조금 늦게 든다.',
    fan:'준희가 알려 주는 쪽이었어??? 앞에 다시 보고 옴', after:'형이 저보고 다음 것도 해오래요\n몇 초까지예요????',
  },
  'T02|T03': {
    from:'T02', ask:'도하가 제 부분까지 불러 놓은 게 있는데 혹시 둘이 부른 것도 한 번 들어 봐 주실 수 있어요?\n제가 중간에 들어가서 도하 혼자 한 게 없네요',
    again:'저번에 제가 같이 불러 버린 데요 이번엔 도하 먼저 녹음해 놓고 제가 나중에 들어가 보려고요',
    ready:'네 제가 헤드폰 하나 더 빌려 놓을게요', later:'그럼 도하한테는 제가 듣고 싶어서 부탁했다고 할게요',
    room:'진태건이 헤드폰을 벗어 내 귀에 대 줬다. 노래가 잘 들렸다. 옆에서 남도하가 부르고 있는 것까지 두 번씩.',
    caption:'남도하 · 진태건 〈한 소절씩〉\n00:21 남도하가 숨을 들이쉬는 사이 진태건이 마지막 글자를 이어 부른다.',
    fan:'이어폰 한쪽 빠져서 이제야 알았는데 이거 왼쪽 오른쪽 따로 들어 봐요', after:'저희 같이 부른 데보다 도하 혼자 부른 데를 많이 돌려 들으시더라고요\n저도 거기가 좋았거든요',
  },
  'T02|T20': {
    from:'T20', ask:'태건이 형이랑 저랑 둘이 찍는 거요\n형들한테 아직 말 안 하셨죠??\n아 제가 매니저님한테도 지금 처음 말하나',
    again:'저 이제 형들한테 얘기했어요\n태건이 형이랑 키 재는 거 맨발로 해야 된대요',
    ready:'넵!! 줄자 제가 가져갈게요', later:'그럼 오늘 날짜만 적어 놔도 돼요? 나중에 비교하게요',
    room:'안준희가 벽에 등을 붙였다. 진태건이 머리 위에 책을 얹자마자 고개를 돌렸다.\n“형, 저번에 어디였어?”',
    caption:'안준희 · 진태건 〈맨발로〉\n00:08 진태건이 책을 수평으로 맞춘다. 00:13 안준희가 발뒤꿈치까지 화면에 나오게 카메라를 내린다.',
    fan:'책 눕히자마자 준희가 숨 참는 소리 남', after:'저 진짜 발 안 들었거든요??\n발 나오는 데 잘라서 저한테 좀 보내 주세요',
  },
  'T03|T20': {
    from:'T03', ask:'준희가 옛날에 제가 하던 인사 어디서 봤대요\n같이 해 달라는데요\n그거 지금 저희 이름으로 해도 돼요?',
    again:'인사요? 준희가 제 거 다 외웠대요\n저는 준희 걸 아직 못 외워서요',
    ready:'그럼 준희한테 제 앞에서 한 번만 해 보라고 할게요', later:'네 저도 그거 어디서 봤는지만 좀 물어볼게요',
    room:'안준희가 남도하의 인사를 했다. 무릎을 굽혔다 펴면서 손을 흔들었다. 남도하도 따라 일어났다.\n“나 저렇게까지 내려갔어?”',
    caption:'남도하 · 안준희 〈서로 소개하기〉\n00:04 안준희 “안녕하세요. 남도하입니다.”\n00:09 남도하가 무릎을 짚고 일어난다.',
    fan:'남도하 자기 이름 들리자마자 같이 입 움직임', after:'저도 따라 했다고요?\n저 계속 준희만 봤는데',
  },
};

type Lines = Record<string, string>;
const family: Record<string, Lines> = {
 T01:{ask:'내일 집에 좀 들러도 돼요?\n제 책상 버린대서요\n서랍만 빼 오면 돼요',send:'네 줄자도 가져갈게요',drive:'차에 뭐 실려 있어요?\n아 서랍 하나예요',later:'그럼 서랍 열어서 사진부터 찍어 달라고 할게요'},
 T02:{ask:'내일 집에 사람이 있어야 이삿짐 견적을 봐 주신다는데 오전에 제가 다녀와도 될까요?\n끝나는 시간은 제가 다시 전화해 볼게요',send:'네 오시는 분한테 저한테 바로 연락 달라고 해 놓을게요',drive:'그럼 가는 길에 부동산 앞에서 잠깐만 세워 주실 수 있어요?',later:'네 주말에도 오시는지 물어볼게요'},
 T03:{ask:'내일 집에 좀 갔다 와도 돼요?\n어릴 때 찍은 거 테이프로 갖고 있는 거 있잖아요\n그거 맡기러 가는데 저보고 와서 고르래요',send:'저도 뭐가 있는지 몰라서요 보고 연락드릴게요',drive:'같이요? 그럼 가는 길에 옛날 사진 좀 보여 드릴까요',later:'다음에요? 그럼 일단 제 거 빼 놓으라고 할게요'},
 T20:{ask:'저 내일 집에 가도 돼요??\n교복이 두 벌인데 이름표 달린 건 집에 있대요\n저 있는 줄 알고 이미 찾았다고 했거든요',send:'네!! 체육복도 같이 가져올게요',drive:'엄마한테 차 가지고 오지 말라고 할게요!!',later:'네 그럼 택배로 부쳐 달라고 할게요'},
};
const money: Record<string, Lines> = {
 T01:{ask:'정산할 때 편집 프로그램도 들어가요?\n제 카드로 나간 거요\n이번 달까지만요',explain:'아 그럼 결제한 날짜별로 나눠서 보낼게요',audit:'첫 줄이랑 맨 밑에 거요\n같은 날인데 하나는 취소예요',company:'담당자분 성함만 알려 주세요'},
 T02:{ask:'제가 애들 거까지 같이 계산하고 나중에 받은 게 좀 있는데 정산할 때 그건 어떻게 적으면 돼요?',explain:'그럼 제가 받은 건 옆에 따로 써 놓을게요',audit:'잠시만요 이 날은 제가 얻어먹었는데 제 이름이 있네요',company:'그럼 제가 한꺼번에 물어보고 애들한테 알려 줄게요'},
 T03:{ask:'정산서요 저한테도 따로 와요?\n예전엔 집으로 가서 저는 한 번도 못 봤거든요',explain:'제가 먼저 받아도 되는 거죠?',audit:'여기 제가 사인하는 거예요?\n아 그 밑에요',company:'회사에요? 그럼 누구 찾으면 돼요?'},
 T20:{ask:'저 정산할 때 통장 사본 내잖아요\n돈 안 들어오는 달에도 내요??\n오늘 은행 가야 되나 해서요',explain:'아 그럼 지금 있는 거부터 찍어 놓을게요!',audit:'저 이거 한 번만 더 보여 주세요\n엄마가 물어보면 제가 얘기하게요',company:'네 제가 물어볼게요'},
};
const birthday: Record<string, Lines> = {
 T01:{party:'아 잠깐만요\n저도 그거 찍을래요 불 다시 붙여 주세요',msg:'어떻게 아셨어요?\n저 생일 표시 꺼 놨는데'},
 T02:{party:'저 가지러 오라고 하신 접시가 이거였어요? ㅎㅎ\n그럼 저 오늘 한 장만 같이 찍어 주세요',msg:'감사합니다 저 오늘은 조금 일찍 들어가 봐도 될까요?'},
 T03:{party:'제 이름이요?\n아 케이크에 남도하라고 써 있는 거 처음 봐요\n초 꽂기 전에 찍으신 분 있어요?',msg:'저요? 아 벌써 오늘이구나\n매니저님 저 오늘 몇 시에 끝나요?'},
 T20:{party:'벌써 껐어요???\n저 아직 소원 안 빌었는데\n아 영상에 제 목소리도 들어가요? 그럼 잠깐만 꺼 주세요',msg:'매니저님 이거 단톡에 한번만 더 보내 주시면 안 돼요??\n형들이 아직 몰라요'},
};
const attendance: Record<string, Lines> = {
 T01:{ask:'제가 앞에서 찍어 준다고 뒤에 서 있었어요\n첫 번째 거 보시면 거울에 저 나와요',penalty:'네 다음부터 먼저 말씀드릴게요',back:'표승재가 삼각대를 세우기 전에 출석표부터 내밀었다.'},
 T02:{ask:'저 문 앞에서 전화 받다가 늦었어요 애들 들어갈 때 제 이름까지 불렀다는데 제가 정정할게요',penalty:'네 저 늦은 시간은 제가 다시 적어 놓을게요',back:'진태건이 문을 열고 들어오며 시계를 봤다. 내 시계도 보더니 이쪽이 이 분 빠르단다.'},
 T03:{ask:'제가 빠졌다고요?\n아 앞에 반 시간은 못 들어갔어요\n밖에서 제 순서 기다렸는데 안 부르셔서',penalty:'네 다음엔 안에서 기다릴게요',back:'남도하가 안에서 문을 조금 열어 뒀다. 복도에서 제 이름이 들리자 바로 대답했다.'},
 T20:{ask:'저 그날 못 갔어요\n형한테만 얘기했어요\n선생님한테는 제가 지금 전화드릴게요',penalty:'네. 제가 말씀드릴게요',back:'안준희가 휴대폰을 건넸다. 트레이너한테 보낼 문자를 써 놓고 보내는 데만 한참 걸렸다.'},
};

const rows: Record<string, Record<string, Lines>> = {family_call:family,settle_q:money,birthday,skip_practice:attendance};

/** 아직 안 꺼낸 그 멤버의 개인 이야기인가. 반복 업무로 묶지 않는다 */
export const introduced=(s:GameState,id:string,who?:string)=>
  !!who&&inEight(s)&&!!rows[id]?.[who]&&!s.incidents.some(i=>i.id===id&&i.members[0]===who);

export function introduction(s:GameState,i:Incident,truth:boolean) {
  if(!inEight(s))return;
  const [a,b]=i.members;
  if(i.id==='opinion_drop'){
    const report=truth ? {
      title:'공연 뒤에 남은 의자 열두 개',
      body:'“앉을 때는 가져가더니 끝나니까 아무도 없더라.” 연습생 발표회 때 대관을 맡았다는 글쓴이가 객석 뒤에 쌓인 접이식 의자 사진을 올렸다.',
      check:'대관 담당자와 통화했다. 철수표에 우리 팀 이름이 있었다.\n진태건 “제가 차에 먼저 타라고 했어요. 나머지는 제가 하겠다고요. 근데 저도 그냥 탔어요.”',
      statement:'발표회 당일 저희가 맡은 객석 정리를 마치지 않고 떠났습니다. 남아서 정리하신 분들께 사과드립니다.',truth,
    } : {
      title:'발표회 끝나자마자 짐을 두고 떠났다?',
      body:'“차 타는 건 봤는데 짐 옮기는 건 못 봤어요.” 당시 관객이 올린 사진에 문 앞 상자 여섯 개와 떠나는 승합차가 찍혀 있다.',
      check:'표승재 “저 차 한 번 더 와요. 저기 맨 위에 제 가방인데.”\n대관 담당자가 보내 준 반출 확인서에는 같은 차 번호가 십칠 분 간격으로 두 번 적혀 있다.',
      statement:'사진에 찍힌 차량은 첫 운행을 마치고 17분 뒤에 돌아왔습니다. 현장 담당자와 두 번째 운행 때 남은 짐을 옮긴 기록을 확인했습니다.',truth,
    };
    i.story={report};
    return report.title+'\n'+report.body;
  }
  if(!a)return;
  if(i.id==='duo_request'&&b){
    const pair=pairKey(a,b),copy=pitches[pair];
    if(!copy)return;
    const previous=s.incidents.find(x=>x.story?.pair===pair&&x.status==='done');
    i.members=copy.from===a?[a,b]:[b,a];
    i.story={pair};
    if(pair==='T01|T03'){
      i.story.door={};
      i.blocking=true;
    }
    return previous?copy.again:copy.ask;
  }
  const text=rows[i.id]?.[a];
  if(!text)return;
  i.story={};
  const name=s.members.find(m=>m.id===a)!.name;
  if(i.id==='birthday')return '오늘은 '+name+' 생일이다. 단체방에 축하한다고 쓰다가 전송 버튼 앞에서 손을 멈췄다. 여기다 쓰면 케이크는 언제 꺼내지.';
  if(i.id==='skip_practice')return '트레이너입니다. '+name+' 씨 첫 시간 출석 칸이 비어 있습니다. 늦게 들어왔는지 그날 못 왔는지 본인에게도 확인 부탁드립니다.';
  return text.ask;
}

export function storyReply(i:Incident,id:string,success:boolean){
  const p=i.story!;
  if(p.report){
    p.outcome=id==='reveal'?p.report.statement:id==='cover'?'기사 주소를 다시 열었다. 기사는 내려갔는데 처음 글에 달린 답글 수가 하나 늘었다.':'원글 주소와 대관 담당자 번호를 같이 저장해 뒀다.';
    return;
  }
  if(p.pair){
    const copy=pitches[p.pair]!;
    p.prepared=id==='pass_up'||(id==='plan'&&success);
    if(id==='later')return copy.later;
    if(!success)return '그럼 어디까지 준비해서 다시 드리면 돼요?';
    if(p.door&&id==='pass_up')return '아 거울에 제가 나오네요 이걸로 한번 해볼게요';
    return copy.ready;
  }
  if(!success&&id==='audit')return '이거 두 장 날짜가 다른데요\n어느 쪽부터 볼까요?';
  if(!success&&id==='ask')return '그날이요?\n저 선생님한테 먼저 말씀드릴게요';
  if(id==='ask'||id==='audit')p.prepared=true;
  return rows[i.id]?.[i.members[0]!]?.[id];
}

export function nextPractice(s:GameState,o:TaskOrder){
  if(!inEight(s)||!['train_solo','train_joint','train_team4','practice_group'].includes(o.task))return;
  const i=s.incidents.find(x=>x.id==='skip_practice'&&x.story?.prepared&&!x.story.returned&&
    x.day<s.day&&s.day-x.day<=7&&(!o.members.length||o.members.includes(x.members[0]!)));
  if(!i)return;
  i.story!.returned=true;
  return attendance[i.members[0]!]!.back;
}

export function proposal(s:GameState,o:TaskOrder){
  const who=o.members[0],tag=o.duoSync;
  if(!who||!tag?.video||!inEight(s))return;
  const key=pairKey(who,tag.with);
  return [...s.incidents].reverse().find(i=>i.story?.pair===key&&i.status==='done');
}

export function duoTake(s:GameState,o:TaskOrder,key:string,success:boolean):Take|undefined{
  const i=proposal(s,o),p=i?.story;
  if(!i||!p?.prepared||p.filmed||!success||i.day>s.day)return;
  const clip=s.duoSync?.[p.pair!]?.video;
  if(clip?.day!==s.day||!i.members.every(m=>clip.members.includes(m)))return;
  if(p.door&&(!p.door.cut||p.door.cut==='private'))return;
  p.filmed=true;
  return {key,code:'pair',day:s.day,proposal:i.uid,pair:p.pair,door:p.door?.cut};
}

export function publishPair(s:GameState,t:Take){
  const i=s.incidents.find(i=>i.uid===t.proposal);
  if(!i?.story?.filmed||i.story.published||!t.source||i.story.pair!==t.pair)return false;
  i.story.published=true;
  return i.chosen==='plan';
}

// 다음 업무 결과에서만 공개 반응을 전한다. 답을 요구하는 연락을 추가하지 않는다.
export function afterPair(s:GameState){
  if(!inEight(s))return;
  const t=s.filmBook?.takes.find(t=>t.pair&&(!t.door||['bag','trim','edit'].includes(t.door))&&t.source&&t.at!==undefined&&t.at+3<=s.day*1440+s.minute&&
    s.feed?.posts.some(p=>p.id===t.source)&&s.incidents.some(i=>i.uid===t.proposal&&i.story?.published&&!i.story.returned));
  if(!t)return;
  const i=s.incidents.find(i=>i.uid===t.proposal)!;
  i.story!.returned=true;
  const copy=pitches[t.pair!]!;
  say8(s,i.uid+'/published',copy.from,(t.door==='edit'||t.door==='trim'?'제 목소리 안 들어갔죠?\n저 지금 밖이라 소리를 못 들어서요':copy.after).replaceAll('\n','|'));
}

const review:Record<string,Lines>={
 T01:{ok:'저 그럼 이걸 원본으로 남겨 둘게요',fix:'바뀐 데만 저한테도 보내 주세요\n다음에 또 거기서 틀릴 거 같아서',block:'네 올리기 전에 친구한테도 보여 주려고 했는데 그건 안 할게요',selfie:'그럼 아까 거 말고 제 얼굴 나온 게 올라가는 거죠?',omit:'네 사진은 제 폰에만 둘게요'},
 T02:{ok:'저 올라간 거 확인했어요 다른 애들한테도 주소 보내 놓을게요',fix:'제가 애들한테 아까 쓴 대로 얘기해 놔서요 바뀐 거 제가 다시 알려 줄게요',block:'그럼 오늘은 글 안 올라간다고 제가 얘기해 둘게요',selfie:'다른 사진은 제가 따로 빼 놓을게요',omit:'그럼 사진 기다리던 애한테는 제가 따로 보내 줄게요'},
 T03:{ok:'그대로요? 저 한참 고치다 처음에 쓴 걸로 보낸 건데',fix:'아 거기요? 저 소리 내서 읽어 보니까 알겠어요',block:'저도 지울까요? 제가 쓴 거요',selfie:'제 사진이요? 아 저 혼자 있는 거',omit:'글만요? 그럼 맨 앞에 한 줄 더 쓸걸'},
 T20:{ok:'벌써요?? 저 제 폰으로 보고 올게요',fix:'잠깐만요 저 아까 거 복사해 놔서\n지금 올라간 거 다시 복사할게요!',block:'네 저한테 있는 것도 안 보낼게요',selfie:'앗 저 혼자 있는 거요?? 잠깐만 링크 좀 주세요',omit:'아 사진은 안 나가는구나\n형들한테 제가 말할게요'},
};
export function reviewAnswer(s:GameState,uid:string,member:string,action:string){
  if(!inEight(s))return;
  const line=review[member]?.[action];
  if(!line)return;
  const key='review/'+uid;
  if(s.inbox.some(m=>m.id.startsWith('review/')&&m.from===member&&m.day===s.day))return;
  say8(s,key,member,line.replaceAll('\n','|'));
}

export function evaluationMemory(s:GameState,day:number,pass:boolean){
  if(!inEight(s)||day<21||day>55)return;
  const recent=s.incidents.filter(i=>i.story&&i.status==='done'&&i.day<=day&&i.day>day-28).reverse();
  for(const i of recent){
    const p=i.story!,name=s.members.find(m=>m.id===i.members[0])?.name;
    if(p.published)return pass?'그 둘이 찍은 거, 다음에도 둘한테 먼저 맡겨 봐요.':'둘이 찍은 건 봤어요. 넷이 할 때는 왜 그렇게 안 돼요?';
    if(p.filmed)return '둘이 찍은 거, 본인들도 봤어요? 내 쪽엔 아직 안 왔던데.';
    if(i.id==='skip_practice'&&p.returned)return name+' 씨 출석표, 이젠 선생님하고 적은 게 맞아요?';
    if(i.id==='settle_q'&&p.prepared)return '정산 내역은 본인도 한 부 줬어요? 같이 본 것만으론 또 물어볼 텐데.';
    if(p.report&&i.chosen==='reveal')return '대관 쪽하고 통화한 사람, 회의 끝나고 잠깐 남아요.';
    if(i.id==='birthday'&&i.chosen==='party')return '생일 케이크 값, 회사 카드로 긁은 거 맞죠? 영수증 좀 줘 봐요.';
    if(i.id==='family_call'&&i.chosen==='drive')return name+' 씨 집에 데려다준 날 주행 거리, 운행일지에 써 주세요.';
    if(p.prepared&&p.pair)return '둘이 찍자던 거, 연습실은 언제 비워 두면 돼요?';
  }
}

// 위치·실명 등 단서가 있는 검수 문제와 사진 원고는 원래의 어절 번호를 유지한다.
export interface PersonalDraft { text:string; fixed:string; comment:string; revised:string }
const lunch:Record<string,PersonalDraft>={
 T01:{text:'돈가스 소스 따로 달라고 했는데 제 거에만 부어 주셨어요. 제가 말을 반대로 했나 봐요',fixed:'오늘은 돈가스에 소스 부어서 먹었어요. 다음엔 따로 먹어 보려고요',comment:'그래서 옆사람 거랑 바꿨어요 그냥 먹었어요',revised:'이거 부어먹는파한테 하루만 기회 주겠다는 뜻인가요'},
 T02:{text:'오늘 네 명이 다 다른 거 시켜서 한 입씩 먹어 봤는데 다음에도 제가 시킨 거 먹으려고요 ㅎㅎ',fixed:'오늘 점심은 한 입씩 나눠 먹었어요. 제 건 돈가스였어요',comment:'본인 메뉴 끝까지 안알려주고 감',revised:'돈가스 한 입 기준 몇 조각인지 진태건한테 묻고싶다'},
 T03:{text:'저 돈가스 자를 때마다 몇 개까지 잘랐냐고 물어보셔서요. 오늘은 열한 개요',fixed:'오늘 돈가스는 열한 조각이었어요. 제가 셌어요',comment:'저 그거 한번 물어본 사람인데 아직도 세는 거예요?',revised:'하나씩 세면서 자르는 거 생각하니까 다시 보고싶어짐'},
 T20:{text:'저 오늘 혼자서도 돈가스 두장 먹을 수 있었는데요 형이 한입만 달라고 해서 한장 반 먹었어요',fixed:'오늘은 돈가스 두 장 시켜서 형이랑 나눠 먹었어요!',comment:'잠깐 한입이 반장이면 그 형 누구세요',revised:'준희야 몇대몇으로 나눴어'},
};
export function personalDraft(s:GameState,member:string,item:number){
  if(!inEight(s)||item!==1)return;
  return lunch[member];
}

// 쉬는 날을 잡자고 한 경우에만, 실제 휴식이 끝난 뒤 멤버가 먼저 돌아온다.
const errand:Record<string,string>={
  T01:'사진 왔어요\n맨 밑에 서랍은 제 게 아니네요',
  T02:'견적 보시는 분하고 시간 맞췄어요 저 오늘 집에 잠깐 다녀올게요',
  T03:'테이프요? 저 지금 고르는 중인데 제 돌잔치도 여기 있어요',
  T20:'저 이름표 찾았어요!!\n교복 주머니에 들어 있었어요',
};
export function offDay(s:GameState,o:TaskOrder){
  if(!inEight(s)||!['rest_dorm','sched_rest','care_leave','rest_out'].includes(o.task))return;
  const i=s.incidents.find(x=>x.id==='family_call'&&x.story&&!x.story.returned&&x.chosen==='later'&&
    x.status==='done'&&x.day<s.day&&s.day-x.day<=7&&(!o.members.length||o.members.includes(x.members[0]!)));
  if(!i)return;
  i.story!.returned=true;
  say8(s,i.uid+'/rest',i.members[0]!,errand[i.members[0]!]!.replaceAll('\n','|'));
}

// 기준은 첫 출근일. 데뷔일·공식 기념일로 등록하지 않는다.
export function fiftieth(s:GameState){
  if(s.day!==49||!inEight(s)||s.inbox.some(m=>m.id.startsWith('day50/'))||
    s.incidents.some(i=>i.status==='open')||s.chat?.delivery?.active||
    s.chat?.call?.status==='ring'||s.chat?.call?.status==='live')return;
  say8(s,'day50/1','T20','매니저님 오늘 오신 지 오십 일 된 거 아세요??',true);
  say8(s,'day50/2','T01','너 그걸 세고 있었어?',true);
  say8(s,'day50/3','T20','아니 제가 첫날 달력에 써 놨어요|매니저님 오심 이렇게',true);
  say8(s,'day50/4','T02','준희야 그날 밑에 내가 적어 놓은 것도 아직 있어?',true);
}
