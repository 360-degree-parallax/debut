import type {BuzzTag,GameState} from './model';
import {firstMonth,logKey} from './free-contacts';
import {secondMonth} from './contact-flow';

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
   text:'남도하 혹시 수영하던 걔야? 기사에 이름만 네 개 있고 사진이 없어',
   lines:['모과　재하?','유자　어 걔','모과　나 지금 걔 맞냐고 너한테 기사 보내러 왔는데']},
  {key:'names',day:0,source:'lineup',topic:'name',author:'fan_all',
   text:'{그룹} 검색하시는 분들 일신기획 붙여서 검색해 보세요',
   lines:['유자　너 뭐 찾았어????','모과　아니 내가 아까 닫은 기사']},
  {key:'link',day:0,source:'lineup',topic:'press',tag:'정보',
   text:'일신기획 신인 {그룹} 멤버 이름 떴어',body:'표승재 진태건 남도하 안준희\n넷이래. 혹시 진태건 그 진태건 맞아?',
   lines:['나도 그거 물어보러 들어옴','방송 나왔던 애?','응 그때 문자 보낸 거 아직도 있어']},
  {key:'old',day:0,source:'lineup',topic:'spelling',tag:'정보',
   text:'표승재 이름 한자 아는 사람',body:'나 예전에 좋아하던 애랑 이름이 똑같아서. 걔는 이길 승이었거든',
   lines:['설마 그걸 기억해?','내가 걔 이름으로 도장 팠어']},
  {key:'credits',day:2,source:'lineup',topic:'credits',author:'fan_edit',
   text:'진태건 나온 방송 회차 물어보신 분 저한테 다시 한번만 말 걸어주세요 제가 답장한다는 걸 대화방을 나가서',
   lines:['잉　난데','새벽한시　너였어?','잉　니가 자료는 새 계정으로 문의하라며']},
  {key:'lane',day:5,source:'rain',topic:'lane',tag:'정보',
   text:'여덟 번째 레인 출연분 정리한 거 다시 받아',body:'예전에 저장한 거 말고 오늘 고친 걸로. 앞에 두 회 빠졌어',
   lines:['두 시간 전에 받을걸','왜','나 방금 2화 끝남']},
  {key:'lost',day:7,source:'lineup',topic:'lookup',author:'bible:11',
   text:'진태건 소식 뜨면 깨워 달라던 분 계셨는데 닉네임이 뭐였지\n프사에 귤이 세 개였어요',
   lines:['잉　귤 하나 까져 있었어?','진미채　어','잉　그거 나야','진미채　일어나']},
  {key:'mute',day:8,source:'rain',topic:'voice',author:'fan_skill',
   text:'3화 47분에 재하 목소리 들으신 분 이어폰 어느 쪽으로 들으셨어요',
   lines:['레인　왼쪽이요!','김숨　감사합니다 왼쪽 잃어버려서 일단 자막 켰어요']},
  {key:'text',day:11,source:'vote',topic:'ballot',tag:'밈',
   text:'그때 진태건 뽑던 사람들아 문자함 말고 주소록도 봐',body:'나 엄마 폰에 진태건이라고 저장해 놨더라. 번호가 네 자리야',
   lines:['엄마 폰으로도 했어?','우린 할머니가 하루에 한 번씩 전화하셨어 오늘도 보내냐고']},
  {key:'rank',day:13,source:'lineup',topic:'credit',author:'fan_critic',
   text:'표승재가 맏형이라는 글 출처 좀 알 수 있을까요',
   lines:['모과　기사에 제일 앞에 있길래 제가 그런가 했어요','모과　혹시 제 글이면 저 지금 물음표 붙이고 왔어요','.　저도 그거 보고 밑에 두 명 동갑이라고 써서요 지울게요']},
  {key:'seat',day:16,source:'school',topic:'festival',author:'fan_skill',
   text:'안준희 축제 영상 후렴 들어가기 전에 누가 자꾸 하나 둘 해주는 거 너무 좋다',
   lines:['안준희동창　그거 저희반 쌤이에요','김숨　음악쌤이세요?','안준희동창　체육이요 그날 줄다리기도 저분이 다 하심']},
  {key:'angle',day:17,source:'school',topic:'camera',tag:'정보',
   text:'천안 축제 안준희 다른 쪽에서 찍은 거 있는 사람?',body:'딱 고음 할 때 앞사람 일어나서 화면이 전부 갈색이야',
   lines:['나 갈색 패딩 입은 사람 뒤에서 찍은 거 있는데','그게 내가 올린 거야']},
  {key:'leave',day:20,source:'birthday',topic:'birthday',author:'bible:17',
   text:'나 태건이 생일에 뭐했는지 보려고 그날 사진 다 열어봤는데 케이크 사진이 한장도 없네',
   lines:['새벽한시　니가 초 끄는 동영상은 있음','잉　그거 나한테만 줘']},
  {key:'family',day:22,source:'rain',topic:'rerun',author:'fan_light',
   text:'엄마가 자꾸 재하 나오는 데서 나 부르는데 내가 보고 싶은 데는 이미 지나갔고 엄마가 보고 싶은 데마다 나 부르는 거 같음',
   lines:['레인　어머님 어디 좋아하셔','유자　재하 아빠 나오는 데']},
  {key:'save',day:25,source:'call',topic:'archive',tag:'정보',
   text:'모닝콜님 영상 남겨 두신대',body:'어제부터 하나씩 받고 있었는데 이제 컴퓨터 꺼도 되겠다',
   lines:['몇 개 받았어?','두 개','그럼 어제부터 뭐했어','봤어']},
  {key:'fourth',day:27,source:'lineup',topic:'spelling',author:'fan_all',
   text:'표승재 진태건 남도하 안준희\n이제 안 보고도 쓴다',
   lines:['유자　나 아까 너 수정하기 전에 봤는데','모과　너도 어제까지 승제라고 썼잖아']},
  {key:'tab',day:29,source:'lineup',topic:'press',author:'bible:11',
   text:'일신기획 기사 탭 드디어 닫았다',
   lines:['잉　새 거 떴어?','진미채　아니 폰 바꿨어 주소 좀 줘']},
  {key:'wait',day:33,source:'held',topic:'news',author:'fan_light',
   text:'남도하 새 소식 있으면 여기다 달아주세요 알림 켜 놓고 일하러 감',
   lines:['모과　ㅇㅋ','유자　아 진짜 놀랐잖아']},
  {key:'album',day:36,source:'held',topic:'archive',tag:'정보',
   text:'진태건 예전 영상 날짜별로 받았던 사람 있어?',body:'파일명이 최종 최종2 진짜최종 이래서 뭐부터 봐야 할지 모르겠음',
   lines:['진짜최종이 제일 옛날 거야','너도 받았어?','내가 보냈어']},
  {key:'pause',day:41,source:'held',topic:'news',author:'bible:summer',
   text:'남도하 알림에 남자 자유형 결과까지 와요 이거 어떻게 끄나요',
   lines:['유자　수영 빼고 검색하면 돼요','여름이었다　근데 저 수영도 봐요']},
  {key:'order',day:33,source:'profile',topic:'portrait',author:'fan_all',
   text:'두 번째 사진 누구냐고 물어봤던 사람인데요 제가 사진을 폰에 저장한 순서대로 보고 있었어요',
   lines:['유자　그래서 누구였어','모과　나한테 진태건이라고 알려주신 분들 다들 고마워요','모과　표승재래']},
  {key:'crop',day:36,source:'profile',topic:'wallpaper',tag:'정보',
   text:'프로필 네 장 이어 붙인 거 폰 배경으로 써도 돼?',body:'올린 분한테 물어보려고 가입했는데 글을 세 개 써야 쪽지가 된대',
   lines:['쓰셔도 돼요 저예요','아 감사합니다','혹시 두 번째 글에 물어보신 것도 저예요 그것도 돼요']},
  {key:'left',day:33,source:'film',topic:'step',author:'fan_skill',
   text:'연습 영상 맨 왼쪽 분 성함 좀 알려주세요\n아 제가 지금 거울 모드로 보고 있어요 잠시만요',
   lines:['유자　기다리는중','김숨　그냥 왼쪽이요 제가 두 번 뒤집었네요']},
  {key:'sound',day:36,source:'film',topic:'count',tag:'분석',
   text:'단체 연습 영상 소리 켜고 봐 봐',body:'시작 전에 작게 둘 셋 하는 거 들려? 나 그 소리에 맞춰서 따라 하면 첫발은 돼',
   lines:['그다음은?','얘들만 돼']},
  {key:'mother',day:43,source:'intro',topic:'names',author:'fan_light',
   text:'엄마한테 재하 어디 있냐고 했더니 바로 찾음\n나는 한참 걸렸는데',
   lines:['레인　어머님도 이제 네 명 다 아셔?','유자　아니 재하랑 재하친구 세 명']},
  {key:'other',day:49,source:'nova',topic:'nova',author:'fan_edit',
   text:'NHF 첫 무대 신동혁 나오는 부분 잘라 달래서 잘랐는데 내가 좋아하는 구간을 다 자르게 생김',
   lines:['잉　니가 좋아하는 데는 어딘데','새벽한시　들어오기 직전','잉　그럼 거기부터 줘']},
  {key:'notify',day:53,source:'lineup',topic:'news',tag:'정보',
   text:'{그룹} 데뷔 날짜 혹시 어디 떴어?',body:'검색하면 자꾸 내가 지난달에 물어본 글이 맨 위에 나와',
   lines:['아직 못 봤어','고마워 그럼 저 글 지워야겠다','잠깐만 나 거기 알림 걸어놨는데']}
];

export function eligible(s:GameState,t:Thread,at:number){
  const log=s.feed?.storyLog??{};
  const last=log['early-topic:'+t.topic];
  if(s.day<t.day||s.day>t.day+2||log['early:'+t.key]||(last!=null&&s.day-Number(last)<7))return false;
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
