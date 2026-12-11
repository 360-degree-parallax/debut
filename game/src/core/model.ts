// 도메인 모델. 화면 · 브라우저 API를 쓰지 않는다.
// 이름(한국어 표기)은 labels.ts에. 코드 id는 영어로 고정.

export const SAVE_VERSION = 1;

export type SkillId = 'vocal' | 'dance' | 'rap' | 'charm';
export const SKILLS: SkillId[] = ['vocal', 'dance', 'rap', 'charm'];

export type TemperId = 'talk' | 'grit' | 'swing' | 'stubborn'; // 말수 · 근성 · 기복 · 고집 (DEC-061)
export const TEMPERS: TemperId[] = ['talk', 'grit', 'swing', 'stubborn'];

export type SpeechId = 'formal' | 'direct' | 'express' | 'play'; // 격식 · 직설 · 표현 · 유희 (DEC-072)
export const SPEECHES: SpeechId[] = ['formal', 'direct', 'express', 'play'];

export type PotentialSize = '작음' | '보통' | '큼' | '아주 큼';

export interface Member {
  id: string;
  name: string;
  age: number | null; // 사실 데이터. 미정이면 null
  position: string | null;
  skills: Record<SkillId, number>; // 0~100
  potential: { size: PotentialSize; lean: SkillId[]; ceiling: Record<SkillId, number> }; // DEC-064
  sense: number; // 센스 0~100 (DEC-062)
  temper: Record<TemperId, number>; // 숨김
  speech: Record<SpeechId, number>; // 숨김
  state: { stamina: number; mental: number; motivation: number }; // 체력 · 멘탈 · 의욕 (DEC-052)
  heartEligible: boolean | null; // 하트 대상. null = 미정
}

export type MgrAxis = 'rapport' | 'chemi' | 'guard';
export type PairAxis = 'combi' | 'battle' | 'crack';
export type Axis = MgrAxis | 'heart' | PairAxis | 'loyal';

export interface MgrRel {
  rapport: number;
  chemi: number;
  guard: number;
  heart: number | null; // 비대상 · 미정이면 null (0이 아님)
  high: { rapport: boolean; chemi: boolean } | null; // 고저 이력(히스테리시스). null = 아직 판정 전
  lastContact: { rapport: number; chemi: number };
}

export interface PairRel {
  a: string;
  b: string;
  combi: number;
  battle: number;
  crack: number;
  high: { combi: boolean; battle: boolean } | null;
  lastContact: { combi: number; battle: number };
}

export type MemStatus = 'active' | 'unresolved' | 'resolved' | 'expired';
export interface Memory {
  id: string; // event_id + owner + tag
  eventId: string;
  owner: string; // 기억 주체(멤버 id)
  targets: string[]; // 'manager' | 멤버 id | 'company'
  targetType: 'manager' | 'pair' | 'company';
  tag: string;
  importance: 1 | 2 | 3 | 4;
  eventDay: number;
  learnedDay: number;
  status: MemStatus;
  resolvedDay: number | null;
}

export type TagId = 'reliance' | 'wariness' | 'soloRival' | 'nemesis'; // 정서적 의지 · 경계심 · 나홀로 라이벌 · 앙숙 (DEC-070)
export interface ActiveTag {
  tag: TagId;
  subject: string; // 멤버 id 또는 쌍 키
  target: string; // 'manager' 또는 상대 멤버 id
  since: number;
}

export interface RivalAct { from: string; to: string; day: number; eventId: string }

export type Phase = 'morning' | 'queue' | 'running' | 'night';
export type Mode = 'active' | 'offseason';

export interface TaskOrder {
  uid: string; // 큐 안에서 유일
  kind: TaskKind;
  members: string[];
}
export type TaskKind = 'schedule' | 'jointPractice' | 'mediation';

export type Channel = 'dm' | 'group' | 'system';
export interface Message {
  id: string; // 사건 id 기반(재추첨 없음)
  day: number;
  minute: number;
  channel: Channel;
  from: string; // 멤버 id | 'system'
  to: string; // 'manager' | 'group'
  text: string;
  read: boolean;
}

export interface LogEntry { day: number; minute: number; eventId: string; text: string }

export interface GameState {
  version: number;
  rng: number; // 시드 난수 상태
  day: number; // 0부터
  minute: number; // 0~1439
  mode: Mode;
  phase: Phase;
  manager: { name: string; energy: number; fame: number; comps: Record<string, number> };
  group: { name: string; popularity: number; fandom: number; opinion: number };
  company: { name: string; balance: number; tier: string; ceoStyle: string };
  members: Member[];
  rel: {
    mgr: Record<string, MgrRel>;
    pairs: Record<string, PairRel>; // 키 = pairKey(a,b)
    loyal: Record<string, number>;
  };
  memories: Memory[];
  tags: ActiveTag[];
  rivalry: RivalAct[];
  processed: string[]; // 처리한 사건 id
  queue: TaskOrder[];
  running: { order: TaskOrder; endsAt: number } | null;
  inbox: Message[];
  log: LogEntry[];
  textPicks: Record<string, { key: string; id: string }>; // 한줄평 선택 저장
  briefing: string[]; // 다음 아침 브리핑 줄(글 엔진이 채움)
  lastReal: number | null; // 마지막 실제 시각(ms). 창을 닫았다 열 때 따라잡기용 — 화면 층만 씀
}

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
