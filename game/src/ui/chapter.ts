import {episode,weekLabel} from '../core/weekly-prologue';
import {tutScene} from '../core/tutscene';
import ui from '../../data/script-log-ui.json';
import {weekday,type Calendar} from '../core/calendar';
import {STAGE_TEXT} from '../core/stage-day';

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
const DEFAULT: Calendar = { comebacks: [], day0Weekday: 0 };

/** 연습실 위 보라 새벽, HOME처럼 곡선을 따라 떠오르는 해. 보이기만. */
const CURVE = 'M0 42Q50 -9.2 100 42';
function sky() {
  const box = document.createElement('div');
  box.className = 'dt-sky';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<i class="dt-room"></i><i class="dt-tint"></i><i class="dt-shade"></i>'
    + `<svg class="dt-road" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${CURVE}"/></svg>`
    + `<svg class="dt-road dt-past" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="dt-dawn"><stop stop-color="#ff9d7a"/><stop offset="1" stop-color="#ffd7f1"/></linearGradient></defs><path d="${CURVE}"/></svg>`
    + '<i class="dt-sun"></i>';
  box.querySelector<HTMLElement>('.dt-room')!.style.backgroundImage = `url(${import.meta.env.BASE_URL}scene/portrait/practice-room.webp)`;
  return box;
}

/** 하루 마치기 승인 뒤, 이전 화면이 완전히 가려진 시점에만 다음 날을 연다. */
export function turnPage(day: number, advance: () => void, weekly=false, cal: Calendar=DEFAULT) {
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
  // 넘어간 다음 날의 요일
  const label = document.createElement('span');
  const word = document.createElement('em');
  word.textContent = STAGE_TEXT.ui.weekday[weekday(day + 1, cal)] + '요일';
  label.append(chapter.label + ' ', word);
  const title = document.createElement('strong');
  title.textContent = chapter.title;
  skip.append(sky(), label, title);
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
