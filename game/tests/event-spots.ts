// 배치 문서(04-scenario/event-layout.txt)에 적힌 자리. 관리자 페이지로 옮길 수 있는 장면은 시험도 이 문서를 기준으로 본다.
// @ts-ignore 글 그대로 읽기
import doc from '../../04-scenario/event-layout.txt?raw';
// @ts-ignore 문서 도구와 함께 쓰는 규칙
import { WEEKDAYS } from '../../04-scenario/event-layout-rules.mjs';

export interface Spot { id: string; day: number; slot: string }
export const spots: Spot[] = [];
let day = -1;
for (const row of (doc as string).split('\n')) {
  const head = /^\{(\d)주 (.)\}$/.exec(row), at = /^(아침|연습 전|낮|연습 끝|밤|조건|프롤로그|첫 출근|월말)(?: \d\d:\d\d)?::.* @([\w.-]+)/.exec(row);
  if (head) day = (Number(head[1]) - 1) * 7 + WEEKDAYS.indexOf(head[2]);
  else if (at) spots.push({ id: at[2]!, day, slot: at[1]! });
}
/** 그날 나올 장면. 묶음(준희 약속 등)은 첫 번째 id 하나로 적힌다 */
export const onDay = (d: number) => spots.filter((x) => x.day === d).map((x) => x.id);
export const dayOf = (id: string) => spots.find((x) => x.id === id)!.day;
