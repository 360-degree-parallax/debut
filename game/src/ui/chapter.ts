import {episode,weekLabel} from '../core/weekly-prologue';
import {tutScene} from '../core/tutscene';
import ui from '../../data/script-log-ui.json';
import {weekday,weekStartOf,type Calendar} from '../core/calendar';
import {STAGE_TEXT} from '../core/stage-day';
import {THEME_TEXT} from '../core/week-theme';
import look from '../../data/day-title.json';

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

/** 저장에서 오는 것: 달력 · 처음 네 명 팀인지 · 평가 날(rules opening.checkpoints) */
export interface Look { cal?: Calendar; four?: boolean; checkpoints?: readonly { day: number; debut?: boolean }[] }
export interface Cell { label: string; state: 'done' | 'now' | 'next' }

/** 제목의 번호(02 = WEEK 02 · DAY 02)와 화면에 쓸 말. 제목 화면이 없는 날은 undefined */
function chapterOf(day: number, weekly: boolean) {
  if (!weekly) { const c = nextChapter(day); return c && { ...c, number: day + 2 }; }
  const week = Math.floor(day / 7) + 2;
  return day % 7 === 6 && week <= 7 ? { label: weekLabel(week), title: dayTitle(week)!, number: week } : undefined;
}

/** 주 단위 판의 줄: 지난 평가 다음 주 ~ 다음 평가 주. day = 넘어간 날 */
export function weekStrip(day: number, checkpoints: NonNullable<Look['checkpoints']>): Cell[] {
  const i = checkpoints.findIndex((c) => c.day >= day);
  if (i < 0) return [];
  const end = checkpoints[i]!, cells: Cell[] = [];
  for (let from = i ? checkpoints[i - 1]!.day + 1 : 0; from <= end.day; from += 7) {
    cells.push({
      label: from + 6 >= end.day ? THEME_TEXT.ready[end.debut ? 'debut' : 'month'] : look.week.replace('{n}', String(Math.floor(from / 7) + 1)),
      state: from + 6 < day ? 'done' : from <= day ? 'now' : 'next',
    });
  }
  return cells;
}

/** 하루 단위 판의 줄: 넘어간 날이 든 주의 월~일 */
export function dayStrip(day: number, cal: Calendar): Cell[] {
  const start = weekStartOf(day, cal);
  return [...STAGE_TEXT.ui.weekday].map((label, i) => ({ label, state: start + i < day ? 'done' : start + i === day ? 'now' : 'next' }));
}

/** 그림 속 사람이 실제 멤버일 때(처음 네 명 팀)만 */
export const titleArt = (number: number, four: boolean): { src: string; y: number } | undefined =>
  four ? (look.art as Readonly<Record<string, { src: string; y: number }>>)[String(number).padStart(2, '0')] : undefined;

const fetched = new Map<string, HTMLImageElement>();
export function picture(src: string) {
  let img = fetched.get(src);
  if (!img) { img = new Image(); img.src = import.meta.env.BASE_URL + src; fetched.set(src, img); }
  return img;
}
/** 제목 화면이 뜨는 날(일요일 · 첫 주)에 그림을 미리 받아 둠 */
export function preloadTitleArt(day: number, weekly: boolean, four: boolean) {
  const chapter = chapterOf(day, weekly), art = chapter && titleArt(chapter.number, four);
  if (art && typeof Image !== 'undefined') picture(art.src);
}

/** 오른쪽의 인물 그림 → 보라 겹. 그림이 늦으면 어두운 바탕에서 서서히 나타남 */
function backdrop(art: ReturnType<typeof titleArt>) {
  const box = document.createElement('div');
  box.className = 'dt-back';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<i class="dt-tint"></i><i class="dt-wash"></i><i class="dt-shade"></i>';
  if (art) {
    const loaded = picture(art.src), img = loaded.cloneNode() as HTMLImageElement;
    img.className = 'dt-art';
    img.alt = '';
    img.style.objectPosition = `50% ${art.y}%`;
    if (loaded.complete && loaded.naturalWidth) img.classList.add('on');
    else { img.classList.add('late'); img.onload = () => img.classList.add('on'); }
    box.prepend(img);
  }
  return box;
}

function strip(cells: Cell[]) {
  const list = document.createElement('div');
  list.className = 'dt-strip';
  for (const c of cells) {
    const cell = document.createElement('span');
    cell.className = 'is-' + c.state;
    cell.append(document.createElement('i'), c.label);
    list.append(cell);
  }
  return list;
}

/** 하루 마치기 승인 뒤, 이전 화면이 완전히 가려진 시점에만 다음 날을 연다. */
export function turnPage(day: number, advance: () => void, weekly=false, { cal = DEFAULT, four = false, checkpoints = [] }: Look = {}) {
  if (active) return;
  const chapter = chapterOf(day, weekly);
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
  // 넘어간 날 = day + 1. 이번 칸의 흰 줄 = 오늘까지 지난 몫
  const line = strip(weekly ? weekStrip(day + 1, checkpoints) : dayStrip(day + 1, cal));
  line.style.setProperty('--fill', (weekly ? (weekday(day + 1, cal) + 1) / 7 : 1) * 100 + '%');
  skip.append(backdrop(titleArt(chapter.number, four)), label, title, line);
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
