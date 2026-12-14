// 클릭 → 효과음 지도(순수 · 화면 전용). 누른 자리의 가장 가까운 조상이 규칙에 맞으면 그 소리를 낸다. 맨 위 규칙이 먼저.
// 컴포넌트를 고치지 않고 이 한 곳에서 붙인다. 이미 play()를 부르는 곳은 sfx.ts가 겹침을 막는다(그 사이 소리가 났으면 건너뜀).
// 숨김 값과 무관: 클릭한 자리의 모양(클래스)만 본다.
import type { SfxName } from './sfx';

/** [선택자, 소리]. 첫 번째로 맞는 규칙만 쓴다. */
export const CLICK_RULES: ReadonlyArray<readonly [string, SfxName]> = [
  // 잠김: 눌러도 안 열리는 것(disabled 버튼은 click이 안 와서 sfx.ts의 pointerdown이 따로 맡음)
  ['[aria-disabled="true"], .locked, .lock, .tm-lock, .pu-locked, .task.lock', 'locked'],
  // 닫기 · 뒤로
  ['[aria-label*="닫기"], .hm-x, .hm-sheet-back, .lkc-x, .pf-x, .sl-close, .wc-dclose, .nb-x, .we-line > button[aria-label]', 'close'],
  ['.nb-back, .sh-back, .po-back, .pu-back, .pickback, .we-back, .a2-back, .sel-back, .k-back, button[aria-label="뒤로"]', 'back'],
  // 일정 · 카드
  ['button[aria-label="일정 빼기"]', 'slotRemove'],
  ['.wcard', 'cardFlip'],
  ['.oc-nav', 'cardFlip'],
  ['.wc-info', 'open'],
  // 큰 장면 넘어가기(하루 시작 · 연습 시작)
  ['.st-go, .start-go, .stw-go', 'whoosh'],
  // 비주얼노벨 조작(다음 줄 · 장면 끝 소리는 VnStage가 직접 냄)
  ['.vn-prev', 'back'],
  ['.vn-skip', 'whoosh'],
  ['.vn-log, .vn-book, .sl-leaf', 'open'],
  // 선택지: 이야기 큰 선택 > 일반 선택지
  ['.vn-choices button', 'choiceKey'],
  ['button.choice, .co-choice, .we-choice', 'choice'],
  // 결재 · 확정
  ['.po-btn.main, .tm-ok, .song-ok, .sel-confirm, .plan-accept, .life-ok, .ask-ok', 'stamp'],
  ['.sh-buy', 'coin'],
  // 탭 · 화면 옮김
  ['.mtabs button', 'page'],
  ['[role="tab"], .nb-tabs button, .wg-tabs button, .tabs button, .areas button', 'tap'],
  // 고르기(사람 · 접근 · 카드 · 후보)
  ['button[aria-pressed], .task, .nm-cand, .sel-pick', 'select'],
  // 시트 · 상세 열기
  ['.hm-res, .hm-note, .hm-brief, .hm-shop, .hm-hero, .me-entry, .me-area, .po-row, .lk-friend, .ft-skill, .nb-mcard', 'open'],
];

/** 글자까지 봐야 하는 규칙: [선택자, 글자 패턴, 소리]. CLICK_RULES보다 먼저 본다. */
export const TEXT_RULES: ReadonlyArray<readonly [string, RegExp, SfxName]> = [
  ['.wg-cta', /빼기/, 'slotRemove'],
  ['.wg-cta', /시간표에 넣기|일정 변경/, 'slotPut'],
  ['.wg-edit button, .st-box button', /일정 빼기/, 'slotRemove'],
];

/** 아무 규칙에도 안 맞는 일반 버튼 */
const FALLBACK = 'button, [role="button"], summary';

type Q = Pick<Element, 'closest'> & { textContent?: string | null };

/** 눌린 자리 → 소리(없으면 null). */
export function sfxForClick(target: Q | null | undefined): SfxName | null {
  try {
    if (!target || typeof target.closest !== 'function') return null;
    for (const [sel, re, name] of TEXT_RULES) {
      const el = target.closest(sel) as Q | null;
      if (el && re.test(el.textContent ?? '')) return name;
    }
    for (const [sel, name] of CLICK_RULES) if (target.closest(sel)) return name;
    return target.closest(FALLBACK) ? 'tap' : null;
  } catch { return null; }
}

/** 켜짐/꺼짐 스위치인가(체크박스 · role=switch) */
export const TOGGLE_SEL = 'input[type="checkbox"], [role="switch"]';

/** 스위치의 지금 상태에 따라 켬/끔 소리. 상태를 읽을 수 없으면 null. */
export function toggleSfx(target: Q | null | undefined): SfxName | null {
  try {
    const el = target?.closest?.(TOGGLE_SEL) as (Element & { checked?: boolean }) | null | undefined;
    if (!el) return null;
    const on = el.tagName === 'INPUT' ? !!el.checked : el.getAttribute('aria-checked') === 'true';
    return on ? 'toggleOn' : 'toggleOff';
  } catch { return null; }
}

/** 글 입력 칸인가(타자 소리 대상) */
export const TYPING_SEL = 'textarea, input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="button"]):not([type="submit"]):not([type="color"])';

/** 눌러도 안 되는 비활성 버튼이지만 「잠김」 소리를 내지 않을 곳(끝에 닿은 넘김 · 건너뛰기) */
export const LOCKED_QUIET_SEL = '.vn-skip, .wc-step, .oc-nav, .run-skip';
