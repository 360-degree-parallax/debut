import {it,expect} from 'vitest';
import {F,R,newStoryGame} from '../src/game';
import {newGame} from '../src/core/setup';
import {pairKey} from '../src/core/model';
import {attachDuo,pendingDuo,planDuo,recordedScene,scenes} from '../src/core/duo';
import {draft,routine} from '../src/core/studio';
import {serialize,deserialize} from '../src/core/save';
import {pairMoments} from '../src/ui/team-pair-view';
import {pairScene} from '../src/core/common-text';
import roster from '../data/roster-seeds.json';
import content from '../data/pair-common.json';

function team(ids:string[]){
  const s=newGame(7,ids,R,F);
  s.opening=newStoryGame(7).opening!;
  s.day=29;
  return s;
}

it('실제 명부와 확정 원고로 276쌍의 네 관계를 고르고, 전용 장면이 없는 짝은 일정에서 본다',()=>{
  const rosterIds=roster.members.map(m=>m.id);
  const s=team(rosterIds);
  s.opening!.flow='select';
  const available=new Set<string>();
  let count=0;
  for(const [i,a] of s.members.entries())for(const b of s.members.slice(i+1)){
    const pair=s.rel.pairs[pairKey(a.id,b.id)]!;
    s.memories=[];
    for(let n=0;n<R.soulmate.mutualDays;n++)for(const owner of [a.id,b.id]){
      s.memories.push({id:owner+n,eventId:'support'+n,owner,targets:[owner===a.id?b.id:a.id],
        targetType:'pair',tag:'상호_도움',importance:1,eventDay:s.day-n,learnedDay:s.day-n,status:'active',resolvedDay:null});
    }
    for(const rel of ['골든 듀오','소울메이트','라이벌','비즈니스']){
      pair.combi=100;
      pair.high={combi:['골든 듀오','소울메이트'].includes(rel),battle:['골든 듀오','라이벌'].includes(rel)};
      const raw=pairScene(a,b,rel,0)!;
      expect(raw).toBeDefined();
      count++;
      if(scenes.some(d=>d.pair.includes(a.id)&&d.pair.includes(b.id)))continue;
      const task=raw.place==='연습실'?'practice_group':raw.place==='편의점'?'rest_out':'field_shoot';
      const pick=planDuo(s,[{...routine(),task,members:[a.id,b.id]}],R)!;
      expect(pick.scene.id.split('@')[0]).toBe(raw.id);
      expect(pick.scene.lines).toEqual(raw.lines.map(l=>[l.who,l.text]));
      available.add(raw.id);
    }
  }
  expect(count).toBe(1104);
  expect(available.size).toBe(84);
  expect(content.filter(c=>c.status==='확정')).toHaveLength(84);
});

it('실행·저장·다시보기에서 같은 장면을 유지하고 중복 지급하지 않는다',()=>{
  const s=team(['T01','T04']);
  s.studio=draft(s,R);
  const pick=planDuo(s,[routine()],R)!.scene;
  expect(pick.title).toBe('잡음');
  expect(planDuo(s,[{...routine(),members:['T01']}],R)).toBeUndefined();
  expect(planDuo(s,[{...routine(),task:'rest_out'}],R)).toBeUndefined();
  s.studio.duo=pendingDuo(pick,s.day,'job');
  const loaded=deserialize(serialize(s));
  const ev={id:'job',day:s.day,kind:'practice_group',minute:555,deltas:[],contacts:[],memories:[]};
  attachDuo(loaded,'job',ev,R);
  attachDuo(loaded,'job',ev,R);
  const replay=deserialize(serialize(loaded));
  expect(replay.duo).toHaveLength(1);
  expect(recordedScene(replay.duo![0]!)).toEqual(pick);
  expect(pairMoments(replay,'T01','T04')[0]?.title).toBe(pick.title);
  replay.day+=7;
  expect(planDuo(replay,[routine()],R)).toBeUndefined();
});
