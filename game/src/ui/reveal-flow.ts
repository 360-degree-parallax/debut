import type { MonthReport } from '../core/model';
import { idolBadge } from '../core/idol';

export type Review = MonthReport['idol'][number];
export function reviewBadge(row:Review) {
  const {before,after}=row;
  const id=[after.main,after.sub,after.growth].find(key=>key && idolBadge(key) && !Object.values(before).includes(key));
  return id ? idolBadge(id) : undefined;
}
export function reviewQueue(report: MonthReport) {
  return report.idol.filter(row=>reviewBadge(row));
}
