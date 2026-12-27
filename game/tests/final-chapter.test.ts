import { pinPlan } from './pin-plan';
import {storyPages} from "../src/ui/short-story";
import {it,expect} from 'vitest';
import {act,enterMain,newStoryGame,R} from '../src/game';
import {buildMonthReport} from '../src/core/notebook';
import {serialize,deserialize} from '../src/core/save';
import weekly from '../data/weekly-scripts.json';
import {finalChapter,finishChapter} from '../src/ui/FinalChapter';
import {weeklyStill} from '../src/ui/WeeklyStill';
import {tutScene,tutView} from '../src/core/tutscene';
pinPlan();

function game(day:number){
 const s=newStoryGame(123);
 act.prologue(s,'영원','f','nerve');
 act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 enterMain(s);
 s.day=day;
 return s;
}
function evaluation(day:number,pass:boolean){
 return {day,seen:true,debut:true,pass} as NonNullable<NonNullable<ReturnType<typeof game>['opening']>['evals']>[number];
}
it('정산이 닫혀야 4주차 두 사진이 한 번 나오고, 예고는 무료 마지막 날(8주차)에 한 번만 나온다',()=>{
 const s=game(27);
 buildMonthReport(s,R,[]);
 expect(finalChapter(s)).toBeUndefined();
 act.closeNotebook(s);
 s.opening!.evals=[{...evaluation(27,false),seen:false,debut:false}];
 expect(finalChapter(s)).toBeUndefined();
 s.opening!.evals[0]!.seen=true;
 expect(finalChapter(s)?.lines.at(-1)?.text).toContain('눈을 감은 사진도 저장했다');
 const source=finalChapter(s)!.lines;
 const photoPages=storyPages('final.month',source,[],[],[],true);
 expect(photoPages.lines).toEqual([...source.slice(0,33),...source.slice(47)]);
 expect(photoPages.lines.map(l=>l.text)).toContain('표승재는 눈을 감았다.');
 expect(photoPages.lines.at(-1)?.text).toBe('표승재가 눈을 감은 사진도 저장했다.');
 (s.opening!.t4!.flags??={})['page:month']='13';
 const copy=deserialize(serialize(s));
 expect(finalChapter(copy)?.step).toBe(13);
 finishChapter(copy,'month');
 expect(copy.chat?.threads.find(t=>t.id==='intro:month.photos')?.lines.some(l=>l.text.includes('댓글 달리나요'))).toBe(true);
 expect(finalChapter(copy)).toBeUndefined();
 copy.day=R.release.freeThroughDay;
 buildMonthReport(copy,R,[]);
 expect(finalChapter(copy)).toBeUndefined();
 act.closeNotebook(copy);
 expect(finalChapter(copy)?.key).toBe('preview');
 // 예고 두 줄은 9주차 확정 원고 그대로
 const after=weekly.w09.after.map(x=>typeof x==='string'?x:'');
 expect(finalChapter(copy)!.lines.map(l=>l.text)).toEqual(['“'+after[3]!.slice(2)+'”',after[4]]);
 expect(finalChapter(copy)!.title).toContain(weekly.w09.title);
 finishChapter(copy,'preview');
 expect(finalChapter(copy)).toBeUndefined();
 s.day=28;expect(finalChapter(s)).toBeUndefined();
});
it('4주차는 승재의 개인 영상 기록이 있을 때만 선택하고 세 드라마 답은 마지막 회로 이어진다',()=>{
 const s=game(21);
 const view=(id:string)=>tutView(s,R,tutScene(id)!);
 expect(view('d4.first-T01').choice).toBeNull();
 (s.opening!.t4!.flags??={})['s:d3.files']='1';
 expect(view('d4.first-T01').choice?.options).toHaveLength(2);
 expect(view('d2.doha').choice?.options).toHaveLength(3);
 expect(view('d2.doha').after.length).toBeGreaterThan(20);
 // DEC-395: 단톡 앞부분도 따로 빼지 않고 이 장면에서 처음부터 읽는다
 expect(view('d4.group').lines[0]?.text).toBe('형');
 expect(view('d4.group').lines.some(l=>l.text.includes('전화가 왔다'))).toBe(true);
});
it.each([0,1])('역 앞 → 연장 → 토요일 → 재평가 통과 %i',i=>{
 const s=game(74);s.phase='night';
 finishChapter(s,'train',i);
 expect(finalChapter(s)?.lines.some(l=>l.text.includes('매니저님은요'))).toBe(true);
 finishChapter(s,'train.reply');
 enterMain(s);enterMain(s);
 expect(s.chat?.threads.filter(t=>t.id==='intro:station')).toHaveLength(1);
 s.day=83;s.opening!.evals=[evaluation(83,false)];
 expect(finalChapter(s)?.lines[0]?.text).toContain('기차');
 finishChapter(s,'time',i);finishChapter(s,'time.reply');
 expect(weeklyStill(s)).toBeUndefined();
 s.day=89;expect(finalChapter(s)?.key).toBe('shoot');
 finishChapter(s,'shoot');expect(finalChapter(s)).toBeUndefined();
 s.day=111;s.opening!.evals.push(evaluation(111,true));
 expect(finalChapter(s)?.lines[0]?.text).toContain('사진');
 finishChapter(s,'seat',i);
 expect(finalChapter(deserialize(serialize(s)))?.key).toBe('seat.reply');
 finishChapter(s,'seat.reply');expect(finalChapter(s)).toBeUndefined();
});
it('11주차를 건너뛴 통과 저장은 기차 회상을 하지 않는다',()=>{
 const s=game(83);s.opening!.evals=[evaluation(83,true)];
 expect(finalChapter(s)?.key).toBe('seat');
 expect(finalChapter(s)?.lines.some(l=>l.text.includes('기차'))).toBe(false);
});

it('12주차 이전의 모의 평가로는 대관 전화를 열지 않는다',()=>{
 const s=game(20);s.opening!.evals=[evaluation(20,false)];
 expect(finalChapter(s)).toBeUndefined();
});
