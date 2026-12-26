// DEC-379 「오늘 일 바꾸기」 한 장의 숫자와 옛 주간 판을 지운 뒤의 일정 정하기.
import {describe,expect,it} from 'vitest';
import {act,F,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {draft} from '../src/core/studio';
import {ensureActivity} from '../src/core/activity';
import {prepareMissions,finishIntro} from '../src/core/mission-flow';
import {currentCard,goTheme,prepareThemes,startTheme,themesOpen} from '../src/core/week-theme';
import {openPlan,rememberRec,swapOptions} from '../src/core/today-swap';
import {assignBlock,blockOptions,blockView} from '../src/core/week-blocks';
import {confirmWeek} from '../src/core/week-plan';
import {previewWeek} from '../src/core/week-preview';
import {swapPreview} from '../src/ui/MorningSwap';
import type {GameState} from '../src/core/model';

function game(day:number,seed=3){
  const s=newStoryGame(seed);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[],free:true} as never;
  for(const m of s.members)m.state.stamina=90;
  ensureHand(s,R);
  return s;
}
function debuted(day:number,seed=3){
  const s=game(day,seed);
  s.company.debutDay=0;s.company.balance=30_000_000;s.company.trust=80;s.group.popularity=45;
  ensureActivity(s,R);
  return s;
}

describe('오늘 일 바꾸기',()=>{
  it('세 칸의 숫자는 「전체 활동」과 같은 계산이고, 고르기만 해서는 저장이 바뀌지 않는다',()=>{
    let checked=0;
    for(const seed of [1,3,9]){
      const s=game(21,seed);prepareMissions(s,R);prepareThemes(s,R,F);
      expect(startTheme(s,R,F,s.studio!.mission!.cards![0]!.id,true)).toBe('');
      if(s.studio!.mission!.intro)finishIntro(s.studio!);
      expect(goTheme(s,R)).toBe(true);rememberRec(s,R);
      expect(currentCard(draft(s,R))).toBeTruthy();
      const before=JSON.stringify(s),w=openPlan(draft(s,R)),b=s.day%7;
      for(const half of ['am','pm'] as const)for(const o of swapOptions(s,R,half)){
        const view=swapPreview(s,w,o,half);
        if(o.on){expect(view.d).toEqual(previewWeek(s,w,R,F).blocks[b]??null);continue}
        const all=assignBlock(s,w,R,b,o.id,undefined,undefined,undefined,{half:o.whole?undefined:half});
        expect(view.d,o.id).toEqual(previewWeek(s,all.next,R,F).blocks[b]??null);checked++;
      }
      expect(JSON.stringify(s)).toBe(before);
    }
    expect(checked).toBeGreaterThan(4);
  });
});

describe('옛 주간 판 없이 일정 정하기',()=>{
  const fill=(s:GameState)=>{
    let w=draft(s,R);
    for(let b=s.day%7;b<5;b++){
      const v=blockView(s,w,R,b);
      if(v.job||v.fixed||v.past)continue;
      const options=blockOptions(s,w,R,b).filter(o=>!o.error);
      expect(options.length,'day '+s.day+' block '+b).toBeGreaterThan(0);
      const o=options.find(o=>o.act.id==='practice')??options[0]!;
      const r=assignBlock(s,w,R,b,o.act.id);expect(r.error).toBe('');w=r.next;
    }
    return w;
  };
  it('첫 주 · 데뷔 전 · 데뷔 뒤 여러 주에 빈칸을 채우고 확정할 수 있다',()=>{
    const cases=[game(0),game(7),game(14),...[21,70,140,175,210,280,350].map(d=>debuted(d))];
    for(const s of cases){
      const w=fill(s);s.studio=w;
      expect(confirmWeek(s,draft(s,R),R,{daily:true}),'day '+s.day+' themes '+themesOpen(s,draft(s,R))).toBe(true);
    }
  });
});
