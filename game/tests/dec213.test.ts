import {describe,expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {incidentDef} from '../src/core/incidents';
import {deserialize,serialize} from '../src/core/save';
import {ensureHand} from '../src/core/hand';

function game(){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'온새미');act.t4.done(s,false);
  s.day=9;s.hand=null;s.phase='morning';s.minute=R.dayStartMinute;ensureHand(s,R);s.incidents=[];
  return s;
}

describe('DEC-213: 답은 받은 곳에 남고 효과는 한 번', () => {
  for (const id of ['late_night','group_silence','skip_practice','live_slip','alone_practice']) {
    it(id, () => {
      const s=game(), def=incidentDef(id)!, uid=id+'@test';
      s.incidents.push({uid,id,members:['T01'],day:s.day,minute:s.minute,deadline:(s.day+2)*1440,blocking:false,status:'open',chosen:null});
      const opt=def.options.find(o=>!o.need)!;
      expect(act.choose(s,uid,opt.id)).toBeTruthy();
      const inc=s.incidents.find(i=>i.uid===uid)!;
      expect(inc.card && s.results.some(c=>c.id===inc.card)).toBeTruthy();
      expect(inc.answeredAt).toBe(s.day*1440+s.minute);
      const t=deserialize(serialize(s)), before=serialize(t);
      expect(t.incidents.find(i=>i.uid===uid)).toEqual(inc);
      expect(act.choose(t,uid,opt.id)).toBeFalsy();
      expect(t.rel).toEqual(deserialize(before).rel);
      expect(t.company.balance).toBe(s.company.balance);
    });
  }
});
