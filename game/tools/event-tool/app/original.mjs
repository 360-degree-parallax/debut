import table from '../../../src/core/reach.json' with { type: 'json' };
import { originalReader, matchingWeeks, nativePeriod } from '../original.mjs';
import { grades } from '../grades.mjs';
import { h, toast } from './dom.mjs';
import { DATA } from './data.mjs';
import { statText } from './text.mjs';
import { numIn, sel } from './form.mjs';
import { gradeCell, gradeHint } from './reach.mjs';
import { entry } from './entries.mjs';
import { ui } from './state.mjs';

export const nativeConditions = originalReader(DATA);
/** 조건 하나에 한 줄: 수치 · 등급 상자(고정이면 숫자 칸) · 그 주의 실제 기준 · 저장. 나머지는 「자세히」에 접는다 */
export function originalFields(v, limits, put) {
  const day = entry(v.id)?.t.day, shown = day ?? (ui.week-1)*7;
  return nativeConditions(v).map(c => {
    const saved = limits?.[c.stat], box = h('div.slot');
    const x = { ...c, ...saved, mode:saved?.weeks?'weeks':saved?.grade?'grade':'num', week:Math.floor(shown/7) };
    const period = nativePeriod(v);
    let more = false;
    function draw() {
      const eligible = period ? matchingWeeks({...c,min:x.min},table,...period) : {};
      const map = x.weeks ? Object.fromEntries(Object.entries(eligible).filter(([w])=>x.weeks[w])) : eligible;
      const grade = x.mode==='weeks' ? map[x.week+1] : x.grade ?? 'B';
      const cell = grade && gradeCell({...x,grade},x.week);
      const update = (key,val) => { x[key]=val; draw(); };
      const apply = () => {
        if (!Number.isInteger(x.min) || x.min<0 || x.min>100) return toast('0~100 사이의 정수로 적어 주세요.');
        if (x.mode==='weeks' && !Object.keys(map).length) return toast('3점 이내인 주차가 없어요.');
        put(c.stat,{ min:x.min, ...(x.mode==='weeks'?{weeks:x.weeks ?? map}:x.mode==='grade'?{grade}:{}) });
      };
      const fixed = x.mode==='num', number = () => numIn('원래 조건 수치',x.min,val=>{ x.min=val; if (!fixed) draw(); },{min:0,max:100});
      box.replaceChildren(h('div.gr', {},
        h('div.gr-row', {}, h('b', {}, statText(c)),
          fixed ? [number(), h('span',{},'이상')] : [
            h('div.gr-grades', { role:'group', 'aria-label':'연동 등급' }, grades.map(g=>h('button.gr-g', { type:'button', 'aria-pressed':String(g===grade), 'aria-label':g+'등급 이상', disabled:x.mode==='weeks', onclick:()=>update('grade',g) }, h('span',{},g)))),
            x.mode==='weeks' && h('b.gr-weeks', {}, '주차별'),
            h('span.gr-now', {}, c.who==='me' ? (x.week+1)+'주 멤버별' : (x.week+1)+'주 '+(cell ? cell[0] : '대체값 '+x.min)+' 이상')],
          h('button.gr-toggle', { type:'button', 'aria-expanded':String(more), onclick:()=>{ more=!more; draw(); } }, more?'접기':'자세히'),
          h('button.btn.soft.gr-save',{onclick:apply},'저장')),
        more && h('div.cmd.gr-more', {},
            sel('원래 조건 기준',x.mode,[['num','고정 수치'],['grade','난이도 연동'],...(period || saved?.weeks ? [['weeks','가까운 주차만 연동']] : [])],val=>update('mode',val)),
            !fixed && sel('원래 조건 미리 볼 주차',String(x.week),[...Array.from({length:24},(_,i)=>[String(i), (i+1)+'주 미리 보기']), ...(x.week>=24 ? [[String(x.week), (x.week+1)+'주 미리 보기']] : [])],val=>update('week',+val)),
            !fixed && [h('span',{},'대체값'), number()],
            saved && h('button.btn.soft',{onclick:()=>put(c.stat,null)},'원래대로'),
            !fixed && h('small.hint',{},grade ? grade+'등급 · '+gradeHint({...x,grade},x.week) : '이 주에는 대체값을 써요.',
              ' 기준이 없거나 25주부터는 대체값을 써요.'),
            x.mode==='weeks' && h('small.hint',{},'저장한 주차에서 3점 이내인 가장 가까운 등급을 써요. 동점이면 대체값을 써요. ',Object.entries(map).map(([w,g])=>w+'주 '+g).join(' · ')))));
    }
    draw();
    return box;
  });
}
