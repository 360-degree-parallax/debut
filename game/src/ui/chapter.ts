import {episode,weekLabel} from '../core/weekly-prologue';
import {tutScene} from '../core/tutscene';
import ui from '../../data/script-log-ui.json';

const titles: Readonly<Record<string, string>> = ui.dayTitles;
export function dayTitle(day: number) {
  return titles[String(day).padStart(2, '0')];
}

/** 본 날(0부터)의 주차 이름 */
export const seenWeek=(day:number)=>Math.floor(day/7)+1+'주차';
/** 장면의 곳 · 때 이름(제목 앞의 DAY · WEEK 번호는 뺌) */
export const scenePlace=(id:string)=>(tutScene(id)?.chapter??'').replace(/^(DAY|WEEK) \d+( · )?/,'');
/** 장면 목록 · 지나온 길이 같이 쓰는 제목: 회차 제목, 없으면 곳 이름 */
export const sceneName=(id:string)=>dayTitle(episode(id))??(scenePlace(id)||id);

/** 내부 날짜는 0부터 시작한다. 이어하기나 장면 바꾸기에서는 호출하지 않는다. */
export function nextChapter(day: number) {
  if (!Number.isInteger(day) || day < 0) return;
  const number = day + 2;
  const title = dayTitle(number);
  if (title) return { label: 'DAY ' + String(number).padStart(2, '0'), title };
}

let active = false;

/** 하루 마치기 승인 뒤, 이전 화면이 완전히 가려진 시점에만 다음 날을 연다. */
export function turnPage(day: number, advance: () => void, weekly=false) {
  if (active) return;
  const week=Math.floor(day/7)+2;
  const chapter = weekly ? (day%7===6&&week<=7?{label:weekLabel(week),title:dayTitle(week)!}:undefined) : nextChapter(day);
  if (!chapter || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) {
    advance();
    return;
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'chapter-turn';
  dialog.setAttribute('aria-label', chapter.label + ' ' + chapter.title);
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.setAttribute('aria-label', '회차 제목 건너뛰기');
  const label = document.createElement('span');
  label.textContent = chapter.label;
  const title = document.createElement('strong');
  title.textContent = chapter.title;
  skip.append(label, title);
  dialog.append(skip);
  document.body.append(dialog);
  try { dialog.showModal(); } catch { dialog.remove(); advance(); return; }
  active = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fade = reduced ? 0 : 340;
  const hold = reduced ? 1800 : 2100;
  const out = reduced ? 0 : 360;
  let advanced = false;
  let closing = false;
  const commit = () => {
    if (advanced) return;
    advanced = true;
    advance();
  };
  const finish = () => {
    if (closing) return;
    closing = true;
    clearTimeout(change);
    clearTimeout(end);
    commit();
    dialog.classList.add('leaving');
    setTimeout(() => {
      dialog.close();
      dialog.remove();
      active = false;
      if (document.activeElement === document.body) {
        document.querySelector<HTMLElement>('.vn[role="dialog"]')?.focus({preventScroll:true});
      }
    }, out);
  };
  const change = setTimeout(commit, fade);
  const end = setTimeout(finish, fade + hold);
  skip.onclick = finish;
  dialog.oncancel = e => { e.preventDefault(); finish(); };
}
