// 있는 그림 목록(virtual:art, tools/art-plugin.mjs). 파일이 있는 것만 쓰고 없으면 대체 그림 — 404를 내지 않음. 화면 · DOM 없음.
import list from 'virtual:art';

const SET = new Set<string>(list);
/** public/ 기준 경로의 그림이 있는가. */
export const hasArt = (path: string): boolean => SET.has(path);
export const artList = (): string[] => list;
