import {expect,it} from 'vitest';
import {incidentRoute} from '../src/ui/incident-route';

const result={id:'post',status:'done',chosen:'yes'} as const;
it.each([['news','pulse'],['dm','chat'],['group','chat'],['mail','mail']] as const)(
 '주말 HOME 복귀 때 %s 결과를 닫되 답하지 않은 연락은 유지한다',(channel,tab)=>{
  expect(incidentRoute(result,channel,false,tab)).toEqual({tab,stale:false});
  for(const status of ['done','expired'] as const)
   expect(incidentRoute({...result,status},channel,false,'today')).toEqual({tab:undefined,stale:true});
  expect(incidentRoute({...result,status:'open'},channel,false,'today')).toEqual({tab,stale:false});
 });
it('직접 닫아야 하는 장면과 잠긴 메일의 결과는 남긴다',()=>{
 expect(incidentRoute(result,'system',false,'today').stale).toBe(false);
 expect(incidentRoute(result,'mail',true,'today').stale).toBe(false);
 expect(incidentRoute({...result,id:'door_shoot'},'dm',false,'today').stale).toBe(false);
});
