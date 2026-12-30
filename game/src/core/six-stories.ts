import type { GameState, MonthReport } from './model';
import type { Rules } from './config';
import { applyEvent } from './events';

export interface SixStories {
  faces?: number;
  lastFace?: number;
  first?: { paid: number; peer: string };
  guideCycle?: number;
  policy?: 'all' | 'recording';
  song?: { sold: boolean; cycle: number; result?: string };
}

const data = (s: GameState) => s.six ??= {} as SixStories;
export function faceVisit(s: GameState) {
  const d = data(s);
  if (d.lastFace === s.day) return;
  d.lastFace = s.day;
  d.faces = (d.faces ?? 0) + 1;
}

export function firstDeposit(s: GameState, rep: MonthReport) {
  const rows = rep.sheets;
  const first = (id: string) => s.processed.includes('m' + rep.month + ':settle:' + id + ':black');
  const paid = rows?.find(r => r.member === 'T20')?.paid;
  if (s.six?.first || !rep.closed || !rows || rows.some(r => !r.done) || !paid || paid <= 0 || !first('T20')) return;
  const peer = s.members.find(m => m.id !== 'T20' && rows.some(r => r.member === m.id));
  data(s).first = { paid, peer: !peer ? '' : first(peer.id)
    ? peer.name + '도 오늘 처음 입금을 받아서 둘이 한참 정산서를 맞춰 봤다.'
    : s.settle?.[peer.id]?.black ? '먼저 정산을 받은 ' + peer.name + '한테도 같은 걸 물어봤단다.'
    : peer.name + ' 몫은 아직 입금 전이라 안준희가 정산서를 접어 가방에 넣었다.' };
}

export const payBand = (paid: number) => [100000,500000,1000000,3000000,10000000].filter(n => paid >= n).length;

// 일정표에 날짜를 찍지 않는다. 읽기 전까지 후보를 유지하고 이미 읽은 부모의 선택만 추적한다.
export function candidates(s: GameState): string[] {
  const debut = s.company.debutDay;
  if (debut == null || s.day < debut) return [];
  const d = s.six, a = s.activity, seen = s.story?.seen ?? {};
  const out: string[] = [];
  const offer = (k: string, ok = true) => {
    if (ok && seen['e.six' + k] === undefined) out.push('e.six' + k);
  };
  const follow = (k: string, delays: number[]) => delays.forEach((delay,i) => {
    const c = 'abc'[i]!;
    const day = seen['e.six' + k + '#main=' + c];
    if (day !== undefined && s.day >= day + delay) offer(k+c);
  });
  if (d?.first) {
    const key = 'Pay' + payBand(d.first.paid);
    offer(key);
    follow(key,[1,3]);
  }
  offer('Fan',(d?.faces ?? 0) >= 2);
  follow('Photo',[0,2,7]);
  follow('Practice',[3,4,1]);
  follow('Guide',[1,2]);
  offer('Guidec',d?.guideCycle !== undefined && !!a && a.cycle > d.guideCycle);
  offer('Songa',!!d?.song?.result);
  offer('Songb',d?.song?.sold === false && !!a && a.cycle > d.song.cycle);
  offer('Photo',s.mode === 'active' && s.day - debut >= 47);
  offer('Practice',s.group.popularity >= 55 && s.day - debut >= 21);
  offer('Guide',a?.phase === 'prep');
  offer('Song',a?.phase === 'prep' && seen['e.sixGuide'] !== s.day &&
    !s.memberWorks?.works.some(w => w.title.startsWith('잔상')));
  return out;
}

export function sceneText(s: GameState, text: string) {
  if (!text.includes('〔')) return text;
  const score = (id: string) => {
    const m = s.members.find(x => x.id === id);
    return (m?.skills.vocal ?? 0) * 0.8 + (m?.skills.allure ?? 0) * 0.2;
  };
  return text.replace('〔금액〕',s.six?.first?.paid.toLocaleString('ko-KR') ?? '')
    .replace('〔동료〕',s.six?.first?.peer ?? '')
    .replace('〔보컬〕',score('T01') >= score('T03') ? '표승재' : '남도하')
    .replace('〔순위〕',s.six?.song?.result ?? '');
}

export const SALE = '잔상 판매';
function cash(s: GameState,R: Rules,id: string,cat: string,by: number) {
  applyEvent(s,{ id:'six:'+id,day:s.day,minute:s.minute,kind:'story',contacts:[],memories:[],
    deltas:[{kind:'company',key:'balance',by,cat}] },R);
}

// 능력치는 이벤트맵의 fx만 지급한다. 아래는 별도 계약과 장부 처리다.
export function contract(s: GameState,R: Rules,id: string,c: string) {
  if (!id.startsWith('e.six')) return;
  const d = data(s), cycle = s.activity?.cycle ?? 0;
  if (id === 'e.sixGuide') {
    if (c === 'b') cash(s,R,'guide','표승재 가이드 비용',-200000);
    if (c === 'c') d.guideCycle = cycle;
  }
  if (id === 'e.sixGuideb' && !d.policy) {
    d.policy = c === 'a' ? 'all' : 'recording';
    cash(s,R,'chorus','남도하 코러스 비용',-50000);
  }
  if (id === 'e.sixSong' && !d.song) {
    d.song = { sold:c === 'a',cycle };
    if (d.song.sold) cash(s,R,'song',SALE,3000000);
  }
}

export function workFee(s: GameState,R: Rules,key: string,job: string,member: string) {
  if (s.six?.policy !== 'all' || !['lyrics','music','editing','dance'].includes(job)) return;
  const name = s.members.find(m => m.id === member)?.name;
  if (name) cash(s,R,'credit:'+key,name+' 추가 작업 수당',-50000);
}
