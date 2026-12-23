import { hasArt } from '../art';
import { guessMood } from './illust';
import { vnBust, type VnBust } from './vn-art';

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
export function lineMood(who:string, text:string, authored?:string) {
  if (authored) return authored;
  if (/울컥|눈물이|울 것 같|울지 않|목이 메/.test(text)) return 'moved';
  if (/화가 나|열받|짜증|장난해|웃기지 마|가만 안/.test(text)) return 'angry';
  const match = cues[who]?.find(([pattern]) => pattern.test(text));
  if (match) return match[1];
  if (/ㅋㅋ|하하|헤헤|ㅎㅎ|아하하/.test(text)) return 'laugh';
  if (/당황|부끄|민망|쑥스|아, 아니|그게 아니라/.test(text)) return 'shy';
  return guessMood(text);
}
export function lineBust(who:string, mood = 'neutral'): VnBust | null {
  const key = special[who]?.[mood] ?? shared[mood] ?? 'A0';
  const path = (slot:string) => 'roster/pixel/vn-v21/' + cast[who] + '-' + slot + '.webp';
  if (cast[who]) {
    for (const src of [path(key), path('A0')]) if (hasArt(src)) return { src, pixel:true };
  }
  return vnBust(who, mood);
}
