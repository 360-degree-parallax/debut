import {it} from 'node:test';
import {strict as assert} from 'node:assert';
import {timer} from '../tools/tutorial-timer.mjs';
it('재독과 업무, 백그라운드를 중복 없이 나눈다',()=>{
 const t=timer(0);
 t.sample(0,{screen:'run'});
 t.sample(200,{background:true});
 t.sample(900,{background:false,screen:'review'});
 t.sample(950,{tap:true,option:true,nextDay:2});
 assert.deepEqual(t.report().rows[0],{day:1,activeMs:250,runMs:200,reviewMs:50,hiddenMs:700,taps:1,optionTaps:1});
 assert.equal(t.report().deltaFrom12minMs,null);
});
it('DAY 8 주간표에서 한 번만 종료한다',()=>{
 const t=timer(0);
 for(let i=2;i<=8;i++)t.sample(i*100,{nextDay:i});
 assert.equal(t.report().finished,false);
 t.sample(720001,{ready:true});
 t.sample(720500);
 assert.equal(t.report().deltaFrom12minMs,1);
 assert.throws(()=>timer(0).sample(10,{nextDay:8}));
});
