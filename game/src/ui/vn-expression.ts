import { hasArt } from '../art';
import { guessMood } from './illust';
import { vnBust, type VnBust } from './vn-art';
import { dress } from './wear';

// V2.1 시트의 행 우선 순서. 공용 프로필과 전화는 기존 그림 유지.
const cast: Record<string,string> = { T01:'sj', T02:'tg', T03:'dh', T20:'jh', ceo:'ceo' };
const shared: Record<string,string> = {
  neutral:'A0', smile:'A1', ok:'A1', grin:'A2', laugh:'A2', playful:'A1',
  shy:'A3', embarrassed:'A3', uncertain:'A3', surprise:'B0', surprised:'B0',
  focus:'B1', focused:'B1', serious:'B1', stern:'B1', objecting:'B2', angry:'B2',
  down:'B3', upset:'B3', tired:'B3', pensive:'B3', cry:'C0', moved:'C0',
  concern:'B3', relief:'A1', smug:'A1',
};
const special: Record<string,Record<string,string>> = {
  T01:{ upset:'C1', focus:'C2', focused:'C2' }, // C3 제외
  T02:{ tired:'C1', concern:'C2', relief:'C3' },
  T03:{ polite:'C1', flat:'C2', excited:'C3' },
  T20:{ playful:'C1', smug:'C2', forced:'C3' },
  ceo:{ cynical:'C1', stern:'C2', proud:'C3' },
};
const cues: Record<string,[RegExp,string][]> = {
  T01:[[/됐거든|됐어요|아니거든|몰라요[.…]|삐진/,'upset'],[/이길|질 수 없|다시 할게|한 번만 더/,'focus']],
  T02:[[/피곤|졸려|잠을 못|눈이 감/,'tired'],[/괜찮아\?|어디 아|무리하지/,'concern'],[/다행|살았다/,'relief']],
  T03:[[/잘 부탁|안녕하세요|감사드립니다/,'polite'],[/상관없|아무래도 좋|별생각/,'flat'],[/설레|기대돼|두근|보고 싶었/,'excited']],
  T20:[[/괜찮아.*(ㅋ|하하)|웃어야|웃어넘|농담인데…/,'forced'],[/역시 나|내가 뭐랬|봤죠|잘하죠/,'smug'],[/장난이|농담이|놀리는/,'playful']],
  ceo:[[/참 잘도|기가 차|대단들|웃기는/,'cynical'],[/정신 차|그만|똑바로|책임져/,'stern'],[/잘했|수고했|기특|자랑스럽/,'proud']],
};
// 원고의 맥락이 일반적인 어휘와 다른 줄. 화자와 대사 전체가 일치할 때만 적용한다.
const readings: Record<string, Record<string,string>> = {
  T01: {
    "좋은데요?": 'smile',
    "매니저님, 저 다 나와요?": 'shy',
    "잘 나왔어요?": 'shy',
    "틀릴 것 같아서요.": 'down',
    "친구들이 제가 아무 번호나 매니저님이라고 저장해 둔 거래요": 'down',
    "아, 됐어. 너 거기 좀 서 봐.": 'upset',
    "그걸 내가 왜 잘라": 'upset',
    "그건 소개에서 빼.": 'stern',
    "제가 먼저 해 봐도 돼요?": 'focus',
    "여기서 끊지 마시고요. 아 지금요. 방금 지나간 데요.": 'focus',
    "이따 몇 시에 주무세요?": 'concern',
  },
  T02: {
    "아 집에 좀… 저희 어머니가 자꾸 여기 이상하다고 하셔서요.": 'shy',
    "아, 죄송합니다. 깜빡했어요.": 'shy',
    "진태건입니다. 잘 부탁드립니다.": 'smile',
    "전적으로 동의합니다.": 'smile',
    "거기 서면 대형이…….": 'concern',
    "…이거 운동한 애들 먼저 줄까 봐요.": 'concern',
    "그만하고 자리 잡아.": 'stern',
    "한 번 더 하면 되긴 하는데.": 'tired',
    "감사합니다": 'relief',
  },
  T03: {
    "아, 진짜요?": 'surprise',
    "진짜 재하예요?": 'surprise',
    "……얼마나요?": 'shy',
    "저번에는 엄마가 저보다 먼저 아셔서요": 'shy',
    "아니에요. 기범이 좋죠.": 'polite',
    "아니구나.": 'flat',
    "여기 저 한 번에 들어간 거예요.": 'smile',
    "저희 엄마한테 얘기했거든요.": 'smile',
    "엄마도 기범이 좋아하시거든요.": 'smile',
    "제 이름으로 찾아도 나오네요. 재하 빼고 쳤는데.": 'excited',
    "제 이름 옆에 괄호 좀 빌려도 돼요?": 'playful',
    "오늘은 괜찮아요. 어제 사진 보고 물어보시는 거죠?": 'concern',
  },
  T20: {
    "이번엔 진짜 이름 생겼잖아요.": 'moved',
    "여기 진짜 잘 보이네.": 'smile',
    "와씨, 진작 이렇게 할걸.": 'laugh',
    "오늘부터는 돈 받고 보여 드려야겠는데요?": 'playful',
    "그럼 정기권 끊으실래요?": 'playful',
    "어제랑 똑같대요!": 'forced',
    "그럼 저 그날 좀 틀릴 수도 있어요.": 'forced',
    "내가 알아서 할게.": 'serious',
    "네. 혼자 할 건데요.": 'serious',
    "제 손이요!!": 'smug',
    "잘 못 잤어요. 근데 저 빼고 하실 거예요?": 'concern',
    "그냥 제가 먼저 선생님한테 가 버리면 매니저님이 저 때문에 시간 빼 놓으셨을까 봐요.": 'concern',
    "저도 아는데 제가 좀 빨라요.": 'shy',
    "저번엔 밖에서 기다렸거든요": 'down',
  },
  ceo: {
    "야, 너 왜 자꾸 우리 회사 앞을 그냥 지나가냐?": 'stern',
    "너 이제 연습이나 해.": 'stern',
    "아이고. 잠깐만.": 'shy',
    "왜. 나한테 배우면 어디 가서 굶어 죽을 일은 없어.": 'smug',
    "능력이 의심스러워?": 'cynical',
    "이거 잘못 뽑은 거 아니지?": 'cynical',
    "그래. 뭐, 너도 먹고살아야 되는데 궁금할 만하지.": 'smile',
    "지난달에 걔가 나한테 처음으로 뭐 사 달란 소리를 하길래 뭔가 했더니.": 'proud',
    "어제부터 지들끼리 뭘 준비하던데.": 'proud',
    "너는 왜 해?": 'surprise',
    "아이고.": 'down',
    "나도 예전에 그랬어. 그거부터 보자.": 'serious',
  },
};

export function lineMood(who:string, text:string, authored?:string) {
  if (authored) return authored;
  const reading = readings[who]?.[text.trim()];
  if (reading) return reading;
  if (/울컥|눈물이|울 것 같|울지 않|목이 메/.test(text)) return 'moved';
  if (/화가 나|열받|짜증|장난해|웃기지 마|가만 안/.test(text)) return 'angry';
  const match = cues[who]?.find(([pattern]) => pattern.test(text));
  if (match) return match[1];
  if (/ㅋㅋ|하하|헤헤|ㅎㅎ|아하하/.test(text)) return 'laugh';
  if (/당황|부끄|민망|쑥스|아, 아니|그게 아니라/.test(text)) return 'shy';
  return guessMood(text);
}
export function lineBust(who:string, mood = 'neutral', scene?: string): VnBust | null {
  const key = special[who]?.[mood] ?? shared[mood] ?? 'A0';
  const path = (slot:string) => 'roster/pixel/vn-v21/' + cast[who] + '-' + slot + '.webp';
  if (cast[who]) {
    for (const src of [path(key), path('A0')]) if (hasArt(src)) return { src: dress(src, scene), pixel:true };
  }
  return vnBust(who, mood, hasArt, undefined, scene);
}

/** 대화 무대의 기본컷만 반신으로 표시한다. 별도 의상과 표정은 그대로 둔다. */
export function stageBust(who: string, src: string, has = hasArt): string {
  const base = `roster/pixel/vn-1221/${who}.png`;
  const neutral = cast[who] && `roster/pixel/vn-v21/${cast[who]}-A0.webp`;
  if (src !== base && src !== neutral) return src;
  const half = `roster/pixel/vn-half/${who}.webp`;
  return has(half) ? half : src;
}
