import type { Grade } from './reach';
export function closest(row: (number | number[] | null)[] | undefined, min: number): { grade: Grade; value: number; diff: number } | null;
