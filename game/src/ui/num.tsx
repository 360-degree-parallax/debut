// 숫자 표시 한 곳(BX 타이포): 비교하는 값(돈 · 확률 · D-day · 개수)은 숫자만 IBM Plex Mono, 단위는 본문 글꼴로 작고 흐리게.
// 화면 표시 전용. 게임 값 계산 없음 · 숨은 값(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐 · CEO 성향)은 여기로 넘기지 않는다.
import './num.css';

const nf = (n: number) => n.toLocaleString('ko-KR');
/** 부호: 늘면 +, 줄면 U+2212 −. sign 없으면 음수에만 −. */
const signOf = (v: number, sign: boolean) => (v < 0 ? '−' : sign && v > 0 ? '+' : '');

/** 돈을 숫자 + 단위로 쪼갬(만원 미만 = 원 · 1만~10만 = 소수 한 자리 만원 · 10만 이상 = 정수 만원). 반올림 규칙은 core/ledger의 won과 같음. */
export function moneyParts(v: number, sign = false): { sign: string; num: string; unit: string } {
  const a = Math.abs(Math.round(v));
  const pre = signOf(v, sign);
  if (a < 10000) return { sign: pre, num: nf(a), unit: '원' };
  const man = a >= 100000 ? Math.round(a / 10000) : Math.round(a / 1000) / 10;
  return { sign: pre, num: nf(man), unit: '만원' };
}
/** 글자만 필요할 때(aria-label · title): 「−1,234만원」. */
export const money = (v: number, sign = false) => { const p = moneyParts(v, sign); return `${p.sign}${p.num}${p.unit}`; };

/** 숫자 + 작은 단위. 예: <Num value={42} unit="%" /> → 42% · <Num value={3} unit="명" /> */
export function Num({ value, unit, sign = false, text }: { value: number; unit?: string; sign?: boolean; text?: string }) {
  return (
    <span class="nm">
      <span class="num">{signOf(value, sign)}{text ?? nf(Math.abs(value))}</span>
      {unit && <small>{unit}</small>}
    </span>
  );
}
/** 돈: <Money v={-31000} sign /> → −3.1만원 */
export function Money({ v, sign = false }: { v: number; sign?: boolean }) {
  const p = moneyParts(v, sign);
  return <span class="nm"><span class="num">{p.sign}{p.num}</span><small>{p.unit}</small></span>;
}
/** 정산서 작은 금액(DEC-135): 0 < |금액| < 1만 원이면 「1만 원 미만」으로 묶음(부호 뜻은 유지: 「−1만 원 미만」). 표시 전용, 엔진 값은 그대로. pre = 앞에 붙일 부호(없으면 sign 규칙) */
export const SMALL_MONEY_TEXT = '1만 원 미만';
export function settleMoneyText(v: number, sign = false, pre?: string): string | null {
  const a = Math.abs(Math.round(v));
  if (a === 0 || a >= 10000) return null;
  return `${pre ?? signOf(v, sign)}${SMALL_MONEY_TEXT}`;
}
export function SettleMoney({ v, sign = false, pre }: { v: number; sign?: boolean; pre?: string }) {
  const t = settleMoneyText(v, sign, pre);
  if (t) return <span class="nm small-money">{t}</span>;
  return <>{pre}<Money v={pre === undefined ? v : Math.abs(v)} sign={pre === undefined && sign} /></>;
}
/** 확률 · 비율(정수 %). */
export const Pct = ({ v }: { v: number }) => <Num value={Math.round(v)} unit="%" />;
/** D-day: D-<b>12</b> */
export const DDay = ({ n }: { n: number }) => <span class="nm dd">D-<b class="num">{n}</b></span>;
/** 순위: <Rank n={3} /> → 3위 */
export const Rank = ({ n }: { n: number }) => <Num value={n} unit="위" />;
/** 분 → 시간 · 분: <Dur min={90} /> → 1시간 30분 */
export function Dur({ min }: { min: number }) {
  const h = Math.floor(min / 60), m = min % 60;
  if (h === 0) return <Num value={m} unit="분" />;
  return <><Num value={h} unit="시간" />{m ? <> <Num value={m} unit="분" /></> : null}</>;
}
/** 시각 「09:05」(하루 안 분 → HH:MM). */
export const Clock = ({ min }: { min: number }) => {
  const m = ((min % 1440) + 1440) % 1440;
  return <span class="nm"><span class="num">{String(Math.floor(m / 60)).padStart(2, '0')}:{String(m % 60).padStart(2, '0')}</span></span>;
};
/** 「DAY 3」 날짜(요일은 뒤에 따로). */
export const DayNo = ({ d }: { d: number }) => <span class="nm">DAY <span class="num">{d}</span></span>;

/** 잔고를 만원 단위로 짧게: 1,234만원 · +18만원 · +3.5만원 · 만원 아래는 원. */
export const fmtMan = (v: number, sign = false) => {
  const pre = sign && v > 0 ? '+' : '';
  const a = Math.abs(v);
  if (a < 10000) return `${pre}${Math.round(v).toLocaleString('ko-KR')}원`;
  const man = a >= 100000 ? Math.round(v / 10000) : Math.round(v / 1000) / 10;
  return `${pre}${man.toLocaleString('ko-KR')}만원`;
};
