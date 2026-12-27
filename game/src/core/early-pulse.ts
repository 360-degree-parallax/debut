import type {BuzzTag,GameState} from './model';
import {firstMonth,logKey} from './free-contacts';
import {secondMonth} from './contact-flow';
import {open,when} from './story-mark';

// 주간 편성 첫 팀 전용. 새 글이 없으면 채우지 않는다. 발행 시각과 기사를 본 시각은 무관하다.
export const earlyPulse=(s:GameState)=>firstMonth(s)||secondMonth(s);
export function publicIntro(s:GameState,until:number){
  return s.feed?.posts.find(p=>p.kind==='official'&&p.material==='intro08'&&!p.rx?.pending&&p.at<=until);
}

type Source='lineup'|'rain'|'vote'|'school'|'birthday'|'call'|'profile'|'film'|'held'|'intro'|'nova';
type Thread={key:string;day:number;source:Source;topic:string;text:string;lines:string[]} &
  ({author:string;tag?:never}|{author?:never;tag:BuzzTag;body:string});

// day는 가장 이른 날. 등장인물은 공개된 글만 인용한다. 보관 여부는 배정 조건으로만 쓴다.
export const earlyThreads:Thread[]=[
  {key:'cast',day:0,source:'lineup',topic:'actor',author:'fan_light',
   text:'아까 기사 보고 오 남도하ㅋㅋ 내가 아는 남도하는 수영하던 애밖에 없는데 하고 넘겼거든요\n근데 혹시 그 남도하예요? 기사에 이름만 있고 나이가 없네',
   lines:['모과　재하?','유자　어 걔 본명이 남도하잖아','유자　지금 혹시 내가 이름 거꾸로 알고 있었나 해서 엔딩까지 넘겨보고 왔잖아']},
  {key:'names',day:0,source:'lineup',topic:'name',author:'fan_all',
   text:'일신기획 {그룹} 표승재 진태건 남도하 안준희\n\n아 이거 네 명 이름 다 넣어야 아까 그 기사가 바로 뜨네요. 혹시 저처럼 창 닫으신 분',
   lines:['유자　아까 그거 나한테도 좀 보내주라 주소를','모과　보냈어 근데 맨 밑에 관련기사 누르지마 나 지금 거기서 못 나오고 있음']},
  {key:'link',day:0,source:'lineup',topic:'press',tag:'정보',
   text:'일신기획 {그룹}에 진태건',body:'얘 소식 뜨면 알려달랬던 애한테 벌써 전화했는데\n다시 보니까 기사 어디에도 그 방송 나왔던 진태건이라고는 안 써있네',
   lines:['어깨 잡고 옆 사람 돌려주던 애 말하는 거면 나도 그 생각함','나 이거 보고 예전 계정 들어갔다가 모집 끝난 투표 독려글 또 끌올함 삭제 어케 하냐']},
  {key:'old',day:0,source:'lineup',topic:'spelling',tag:'정보',
   text:'혹시 표승재 예전에 춤추던 영상 갖고 있는 사람',body:'몇 년 전에 오디션 준비할 때 맨날 보던 계정이 있었거든. 이름이 되게 낯이 익어서 찾아보는데 내가 그때 뭐라고 저장했는지를 모르겠어',
   lines:['제목에 표승재가 있었어?','아니 올린 사람 이름이었나 봐. 검색하면 영상 제목만 뜨네','나도 그 이름 본 거 같은데 혹시 바닥이 파란 데야?']},
  {key:'credits',day:2,source:'lineup',topic:'credits',author:'fan_edit',
   text:'진태건 방송 몇 회냐고 물어보신 분 죄송한데 혹시 어느 장면이었을까요 제가 답장 쓰다 대화방을 나가 버려서요ㅠㅠ',
   lines:['잉　언니 나야','새벽한시　너 아까 왜 존댓말했어','잉　언니 공지에 양식 있길래...','잉　근데 나 찾음 보내줄까?','새벽한시　어 나 지금 1회부터 보고있음']},
  {key:'lane',day:5,source:'rain',topic:'lane',tag:'정보',
   text:'여덟 번째 레인 출연분 정리글 수정됐대',body:'앞에 두 편은 안 봐도 된대\n혹시 내가 아까 알려준 대로 1화부터 보고 있는 사람 있으면 미안해',
   lines:['나 지금 수영장에 애들 일렬로 앉아있는 데까지 봤는데','그거 몇화야?','2화 끝나가 나 그냥 마저 보려고']},
  {key:'lost',day:7,source:'lineup',topic:'lookup',author:'bible:11',
   text:'진태건 뭐 뜨면 자기 좀 깨워 달라던 분 혹시 지금도 계세요? 닉네임은 생각이 안 나는데 프사에 귤이 세 개 있었거든요',
   lines:['잉　그중에 하나 까져 있었어요?','진미채　네 접시가 꽃무늬','잉　저예요 저 그거 저희집이에요ㅠㅠㅠㅠ','진미채　일어나세요ㅠㅠㅠㅠ']},
  {key:'mute',day:8,source:'rain',topic:'voice',author:'fan_skill',
   text:'출근길에 3화 47분만 한 열 번은 들은 거 같은데 전 자꾸 문 닫히는 소리만 나요\n혹시 재하가 문 닫아요?',
   lines:['레인　아뇨ㅋㅋㅋㅋ 문 닫히기 전에 안에서 누구 부르는 거요','김숨　저 거기서부터 틀어서 앞을 통째로 못 들었네요','김숨　근데 저거 재하가 뭐라고 하는지 들리세요? 전 자꾸 이모라고 들려서','레인　잠시만요 저도 이모로 들리기 시작함']},
  {key:'text',day:11,source:'vote',topic:'ballot',tag:'밈',
   text:'그때 진태건 뽑았던 사람들 엄마 폰에도 번호 남아있나 봐봐',body:'아까 문자함 얘기 보고 엄마한테 나 그때 엄마 걸로도 투표했냐고 물어봤더니\n니가 나한테 매일 시켜놓고 그걸 왜 나한테 묻냐고 하심',
   lines:['우리 엄마는 아직도 걔 잘됐냐고 물어보셔','나도 그래서 이번에 기사 보내드리려고 했는데 사진이 없어서 좀 더 있다 보내려고']},
  {key:'rank',day:13,source:'lineup',topic:'credit',author:'fan_critic',
   text:'표승재 맏형이라는 거 혹시 어디에 나왔나요? 처음에 뜬 기사에는 나이 없었던 것 같아서요',
   lines:['모과　혹시 제가 어제 써놓은 거 보신 거면 그냥 이름이 맨 앞에 있어서 그런가 하고 쓴 거예요ㅠㅠ','.　아 저 그거 캡처로 봤어요 뒷부분이 잘렸나봐요','모과　제가 맏형인가 이렇게 쓴 거 맞죠?','모과　잠깐만요 제가 보고 올게요']},
  {key:'seat',day:16,source:'school',topic:'festival',author:'fan_skill',
   text:'안준희 축제 영상 이어폰 끼고 들으니까 누가 후렴 들어가기 전에 조그맣게 하나 둘 해줌\n두번째는 준희가 먼저 들어가서 하… 하고 마는데 아 이거 누구세요 너무 귀여워요',
   lines:['안준희동창　잠깐만요','안준희동창　저 이거 찍은 애한테 물어봤는데 자기는 아니래요','김숨　아 저 진짜 찾아 주실 줄 모르고ㅋㅋㅋㅋㅋ 감사합니다','안준희동창　아니 지금 단톡에 올렸는데 벌써 세 명이 자기래요']},
  {key:'angle',day:17,source:'school',topic:'camera',tag:'정보',
   text:'천안 축제 안준희 왼쪽에서 찍은 거 혹시 또 있어?',body:'끝나고 인사하면서 무대 아래로 뭐라고 하는데 거기서 화면이 가려져서 입이 안 보여ㅠㅠ 앞에는 없어도 돼',
   lines:['그 갈색 패딩 나오는 거?','어 그분 앉으시면 끝나','내 건 세로고 화면 엄청 흔들려도 괜찮아? 노래 끝나고 한참 있다 껐어','어어 인사하고 나서도 좀 나와?']},
  {key:'leave',day:20,source:'birthday',topic:'birthday',author:'bible:17',
   text:'언니 우리 그날 마지막에 간 데도 생일카페 맞다니까\n사진 찾았어 테이블에 태건이 얼굴 있잖아',
   lines:['새벽한시　테이블에 있는 거 잘 봐봐','잉　아','잉　제 폰이네요','진미채　저 죄송한데 폰에 그 사진 앞머리 내린 날 맞죠 혹시 원본 아직 갖고 계세요?']},
  {key:'family',day:22,source:'rain',topic:'rerun',author:'fan_light',
   text:'엄마랑 여덟번째레인 같이 보는데 재하만 나오면 나 부름\n나 화장실 갔다올테니까 잠깐 세워놓으랬더니 자기가 먼저 쭉 보고 내가 오면 재하 나오는 데만 다시 틀어줘',
   lines:['유자　엄마 나도 재하 왜 울었는지는 알아야될거아냐']},
  {key:'save',day:25,source:'call',topic:'archive',tag:'정보',
   text:'모닝콜님 계정 남겨두신대',body:'혹시 아까 영상 받아야 된다고 했던 사람 아직 있어? 공지 밑에 답글 더 달렸어. 일단 그냥 두신대',
   lines:['나 그 글 읽고 취직 축하한다고 썼다가 내 프로필에 모닝콜님 돌아와요 돼있는 거 생각나서 일단 그거부터 바꾸고 옴','헐 취직하셨대? 나 그분이랑 같은 시험 쳤는데']},
  {key:'fourth',day:27,source:'lineup',topic:'spelling',author:'fan_all',
   text:'표승재 진태건 남도하 안준희\n\n이거 이제 기사 안 보고도 쓰는데 꼭 기사에 있던 순서로만 써짐',
   lines:['유자　나 방금 거꾸로 해봤는데 준희 다음에서 막혀','모과　너가 도하에서 막히면 어떡해']},
  {key:'tab',day:29,source:'lineup',topic:'press',author:'bible:11',
   text:'엄마가 보내준 기사 눌렀는데 밑에 제가 한 달 전에 쓴 댓글이 있어서 좀 식겁했어요',
   lines:['진미채　아니 엄마가 그거 보신 줄 알고','진미채　그때 같이 다니던 애한테도 알려줬냐고 그거 물어보려고 보내신 거래요']},
  {key:'wait',day:33,source:'held',topic:'news',author:'fan_light',
   text:'남도하 새로 뜨는 거 있으면 여기다 좀 달아주실 분\n저 오늘 마감이라 폰 뒤집어놓고 일할거예요 진짜로',
   lines:['모과　ㅇㅋ','유자　아','유자　알림 소리 나자마자 봤네']},
  {key:'album',day:36,source:'held',topic:'archive',tag:'정보',
   text:'진태건 영상 예전에 메일로 받았던 사람',body:'그때 한꺼번에 받은 거 폴더 열어봤더니 파일명이 다 날짜인데 딱 하나가 집에가서볼것 이거거든\n근데 얘만 재생이 안 돼',
   lines:['나 있긴 한데 그때 보낸 분이 다시 올리지 말라고 했던 거 같아','아 그럼 올리지 말고 혹시 끝에 손 흔들 때 누구 이름 부르는지만 들어봐 줄 수 있어?']},
  {key:'pause',day:41,source:'held',topic:'news',author:'bible:summer',
   text:'남도하 소식 좀 보겠다고 수영까지 알림 걸었다가 남자 자유형 예선부터 다 챙겨보는 중\n아까 2조에 맨 끝에 있던 선수 결승 올라갔으면 좋겠다',
   lines:[]},
  {key:'order',day:33,source:'profile',topic:'portrait',author:'fan_all',
   text:'표승재 좋아하시는 분들 혹시 첫 사진 저장하실 때 옆에 비어 있는 데 자르셨어요?\n다른 애들 거랑 크기 맞춘다고 잘라놓고 계속 원래 거 다시 보러 가는 중',
   lines:['농담　저는 거기다 시계 오게 해놨어요 잠금화면에','모과　아','모과　님 저 지금 폰 껐다켰다 하고 있어요']},
  {key:'crop',day:36,source:'profile',topic:'wallpaper',tag:'정보',
   text:'프로필 네 장 붙여서 배경 만들어준 사람 아직 여기 있어?',body:'어제 그 글에 댓글 달려니까 로그인이 풀렸길래 일단 여기다 써봐. 혹시 원본 파일 아직 있어?',
   lines:['나 있어! 네 장 중에 어느 거?','표승재 거 하나만 조금 내려줄 수 있을까 시간이 자꾸 눈에 걸쳐','기종 뭐 써? 나도 내 거에만 맞춰서 다른 폰에선 어떻게 보이는지를 몰라']},
  {key:'left',day:33,source:'film',topic:'step',author:'fan_skill',
   text:'저 춤 잘 몰라서 그런데 단체 영상 맨 왼쪽에 있던 분이 중간에 뒤로 빠지면서 뭐라고 하시잖아요\n저만 거기서부터 박수가 들려요?',
   lines:['히히　저는 신발 끄는 소리밖에 안 들려요 몇 초쯤이에요?','김숨　잠시만요 제가 지금 회사라 화장실 좀 갔다올게요']},
  {key:'sound',day:36,source:'film',topic:'count',tag:'분석',
   text:'처음에 둘 셋 하는 거 누구 목소리 같아?',body:'어제 동생이랑 이걸로 한참 싸웠거든. 지금은 둘 다 자기가 어제 누구라고 했는지 헷갈려서 카톡 뒤지는 중',
   lines:['나 처음엔 태건이라고 생각했는데 이어폰 꽂으니까 또 모르겠어','혹시 너네 처음에 둘 셋 해? 난 셋부터 나오는데','앱에서 바로 틀면 앞에 조금 잘려 저장해서 봐봐']},
  {key:'mother',day:43,source:'intro',topic:'names',author:'fan_light',
   text:'엄마가 나 보여주려고 재하 나온 거 찾아놨대서 봤더니 우리 애들 넷이 있는 거였어\n나도 엄마한테 보여주려고 켜놓고 기다리고 있었는데',
   lines:['레인　어머님 이제 도하라고도 불러주세요ㅋㅋㅋ','유자　내가 아까 남도하라고 알려드렸더니 그건 안대','유자　나 여태 엄마 들으라고 재하라고 하고 있었거든']},
  {key:'other',day:49,source:'nova',topic:'nova',author:'fan_edit',
   text:'NHF 신동혁 나오는 부분만 잘라 달라길래 자르고 있는데 얘 들어오기 전에 오른쪽에서 비켜주는 애 누구야?\n나 지금 거기서 자꾸 앞으로 돌아가',
   lines:['잉　언니 어디까지 했는데','새벽한시　너한테 보낼 건 다했어 메일 봐','새벽한시　아 근데 얘 다른 무대에서도 이렇게 해?']},
  {key:'notify',day:53,source:'lineup',topic:'news',tag:'정보',
   text:'{그룹} 데뷔 날짜 혹시 어디 떴어?',body:'검색하면 자꾸 내가 지난달에 물어본 글이 맨 위에 나와서 민망해 죽겠음\n혹시 그 사이에 뭐 올라온 데 있어?',
   lines:['나 저번에도 니 글 들어왔었어','아 그때 알게 되면 알려달라고 했던 사람?','응 근데 저번 글 지우지 말아주라 나 거기 알림 걸어놨어']}
];

export function eligible(s:GameState,t:Thread,at:number){
  const log=s.feed?.storyLog??{};
  const last=log['early-topic:'+t.topic];
  const ev='EARLY/'+t.key;
  if(!when(s,ev,s.day>=t.day&&s.day<=t.day+2)||!open(s,ev)||log['early:'+t.key]||(last!=null&&s.day-Number(last)<7))return false;
  const intro=publicIntro(s,at);
  switch(t.source){
    case 'lineup':return s.inbox.some(m=>m.id==='opening:lineup'&&m.day*1440+m.minute<=at)||!!log['early:cast'];
    case 'held':return s.firstWeek08?.decision==='keep'&&!intro;
    case 'profile':return intro?.photo==='프로필 4장';
    case 'film':return intro?.photo==='단체 연습 영상';
    case 'intro':return !!intro;
    case 'nova':return s.inbox.some(m=>(m.id.startsWith('feed:news:rival_debut:')||m.id.endsWith(':act:nova'))&&m.day*1440+m.minute<=at);
    default:return !!log[logKey(t.source)];
  }
}
