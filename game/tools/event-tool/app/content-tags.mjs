// 제작용 색인. 게임의 실제 조건·기한·원고에는 쓰지 않는다.
export const AXES = [
  ['era','발생 시기',['데뷔 전','데뷔 후','전 기간','시기별 분기']],
  ['career','활동 단계',['연습생','데뷔 초','신인 활동기','성장기','도약기','무관']],
  ['expiry','발생 기한',['한정','상시','이월','기념']],
  ['cause','발생 계기',['자연 발생','행동 연계','자율 발생','상태 연계','관계 연계','기억 연계','성취 연계','실패 연계']],
  ['arc','서사 구조',['단편','연속','분기','회수','성장 변주']],
  ['replay','재발생 방식',['일회성','반복 가능','일정 기간 후 재발생','멤버별 1회','멤버 조합별 1회','활동 단계별 1회','선택 결과별 1회']],
].map(([key,label,values])=>({key,label,values:[...values,'미분류']}));
export const emptyTags = Object.fromEntries(AXES.map(({key})=>[key,'']));
export const stageOf = week => week<=12?'연습생':week<=24?'데뷔 초':week<=52?'신인 활동기':week<=84?'성장기':'도약기';
const leaves = c => !c ? [] : c.all || c.any ? (c.all ?? c.any).flatMap(leaves) : [c];
const debut = c => {
  if (!c) return '';
  if (c.any || c.all) {
    const list=(c.any ?? c.all).map(debut);
    if (c.any && list.includes('')) return '';
    const distinct=new Set(list.filter(Boolean));
    return distinct.size===1 ? [...distinct][0] : '';
  }
  if(c.from?.ev==='EVAL/debut' && c.from.beat==='pass') return c.not?'데뷔 전':'데뷔 후';
  return /데뷔 전|데뷔하기 전/.test(c.t)?'데뷔 전':/데뷔함|데뷔한 뒤|데뷔 후|데뷔 뒤/.test(c.t)?'데뷔 후':'';
};
export function classify(v,t={},links=0) {
  const id=v.id, group=id.split('/')[0], when=v.when??'', cond=leaves(v.cond);
  const facts=[when,...cond.map(x=>x.t)].join(' '), context=[v.sub,v.title,facts].join(' ');
  const day=t.day===undefined?v.day?.[0]:t.day, end=t.until===undefined?v.day?.[1]:t.until;
  const fixed=day!=null&&end!=null&&t.moved!=='from';
  const offset=/데뷔(?:하고|한 지)? *([0-9]+)(?:~[0-9]+)?(일|주)/.exec(when);
  const afterWeek=offset ? 12+(offset[2]==='주'?+offset[1]:1+Math.floor(Math.max(0,+offset[1]-(when.includes('일째')?1:0))/7)) : null;
  const memory=cond.some(x=>x.from?.ev && x.from.ev!=='EVAL/debut'&&!x.not);
  const choices=(v.pages??v.beats??[]).some(b=>b.ask?.length>1||b.list?.some(x=>x.c==='ask'&&x.opts?.length>1));
  const special=/생일|주년|기념일|첫 정산/.test(context)||group==='BDAY';
  const parts=(v.pages??v.beats??[]).map(b=>debut(b.cond));
  const branch=(parts.includes('데뷔 전')&&parts.includes('데뷔 후'))||/^BDAY\/T[0-9]+\.noon$/.test(id)||/데뷔 (여부에 따라|전후 분기)|데뷔 전과 후/.test(facts);
  const era=branch? '시기별 분기':debut(v.cond)||(parts.length&&parts.every(p=>p===parts[0])&&parts[0])||(
    /데뷔 전|데뷔할 때까지|평가가 미뤄진 뒤/.test(when)||id.startsWith('WEEKEND/meet-')?'데뷔 전':
    afterWeek||/데뷔한 날|데뷔한 뒤|데뷔 후|데뷔 뒤|주년 공연/.test(when)||['JOB','SETTLE','REPLY','WORK'].includes(group)?'데뷔 후':
    fixed&&end<84?'데뷔 전':
    /데뷔하면|데뷔하기 전/.test(v.title)?'데뷔 전':
    ['CASUAL','DAILY','TALK','URGENT','BOND','PP','LINKLIFE'].includes(group)||/언제든|전 기간|DAY [0-9]+부터/.test(when)||id.startsWith('WEEKEND/out-')||id==='WEEKEND/action'?'전 기간':'');
  const career=branch?'무관':era==='데뷔 전'?'연습생':afterWeek?stageOf(afterWeek):/2주년 공연/.test(when)?'도약기':
    /데뷔한 날/.test(when)?'데뷔 초':era==='전 기간'?'무관':'';
  const expiry=special?'기념':/이월|다음 유효|다음 빈자리/.test(facts)?'이월':fixed||/까지|안에 답|동안만/.test(when)?'한정':
    /아무 날|부터|매주|언제든|조건이 맞/.test(when)||era==='전 기간'?'상시':'';
  const cause=[],arc=[];
  if(/실패|실수|논란|불합격|탈락|망친/.test(context)||group==='REPAIR') cause.push('실패 연계');
  if(/목표 달성|돌파|수상|첫 정산|1위/.test(context)||group==='MILE') cause.push('성취 연계');
  if(/자율 행동|자유 행동|자율 연습/.test(facts)) cause.push('자율 발생');
  if(/체력|멘탈|피로|지쳐|의욕|건강/.test(context)) cause.push('상태 연계');
  if(/친밀|호감|신뢰|사이|관계|가까워진/.test(context)||['PAIR','BOND','URGENT'].includes(group)) cause.push('관계 연계');
  if(memory||['HISTORY','RECALL','MEMORY','FOLLOW','REPLY'].includes(group)) { cause.push('기억 연계');arc.push('회수'); }
  if(/업무|연습|촬영|이전 선택|내가 먼저|일한 날|외출/.test(facts)||['TASK','ACT','JOB','WORK','PROMISE'].includes(group)) cause.push('행동 연계');
  if(!cause.length&&['CASUAL','CHAT','INC','BDAY','WEEKEND','PP'].includes(group)) cause.push('자연 발생');
  if(choices||branch)arc.push('분기');
  if(links||v.span?.total>1||group==='SERIES'||t.how==='chain')arc.push('연속');
  if(branch||/성장 변주/.test(facts))arc.push('성장 변주');
  if(!arc.length&&(v.beats?.length===1||v.pages?.length===1))arc.push('단편');
  const replay=/다시 오기까지|재발생 간격/.test(when)?'일정 기간 후 재발생':
    /조합별|둘마다|짝마다/.test(when)?'멤버 조합별 1회':
    /멤버별 1회|멤버마다 한 번/.test(when)?'멤버별 1회':
    /단계별 1회|단계마다 한 번/.test(when)?'활동 단계별 1회':
    /선택 결과별 1회|답마다 한 번/.test(when)?'선택 결과별 1회':
    /매주|마다|가끔|반복/.test(when)&&!['PP','CASUAL'].includes(group)||['TASK','ACT'].includes(group)?'반복 가능':
    fixed||['DAILY','CASUAL','SERIES','PP'].includes(group)||/한 번만|1회/.test(when)?'일회성':'';
  const tags={era,career,expiry,cause,arc,replay};
  return Object.fromEntries(AXES.map(({key})=>[key,tags[key].length?[].concat(tags[key]):['미분류']]));
}
