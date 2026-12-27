import { narrationName } from '../text/narration-name';
// 이야기 화면 「대본 로그」(DEC-150)의 순수 계산: 줄 종류 · 한 번 탭 분량 묶기 · 이름 줄 합치기 · 결과 줄 글 · 자동 넘김 시간.
// 화면 · 브라우저 API 없음 — 시험(tests/script-log.test.ts)이 직접 부른다.
import { REL_LABEL } from '../core/labels';
import type { VnLine, VnRel } from './vn-logic';

/** 감정 아이콘 8종(07-ideation/story-script-log §1 · §6). 그림은 EmoteIcon.tsx에서 직접 그림 */
export const EMOTES = ['sweat', 'question', 'heart', 'anger', 'surprise', 'music', 'dots', 'sparkle'] as const;
export type Emote = (typeof EMOTES)[number];
export const emoteOf = (l: { emote?: string } | undefined | null): Emote | null => (EMOTES as readonly string[]).includes(l?.emote ?? '') ? (l!.emote as Emote) : null;

export type LineKind = 'note' | 'inner' | 'say' | 'result';
/** 줄 종류: kind가 있으면 그대로, 없으면 who가 비면(또는 system) 지문 · 있으면 대사(옛 대본이 그대로 열림) */
export function lineKind(l: Pick<VnLine, 'who' | 'kind'>): LineKind {
  if (l.kind) return l.kind;
  return !l.who || l.who === 'system' ? 'note' : 'say';
}

/** 탭 한 번에 나오는 묶음: 결과 줄은 바로 앞 줄에 붙어 같이 나옴(앞 줄이 없는 결과 줄은 버림) */
export function groupSteps(lines: readonly VnLine[]): VnLine[][] {
  const out: VnLine[][] = [];
  for (const l of lines) {
    if (lineKind(l) === 'result') { out[out.length - 1]?.push(l); continue; }
    out.push([l]);
  }
  return out;
}

export type Row =
  | { t: 'marker'; text: string }
  | { t: 'note'; text: string; cur: boolean }
  | { t: 'inner'; text: string; cur: boolean }
  | { t: 'say'; who: string; name: string; text: string; me: boolean; phone: boolean; showName: boolean; cur: boolean }
  | { t: 'result'; text: string; cur: boolean };

export interface RowOpts { marker?: string; /** 결과 줄 보이기(설정) */ showResult: boolean; me: string; meName: string }

/** 결과 줄 글 「태건 · 신뢰도 +2」. 호감도 · 신뢰도 · 경계심만(숨김 값은 받지도 않음). 바뀐 게 없으면 빈 글 */
export function resultText(r: VnRel): string {
  const bits: string[] = [];
  for (const [k, label] of [['c', REL_LABEL.chemi], ['r', REL_LABEL.rapport], ['g', REL_LABEL.guard]] as const) {
    const n = r[k];
    if (n) bits.push(`${label} ${n > 0 ? `+${n}` : `${n}`}`);
  }
  return bits.length ? [r.name, ...bits].join(' · ') : '';
}

/** 장면 표지 글: 시계와 장면 제목을 이어 붙임. 제목에 이미 「DAY n」이 있으면 제목만 */
export function sceneMarker(clock: string | undefined, chapter: string | undefined): string {
  const c = (clock ?? '').trim(), t = (chapter ?? '').trim();
  if (!t) return c;
  if (!c) return t;
  const day = /^DAY \d+/.exec(c)?.[0];
  return day && t.startsWith(day) ? t : `${c} · ${t}`;
}

/** 지금까지 보인 묶음(steps[0..idx])을 화면 줄로. 같은 사람이 이어 말하면 이름 줄을 한 번만, 지문 · 서술 · 결과 줄이 끼면 다시 씀. 마지막 묶음만 cur(진하게), 나머지는 흐림 */
export function buildRows(steps: readonly (readonly VnLine[])[], idx: number, o: RowOpts): Row[] {
  const rows: Row[] = [];
  if (o.marker) rows.push({ t: 'marker', text: o.marker });
  let prev = '';
  const upto = Math.min(idx, steps.length - 1);
  for (let i = 0; i <= upto; i++) {
    const cur = i === upto;
    for (const l of steps[i]!) {
      const k = lineKind(l);
      if (k === 'say') {
        const me = l.who === o.me;
        rows.push({ t: 'say', who: l.who, name: me ? o.meName : l.name ?? '', text: l.text, me, phone: !!l.speakerphone, showName: prev !== l.who, cur });
        prev = l.who;
      } else if (k === 'result') {
        if (!o.showResult) continue;
        for (const r of l.rel ?? []) { const text = resultText(r); if (text) rows.push({ t: 'result', text, cur }); }
        const rest = (l.gauges ?? []).filter((x) => !(x.key in REL_LABEL));
        const more = [...new Set(rest.map((x) => x.who))].map((who) => { const mine = rest.filter((x) => x.who === who); return [mine[0]!.name, ...mine.map((x) => `${x.label} ${x.by > 0 ? '+' : ''}${x.by}`)].filter(Boolean).join(' · '); }).join('\n');
        const last = rows.at(-1); // 관계 밖의 지표는 앞 결과 아래 줄에 이어 적는다
        if (more) { if (l.rel?.length && last?.t === 'result') last.text += '\n' + more; else rows.push({ t: 'result', text: more, cur }); }
        prev = '';
      } else {
        const text = narrationName(l.text);
        rows.push(k === 'note' ? { t: 'note', text, cur } : { t: 'inner', text, cur });
        prev = '';
      }
    }
  }
  return rows;
}

/** 자동 넘김(⏵) 기다림(ms): 글자 수 × charMs + baseMs(기본 60 · 800, config scriptLog) */
export const autoDelay = (text: string, charMs: number, baseMs: number): number => [...text].length * charMs + baseMs;
/** ▶▶: 다음 선택지(= 이 장면 마지막 묶음)까지 */
export const skipTarget = (steps: readonly unknown[]): number => Math.max(0, steps.length - 1);
/** 카메라: 말하는 사람 쪽으로 살짝 — 1배 ~ max(최대 1.2배) */
export const camZoom = (on: boolean, max: number): number => (on ? Math.max(1, Math.min(1.2, max)) : 1);

export function sceneHeader(clock = '', chapter = ''): string[] {
  const week=/^WEEK (\d+)/.exec(chapter);
  if(week)return [week[0], chapter.split(' · ').slice(1).join(' · '), /\d{1,2}:\d{2}/.exec(clock)?.[0]??''].filter(Boolean);
  const day = /DAY\s*(\d+)/i.exec(clock + ' ' + chapter)?.[1];
  const time = /\d{1,2}:\d{2}/.exec(clock + ' ' + chapter)?.[0];
  const place = (chapter || clock).replace(/DAY\s*\d+/ig, '').replace(/\d{1,2}:\d{2}/g, '').replace(/^[\s·|]+|[\s·|]+$/g, '');
  return [day ? 'DAY ' + day.padStart(2, '0') : '', place, time ?? ''].filter(Boolean);
}

export function readingBlocks(rows: Row[]) {
  const blocks: {name: string; who: string; text: string; inner: boolean; note: boolean; results: string[]; phone: boolean}[] = [];
  for (const r of rows) {
    if (r.t === 'marker') continue;
    const prev = blocks[blocks.length - 1];
    if (r.t === 'result') { prev?.results.push(r.text); continue; }
    const inner = r.t === 'inner';
    const text = inner ? '(' + r.text + ')' : r.text;
    if (inner && prev?.inner) { prev.text += '\n' + text; continue; }
    blocks.push({name: inner ? '나' : r.t === 'say' ? r.name : '', who: r.t === 'say' ? r.who : '',
      text, inner, note: r.t === 'note', results: [], phone: r.t === 'say' && r.phone});
  }
  return blocks;
}
