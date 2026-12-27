import data from './reach.json';

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D';
type Week = (number | number[] | null)[];
const table: Record<string, Week[]> = data;

export const weekRow = (day:number, who:string, stat:string) => table[who+'.'+stat]?.[Math.floor(day/7)];

/** 주차별 관측값이 없는 경우만 편집자가 정한 대체값을 쓴다. */
export function reach(day: number, c: { who: string; stat: string; grade: Grade; fallback: number }): number {
  const row = weekRow(day,c.who,c.stat);
  const cell = row?.['SABCD'.indexOf(c.grade) + 1];
  return Array.isArray(cell) ? cell[0]! : c.fallback;
}
