// 「오늘의 멤버」(DEC-152 ⑥): 출석 대화권을 건네는 멤버 4명을 날짜로 돌아가며 고름. 보상 값은 건드리지 않음(wallet.ts · DEC-146).
// 난수 없이 날짜(로컬 YYYY-MM-DD)를 일 번호로 바꿔 나머지로 고름 → 같은 날 = 같은 멤버.
import rlJson from '../../data/return-loop.json';

interface Slot { text: string; _todo?: string }
const D = (rlJson as unknown as { attend: { members: string[]; lines: Record<string, Slot>; thanks: Record<string, Slot> } }).attend;
export const ATTEND_MEMBERS: string[] = D.members;

/** YYYY-MM-DD → 1970-01-01부터의 날 수(시간대와 무관). 모양이 틀리면 0. */
export function dayNumber(date: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return m ? Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000) : 0;
}

/** 그날의 멤버 id. */
export const attendMember = (date: string, ids: string[] = ATTEND_MEMBERS): string => ids[((dayNumber(date) % ids.length) + ids.length) % ids.length]!;

/** 멤버가 건네는 말 틀(자리글, {이름}은 화면이 채움). 받은 뒤 한마디(thanks)도 같은 멤버. */
export const attendLine = (id: string): string => D.lines[id]?.text ?? '';
export const attendThanks = (id: string): string => D.thanks[id]?.text ?? '';
