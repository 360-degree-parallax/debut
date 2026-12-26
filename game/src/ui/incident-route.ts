import type {Channel, Incident} from '../core/model';

/** 탭에서 끝난 사건이 HOME의 다음 사건·평가를 가리지 않게 한다.
 * 전용 장면은 탭이 달라도 마지막 대사를 직접 닫을 때까지 유지한다. */
export function incidentRoute(inc:Pick<Incident,'status'|'id'|'story'|'chosen'|'page8'>|undefined,
  channel:Channel|undefined,mailLocked:boolean,requested:string){
  const tab=channel==='dm'||channel==='group'?'chat' as const:channel==='news'?'pulse' as const:
    channel==='mail'&&!mailLocked?'mail' as const:undefined;
  const scene=inc?.story?.door||inc?.id.startsWith('door_')||
    (inc?.id==='sick'&&inc.chosen==='clinic'&&inc.page8&&!inc.page8.short);
  const stale=!!inc&&inc.status!=='open'&&!!tab&&tab!==requested&&!scene;
  return {tab:stale?undefined:tab,stale};
}
