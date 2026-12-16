import type {GameState} from './model';
import {cardTitle} from './hand';
import {dueReviews} from './wordReview';
import {incidentDef} from './incidents';
import {offerState} from './post';

export function weekReview(s:GameState) {
  const cards=(s.hand?.cards??[]).filter(c=>c.expires===s.day &&
    ['need','hold'].includes(offerState(s,{...c,card:c,rec:s.post?.cases[c.uid]})))
    .map(c=>({id:c.uid,title:cardTitle(c),held:s.post?.cases[c.uid]?.status==='hold',urgent:c.kind==='urgent'}));
  const approvals=dueReviews(s).map(t=>({id:t.uid,
    title:(s.members.find(m=>m.id===t.member)?.name??'멤버')+' 게시물',held:!!t.heldReview}));
  const incidents=s.incidents.filter(i=>i.status==='open' && i.deadline<(s.day+1)*1440)
    .map(i=>({id:i.uid,title:incidentDef(i.id)?.title??'답변 요청'}));
  return {cards,approvals,incidents,count:cards.length+approvals.length+incidents.length};
}
