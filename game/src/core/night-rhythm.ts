import {offerCards,offerState} from './post';
import {inPlan} from './urgent-link';
import type {GameState} from './model';
import type {Rules} from './config';
import {busyForExtras,hasDailyContact,quietMoment} from './daily-rhythm';
import {dailyAfter} from './after-broadcast';
import {selectEvening,tonight} from './studio-events';
import {dueReviews} from './wordReview';

type Evening = {
  story?: ReturnType<typeof tonight>;
  after?: ReturnType<typeof dailyAfter>;
  moment?: ReturnType<typeof quietMoment>;
  resume?: boolean;
};

// Reading the HOME line must never open a story, consume a reply or advance RNG.
export function nightExtra(s:GameState,R:Rules,blocked:boolean):Evening {
  if(s.phase!=='night'||blocked)return {};
  const story=tonight(s);
  if(story)return {story,resume:!!story.options?.length&&story.answer===undefined};

  // An opened broadcast must remain reachable even when new candidates appear.
  const after=dailyAfter(s);
  if(after&&s.afterBroadcast?.seen[after.id]===s.day)
    return {after,resume:after.kind==='prerec'&&after.choice==null};

  if(dueReviews(s).length||busyForExtras(s))return {};
  const candidate=selectEvening(s,R);
  const duplicate=candidate&&s.chat?.threads.some(t=>
    t.vars?.source===candidate.source||t.vars?._fu===candidate.source);
  // A promised follow-up is still allowed on a day with an optional push.
  if(candidate&&!duplicate&&candidate.parent)return {story:candidate};
  if(hasDailyContact(s)||s.duo?.some(e=>e.day===s.day))return {};
  if(candidate&&!duplicate)return {story:candidate};
  return after?{after}:{moment:quietMoment(s)};
}

// A held offer needs a reminder on its last day only. Never include booked work.
export function actionableOffers(s: GameState) {
  return offerCards(s).filter(c=>{
    if(inPlan(s,c.uid))return false;
    const state=offerState(s,{uid:c.uid,expires:c.expires,rec:s.post?.cases[c.uid],card:c});
    return state==='need'||(state==='hold'&&c.expires===s.day);
  }).sort((a,b)=>a.expires-b.expires);
}
