import {queued} from './contact-queue';
import {offerCards,offerState} from './post';
import {inPlan} from './urgent-link';
import type {GameState} from './model';
import type {Rules} from './config';
import {busyForExtras,hasDailyContact,quietMoment} from './daily-rhythm';
import {dailyAfter} from './after-broadcast';
import {pairMoment,pairSeen} from './pair-practice';
import {selectEvening,tonight} from './studio-events';
import {dueReviews} from './wordReview';

type Evening = {
  story?: ReturnType<typeof tonight>;
  after?: ReturnType<typeof dailyAfter>;
  moment?: {title?:string;text?:string};
  resume?: boolean;
};

// Reading the HOME line must never open a story, consume a reply or advance RNG.
// asks = DEC-338 저녁 반응이 오늘 밤 답을 기다림: 새 이야기와 짧은 관찰은 내지 않는다.
export function nightExtra(s:GameState,R:Rules,blocked:boolean,asks=false):Evening {
  if(s.phase!=='night'||blocked)return {};
  const story=tonight(s);
  if(story)return {story,resume:!!story.options?.length&&story.answer===undefined};

  // An opened broadcast must remain reachable even when new candidates appear.
  const after=dailyAfter(s);
  if(after&&s.afterBroadcast?.seen[after.id]===s.day)
    return {after,resume:after.kind==='prerec'&&after.choice==null};

  // 고른 대로 마친 둘의 장면은 그날만 볼 수 있어, 연락이나 전화가 있는 날에도 남긴다.
  const pair=pairMoment(s,R);
  if(dueReviews(s).length||busyForExtras(s))return {moment:pair};
  const found=asks?undefined:selectEvening(s,R);
  const duplicate=found&&s.chat?.threads.some(t=>
    t.vars?.source===found.source||t.vars?._fu===found.source);
  const candidate=found&&!duplicate?found:undefined;
  // A promised follow-up is still allowed on a day with an optional push.
  if(candidate?.parent)return {story:candidate};
  if(hasDailyContact(s)||s.duo?.some(e=>e.day===s.day))return {moment:pair};
  // 아직 열지 않은 첫 이야기는 둘의 장면을 본 밤이면 다음 밤으로 미룬다.
  if(candidate&&!pairSeen(s))return {story:candidate};
  return after?{after}:{moment:pair??(asks?undefined:quietMoment(s))};
}

// A held offer needs a reminder on its last day only. Never include booked work.
export function actionableOffers(s: GameState) {
  return offerCards(s).filter(c=>{
    if(queued(s,'post:'+c.uid)||inPlan(s,c.uid))return false;
    const state=offerState(s,{uid:c.uid,expires:c.expires,rec:s.post?.cases[c.uid],card:c});
    return state==='need'||(state==='hold'&&c.expires===s.day);
  }).sort((a,b)=>a.expires-b.expires);
}
