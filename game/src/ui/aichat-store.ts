// AI 대화 신고 기록(DEC-148 ①, 자리): 이 기기 localStorage에만 쌓음. 서버로 보내지 않음(실제 신고 창구는 나중).
const KEY = 'debut-aichat-reports';
export interface AiReport { at: string; member: string; lineId: number; text: string }

const store = () => { try { return localStorage; } catch { return null; } };

export function readReports(): AiReport[] {
  try { const j = JSON.parse(store()?.getItem(KEY) ?? '[]'); return Array.isArray(j) ? j : []; } catch { return []; }
}
/** 신고 한 건을 남김(같은 줄 중복은 한 번만). 최근 50건만. */
export function addReport(r: AiReport): void {
  const all = readReports();
  if (all.some((x) => x.member === r.member && x.lineId === r.lineId)) return;
  all.push({ ...r, text: r.text.slice(0, 200) });
  try { store()?.setItem(KEY, JSON.stringify(all.slice(-50))); } catch { /* 저장 못 하는 환경이면 이번 창에서만 */ }
}
export const isReported = (member: string, lineId: number) => readReports().some((x) => x.member === member && x.lineId === lineId);
