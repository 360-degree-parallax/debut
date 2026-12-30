// 도메인 모델. 화면 · 브라우저 API를 쓰지 않는다.
import type { ActivityState } from './activity';
// 이름(한국어 표기)은 labels.ts에. 코드 id는 영어로 고정.
import type { ChatState } from './chat-model';
import type { BondState } from './bonds';
import type { RaisingState } from './raising';
import type { NamingState } from './naming';
import type { LifeState } from './life';
import type { TeamState } from './team';
import type { SongState } from './song';
import type { AlumniState } from './alumni';
import type { FollowState } from './followup';
import type { SeungjaeState } from './seungjae';

export const SAVE_VERSION = 42; // 42: 옛 약속은 LINK로 물은 뒤에만 어긴 것으로 봄. 41: 첫 네 사람 판은 아무도 떠나지 않고 보충 캐스팅도 없음. 옛 판에 열려 있던 보충만 닫음(save.ts → team-care.ts settleTeam). // 37: 월요일 목표 카드(MissionWeek.cards) · 저녁 반응(StudioState.eve · wish · note) · 주간 결과(GameState.goalLog), 모두 선택 칸(DEC-338, 36판은 save.ts에서 번호만 올려 이어 씀). // 36: 멤버가 고른 연습(GameState.memberPractice, 선택 칸 — 35판은 save.ts에서 번호만 올려 이어 씀). // 35: 첫 네 주 직접 본 장면 · LINK 약속(GameState.seen, DEC-341, 선택 칸). // 34: 아침 세부(StudioState.detail · TaskOrder.share) · 회사가 잡은 칸(Job.company) · 매니저가 간 곳(GameState.visits), 모두 선택 칸(DEC-319 · 345, 33판은 save.ts에서 번호만 올려 이어 씀). // 33: 회사 거래를 4주(달)마다 닫아 저장(cashMonths · cashLabels · cashFrom, DEC-239, save.ts 32 → 33에서 남은 cashHistory의 지난 달을 닫음). // 32: 금요일 퇴근길(GameState.fridayBye, DEC-226, 선택 칸). // 31: 팀 기록 포스터(DEC-225, 사진첩 poster:*). 옛 저장에서 이미 넘은 단계는 창 없이 받은 것으로. // 30: 첫 주 배우기(GameState.lights, DEC-214) · 전화 답 카드(DEC-216), 모두 선택 칸(29판은 save.ts에서 번호만 올려 이어 씀). // 29: 받은 곳에서 끝냄(Incident.card · answeredAt, 결과 창 · 오늘의 정산 없앰, DEC-213, 저장 호환은 배포 전까지 풀어 둠). // 28: 둘이 연습 호흡(GameState.duoSync, DEC-210, 선택 칸). // 27: 월말 평가 화면 기록(EvalScene.month, DEC-205, 선택 칸). // 26: 하루 화면 상태 · 주말 방(GameState.dayFlow · weekendRoom, DEC-197 · 203, 저장 호환은 배포 전까지 풀어 둠). // 25: 음악방송 날 화면 상태 · 엔딩 기록 · 순위 점수(ActivityState.today · endings · WeekRank, DEC-204, 저장 호환은 배포 전까지 풀어 둠). // 24: 주말 첫 답과 재회 기록. // 23: 생활·방송국 장면과 공개 방송 기록.  22: 인기 눈금 제안 기록(HandState.milestones · HandCard.milestone, DEC-196) · 숏폼 촬영 표시(TaskOrder.shortform). // 21: LINK 생활 대화 · 공유와 반응. // 20: 확인 전 결과 창 · 주말 장면(pendingResult · pendingFees · pendingScene, 저장 호환은 배포 전까지 풀어 둠). 19: 실력 표시 기록 10,000점 환산. // 18: 공백기 주간 화면(GameState.week) 삭제 — 공백기도 하루 모드 주간표로 돈다(PR #237, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 17: 매니저 기력 폐지로 효과가 없어진 공백기 휴식 · 가족 행동, 스태프 채용, 업무 맡기기 삭제(2026-12-17, save.ts 16 → 17에서 옛 값 버림). 16: 주간 일정 A+B — 개인 연습 종목(GameState.practiceFocus) · 평일 자동 진행 기록(StudioState.runLog)(저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 15: 매니저 개인 기력 필드 제거(2026-12-17 사용자 확정, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 14: 후속 과제 엔진 선택 칸(앨범 프로듀싱 · 티저 · 앨범 컬렉션 · 콘서트 · 의상 · 개인 활동 · 매니저 커리어 · 시설, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 13: LINK 사진첩(GameState.gallery: 최초 획득 시점 · 하트, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 12: 쓸 곳 알림 기록(SignpostState.rich · spendDay, DEC-165 A3, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 11: 경계 상승 날(MgrRel.guardUpDay, DEC-164, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 10: 10: POST 제안 기록(GameState.post, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 9: 예약 공식 글 반응 보류 · 글 주인(FeedPost.sigId · lineIds · rx, FeedSignal.subjects, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 8: 프로필 기록 · 관계 단계(ChatProfile.history · stage, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 7: 톡 보상 · 관계 세 값 공개(DEC-138, GameState.talk · ChatLine kind result, 저장 호환은 배포 전까지 풀어 둠 — 옛 판 변환 없음). 6: LINK 채팅 선연락(DEC-084 · 086 · 088, GameState.chat). 3: 실력 7축(DEC-074). 4: 월말 노트북 + 창업 시작 흐름(DEC-076 · 077). 5: 데뷔조 셀렉(DEC-081, 끝의 데뷔조 고르기 없앰). 옛 판은 변환해서 이어 씀(save.ts)

// 실력 7축(DEC-074): 본업 보컬 · 댄스 · 래핑 / 현장력 장악 · 예능 / 스타성 매혹 · 소통
export type SkillId = 'vocal' | 'dance' | 'rap' | 'stage' | 'variety' | 'allure' | 'comm';
export const SKILLS: SkillId[] = ['vocal', 'dance', 'rap', 'stage', 'variety', 'allure', 'comm'];
export const CORE_SKILLS: SkillId[] = ['vocal', 'dance', 'rap'];
export const SKILL_GROUPS: { name: string; skills: SkillId[] }[] = [
  { name: '본업', skills: ['vocal', 'dance', 'rap'] },
  { name: '현장력', skills: ['stage', 'variety'] },
  { name: '스타성', skills: ['allure', 'comm'] },
];
/** 24인 씨앗(DEC-065)은 4칸(보 · 댄 · 랩 · 매력). */
export type SeedKey = 'vocal' | 'dance' | 'rap' | 'charm';

export type TemperId = 'talk' | 'grit' | 'swing' | 'stubborn'; // 말수 · 근성 · 기복 · 고집 (DEC-061)
export const TEMPERS: TemperId[] = ['talk', 'grit', 'swing', 'stubborn'];

export type SpeechId = 'formal' | 'direct' | 'express' | 'play'; // 격식 · 직설 · 표현 · 유희 (DEC-072)
export const SPEECHES: SpeechId[] = ['formal', 'direct', 'express', 'play'];

export type PotentialSize = '작음' | '보통' | '큼' | '아주 큼';

export interface Member {
  discovery?: import('./discovery').Discovery;
  weekendWish?: {until:number;action:'rest'|'comm'|'stage'};
  /** 실패 뒤 남은 부담과 회복 준비(recovery.ts). 저장 선택 칸 */
  recovery?: Partial<Record<import('./recovery').Domain,import('./recovery').Trace>>;
  broadcast?: { source:string; until:number; phase:'quiet'|'practice'|'talk'|'ready'|'overcome' };
  // 훈련 카드 추천 순위를 위한 값. 실력 상한과 분리.
  practiceTargets?: Record<SkillId,number>;
  progress?: import('./member-level').Progress;
  quote?: import('./member-level').Quote;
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

export interface MgrRel {
  rapport: number;
  chemi: number;
  guard: number;
  heart: number | null; // 비대상 · 미정이면 null (0이 아님)
  high: { rapport: boolean; chemi: boolean } | null; // 고저 이력(히스테리시스). null = 아직 판정 전
  lastContact: { rapport: number; chemi: number };
  /** 경계심이 마지막으로 오른 날(DEC-164 G1 · G5 「최근 경계를 올린 일」). 없으면 아직 없음 */
  guardUpDay?: number;
  /** 마지막으로 판정한 관계 단계(DEC-176, reclassify가 씀). 내려갈 때 여유를 두는 기준. 없으면 점수만으로 판정 */
  stage?: number;
  sharedDays?: number;
  sharedLast?: number;
  promisesKept?: number;
  personalGoal?: boolean;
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
  individual?: import('./free-time').FreePlan;
  /** DEC-235 일정 전에 따로 보는 30분(일정 칸 · 주간표에 들어가지 않음) */
  urgentHalf?: boolean;
  /** DEC-236 주말 보충 연습: 매니저 경험 없음 */
  noXp?: boolean;
  ending?: import('./ending').Prep;
  alongside?: Pick<TaskOrder,'task'|'approach'|'members'|'shortform'|'duoSync'|'share'>[];
  /** DEC-210 둘이 연습 · 듀엣 영상의 짝 표시(duo-practice.ts) */
  duoSync?: import('./duo-practice').DuoTag;
  /** DEC-319 아침에 한 명에게 집중한 개인 연습 반나절: lead = 집중한 멤버, rest = 나머지(rules weekDaily.focusShare) */
  share?: 'lead' | 'rest';
  /** DEC-196 주간 블록 「숏폼 촬영」으로 넣은 일. 성공하면 데뷔 전 인기가 조금 오름(rules weekBlocks.shortformPopularity). 다른 편집 길의 카메라 연습에는 없음 */
  shortform?: true;
  watch?: boolean;
  concurrent?: boolean; // 파생 결과. 시간과 자동 활동은 대표 주문에서 한 번만 처리
  uid: string; // 큐 안에서 유일
  task: string; // data/tasks.json id
  approach: string; // 접근 방식 id
  members: string[];
  /** 하루 카드 칸(DEC-078)으로 건 업무: 칸 시간으로 고정 · 어느 칸인지 · 어느 카드였는지 */
  minutes?: number;
  slot?: SlotId;
  card?: string;
}

export type Channel = 'dm' | 'group' | 'mail' | 'news' | 'system';
export interface Message {
  id: string; // 사건 id 기반(재추첨 없음)
  day: number;
  minute: number;
  channel: Channel;
  from: string; // 멤버 id | 'system'
  to: string; // 'manager' | 'group'
  text: string;
  read: boolean;
  incident?: string; // 선택지가 달린 연락이면 사건 uid
}

/** 판정 기록(DEC-073: 성공률 · 주사위를 보여 줌). */
export type Grade = 'great' | 'success' | 'fail' | 'botch';
export interface Roll {
  review?: string[];
  target: number; roll: number; grade: Grade; skill: string | null }

/** 화면에 보일 변화(관계 숫자는 넣지 않음). */
/** from = 바뀌기 전 값(멤버 실력만 — 실력은 보이는 값, DEC-100 P0-4 이전 → 이후). */
export interface Change { label: string; by: number; unit?: string; from?: number }

export interface ResultCard {
  work?: import('./work-receipt').WorkReceipt;
  id: string;
  day: number;
  minute: number;
  title: string;
  approach: string | null;
  text: string;
  roll: Roll | null;
  changes: Change[];
  relationNotes: string[];
  /** 사건에 답해 바뀐 공개 관계 값(결과 창의 관계 연출, DEC-195) */
  rel?: { id: string; c: number; r: number; g: number; from: number; to: number; was: string; now: string }[];
  /** 하루 칸(오전 · 오후)에 건 업무의 결과면 그 칸(DEC-100 밤 요약) */
  slot?: SlotId;
  /** 강한 연출(첫 방송 · 평가일 · 데뷔 무대 · 급한 일, today.ts runStrong) — 주사위를 길게 */
  strong?: boolean;
  /** DEC-120 ⑤ 이 칸에 붙은 조합 보너스(글 키만, raising.ts comboText) */
  combo?: { id: string; labelKey: string };
}

export interface Incident {
  taeSearch?: true;
  story?: import('./first-team-stories').Story;
  page8?:import('./free-eight').Thread8;
  uid: string; // 사건 id + 날짜 + 대상
  id: string; // data/incidents.json id
  members: string[];
  day: number;
  minute: number;
  deadline: number; // 절대 게임 분(day*1440+minute)
  blocking: boolean;
  status: 'open' | 'done' | 'expired';
  chosen: string | null;
  /** 결과 카드 id와 답한 시각(DEC-213: 받은 곳에 결과를 남김) */
  card?: string;
  answeredAt?: number;
  /** 기획 #371: 이 사건이 열린 촬영 제안(POST 건 ID). 선택 칸 */
  offer?: string;
}

/** 아이돌 유형(DEC-074). 프로필에 보이는 것은 profile만. id는 data/idol-types.json. */
export interface IdolProfile { main: string | null; sub: string | null; growth: string | null }
export interface IdolTrack {
  profile: IdolProfile;
  valid: string[]; // 지금 유지 중인 경쟁력 유형
  enter: Record<string, number>; // 연속 진입 월말 수
  miss: Record<string, number>; // 연속 유지 미달 월말 수
  challenge: { id: string; n: number } | null; // 같은 priority 교체 도전
  snaps: { day: number; skills: Record<SkillId, number> }[]; // 월말 실력 스냅샷(처음 포함)
  growDays: number[]; // 실력이 오른 날
  trainDays: number[]; // 연습한 날
  selfDays?: number[]; // 스스로 연습한 날(사건 selfTrain, 노력캐)
  acts?: IdolAct[]; // 실제 활동(현장 · 대외 · 여론 업무) 판정 기록 — 실전파 · 재발견 · 독기캐 · 관찰 문구
}
/** 활동 한 번: 날 · 등급 점수(대성공 3 · 성공 2 · 실패 1 · 대실패 0) · 그 판정의 기대 점수. */
export interface IdolAct { d: number; g: number; x: number }

/** 월말 노트북(con-05-opening §4). 엔진은 notebook.ts. 새 칸은 모두 선택(저장 4판, 3판도 그대로 읽힘). */
export type CeoStyle = '실리' | '인정' | '명분'; // DEC-058, 숨김
export type ReportLineKey = 'money' | 'people' | 'face'; // 돈 · 사람 · 체면(§15-1)
/** 이달 돈 흐름(분류별) + 달 시작 값. 월말 보고를 만들면 새로 시작. */
export interface Ledger {
  from: number; // 이 장부를 연 날
  out: Record<string, number>; // 분류 → 나간 돈(양수)
  in: Record<string, number>; // 분류 → 들어온 돈
  start: { balance: number; popularity: number; fandom: number; opinion: number };
}
export interface Deduction { id: string; label: string; amount: number; suspect: boolean; flagged: boolean; fixed: boolean }
/** 정산서 한 장(멤버 한 명). 손익 = 몫 − 공제 − 지난달까지 못 갚은 돈. */
export interface SettleSheet {
  member: string;
  revenue: number; // 이달 그룹 매출
  share: number; // 내 몫 × 배분
  deductions: Deduction[];
  carried: number; // 지난달까지 못 갚은 돈(양수)
  result: number; // 이번 달 손익(누적). 음수 = 다음 달로 넘어감
  paid: number; // 입금한 돈(흑자일 때)
  choice: 'fix' | 'cover' | null; // 바로잡기 · 덮기. 의심 항목이 안 보이면 null로 바로 끝남
  done: boolean;
  notes: string[]; // 멤버 반응(글)
}
export interface ReportLine { key: ReportLineKey; title: string; text: string; score: number }
export interface MonthReport {
  recap?: ReturnType<typeof import('./career-history').monthSnapshot>;
  month: number; // 1부터
  day: number;
  book: { out: Record<string, number>; in: Record<string, number>; start: number; end: number; days: number };
  sheets: SettleSheet[] | null; // 데뷔 전 null
  ceo: { lines: ReportLine[]; trustBy: number; question: string; reply: string };
  idol: { member: string; before: IdolProfile; after: IdolProfile; note: string | null }[];
  goals: { id: string; label: string; done: boolean; locked: boolean; fresh: boolean }[];
  notes: string[]; // 그 밖의 한 줄(덮은 공제가 들킴 등)
  closed: boolean;
  /** 결재 보고서(DEC-137, month-report.ts). 모두 선택 칸 — 옛 보고서에는 없음 */
  topics?: TopicCand[]; // 이달 꼭지 후보
  submit?: ReportSubmit; // 올린 보고서(대표 답: 도장 · 메모)
  carry?: ReportCarry; // 지난달 포장이 들통났나(숨김 판정 결과)
}
export type TopicKind = 'money' | 'practice' | 'member' | 'fan' | 'incident' | 'activity' | 'goal' | 'growth';
export type TopicTone = 'good' | 'flat' | 'bad';
export type ReportWay = 'plain' | 'spin'; // 있는 그대로 · 좋게 포장
export interface TopicCand { kind: TopicKind; tone: TopicTone; spinnable: boolean; fact: string | null }
export interface ReportPick { kind: TopicKind; way: ReportWay }
export type ReportStamp = 'ok' | 'hold' | 'no';
export interface ReportSubmit { picks: ReportPick[]; stamp: ReportStamp; memo: string; checked?: boolean }
export interface ReportCarry { found: TopicKind[] }
/** 멤버 손익(두 주머니 중 멤버 쪽, §15-2). pnl 음수 = 못 갚은 돈. fuse = 덮은 횟수(뇌관). */
export interface SettleTrack { pnl: number; months: number; minus: number; black: boolean; fuse: number }

export interface LogEntry { day: number; minute: number; eventId: string; text: string }

/** 업무 장부 한 줄(DEC-153 N3): 데이터 키 + 적은 날. 약속처럼 글이 그때그때 다르면 label. 끝낸 날이 없으면 아직 안 끝남 · 못 한 일은 다음 날로 넘어가며 벌칙 없음 */
export interface BookTodo { id: string; key: string; day: number; label?: string; doneDay?: number | null }
/** 관찰 노트 한 줄(DEC-153 N4): 데이터 키 + 알게 된 날. 글은 data/notebook-notes.json — 보고 들은 것만, 숨김 값은 안 적음 */
export interface BookNote { key: string; day: number }
/** 지난 장면 다시 읽기(DEC-153 N6): 본 장면 id + 본 날만 저장(글은 복사하지 않음) */
export interface BookSeen { id: string; day: number }
export interface BookState {
  reviews?: { day:number; member:string; topic:string; action:'ok'|'fix'|'block'|'expired'; photo?:'selfie'|'omit' }[];
  todos: BookTodo[]; notes: BookNote[]; seen: BookSeen[]
  /** DEC-352 수첩 메뉴: 한 번 나타난 것(new = 점, 눌러 보면 seen). 선택 칸 — 판 번호 그대로 */
  menus?: Partial<Record<'rel' | 'rec' | 'script', 'new' | 'seen'>>;
}

export interface GameState {
  schedule?: import('./schedule').Ledger;
  teamPolicy?: import('./recovery').Policy;
  broadcastPrepUntil?: number;
  exchange?: import('./exchange').ExchangeBook;
  formerLevels?: Record<string,{skills:Member['skills'];progress:import('./member-level').Progress}>;
  teamOps?:import('./life/shared').Book;
  filmBook?:import('./free-eight').FilmBook;
  /** F0~F5 팬 관찰 기록(선택 칸, 없으면 빈 기록). core/fan-watch.ts */
  fanWatch?: FanWatch;
  afterBroadcast?: import('./after-broadcast').AfterBroadcast;
  weekendStories?: Record<string,{choice:0|1;day:number;again?:number}>;
  pendingScene?: { stage?:'intro'|'response'|'again'; kind: 'weekend'; id: string; day: number; hint: string; result: string };
  series?: import('./series').SeriesState;
  /** 앨범 프로듀싱(08, album-producing.ts): 컴백 번호 → 트랙 · 파트 몫 · 잠금. 선택 칸. */
  producing?: Record<string, import('./album-producing').AlbumProduction>;
  /** 컴백 티저 일정(09, teaser-plan.ts): 컴백 번호 → 단계 날짜. 선택 칸. */
  teasers?: Record<string, import('./teaser-plan').TeaserPlan>;
  /** 앨범 컬렉션(24, album-shelf.ts): 컴백 결산마다 기록, 개수 제한 없음. 선택 칸. */
  albumShelf?: import('./album-shelf').AlbumEntry[];
  endingRecords?: import('./ending').EndingRecord[];
  annual?: import('./career-history').Annual;
  /** 13 콘서트 · 팬미팅: 짜는 중인 계획 + 끝난 공연 기록(concert.ts ensureConcert). 선택 칸 */
  concert?: import('./concert').ConcertState;
  /** 26 의상 컬렉션: 착용 기록(costumes.ts ensureCostumes). 선택 칸 */
  costumes?: import('./costumes').CostumeState;
  /** DEC-234: 멤버마다 입힌 옷(없으면 처음 옷). 가진 옷은 본 이야기에서 계산(core/wardrobe.ts) */
  wardrobe?: Record<string, import('./wardrobe').OutfitId>;
  /** DEC-234: 의상 화면에서 이미 본 새 옷("멤버:옷") */
  wardrobeSeen?: string[];
  /** 컬렉션 판(DEC-229, record-shop.ts): 새 판 움직임을 본 앨범 · 오른 테두리. 선택 칸 */
  recordShop?: import('./record-shop').ShopState;
  /** 27 트로피 보관(trophies.ts syncTrophies). 선택 칸 — 옛 저장은 없어도 기록에서 읽어 복원 */
  trophies?: import('./trophies').TrophyState;
  groupLevel?: import('./group-level').LevelState;
  duo?: import('./duo').DuoEntry[];
  firstTakes?: Record<string, import('./first-takes').FirstTakes>;
  firstWeek08?: import('./first-week08').FirstWeek08;
  version: number;
  rng: number; // 시드 난수 상태
  day: number; // 0부터
  minute: number; // 0~1439
  mode: Mode;
  phase: Phase;
  manager: {
    age: number; // 극중 나이
    name: string;
    fame: number; // 명성 (DEC-051)
    xp: Record<string, number>; // 세부 기술 15 경험치 → 단계 0~3 (가안, manager-company §9-3)
    apt: Record<string, number>; // 자질 머리 · 말발 · 감성 · 배짱 0~100 (가안, §10-2)
    conscience: number; // 양심 0~100, 숨김 (가안, §10-2)
    gender?: ManagerGender | null; // DEC-045: 플레이어가 고름. 빠른 시작(시험 멤버)은 null
  };
  group: { name: string; popularity: number; fandom: number; opinion: number };
  encoreOpen?: boolean;
  oneSong?: import('./one-song').Bookmark;
  /** DEC-222 마무리 화면에서 어디까지 봤는지(선택 칸). */
  finale?: import('./finale').FinaleState;
  /** 끝낸 일의 기록(여섯 분야의 실적 · 사건 기록). 없으면 아직 적은 것이 없음 */
  path?: import('./path').PathState;
  /** 팀 밖에서 만난 사람. 팀 명단과 따로 둔다 */
  outside?: Record<string, import('./outside').Outsider>;
  weeklyRecord?: import("./weekly-record").WeeklyRecord;
  company: {
    name: string; balance: number; trust: number; tier: string; ceoStyle: string; // 잔고(DEC-058) · 신임(이름 가안, C1)
    /** 데뷔한 날(DEC-077). 데뷔 전 = null. 빠른 시작(시험 멤버)은 0(이미 데뷔한 팀으로 봄). 월말 노트북도 이 이름을 씀 */
    debutDay?: number | null;
  };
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
  running: { order: TaskOrder; startedAt: number; endsAt: number } | null;
  incidents: Incident[];
  taeFollow?: { choice: 'phone' | 'together' | 'leave'; due: number; seen: boolean };
  idol: Record<string, IdolTrack>; // 멤버 id → 유형 추적
  cooldown: Record<string, number>; // 사건 id:대상 → 다시 열릴 수 있는 날
  results: ResultCard[];
  checkpoint: { day: number; name: string; done: boolean; result: string | null };
  inbox: Message[];
  log: LogEntry[];
  textPicks: Record<string, { key: string; id: string }>; // 한줄평 선택 저장
  briefing: string[]; // 다음 아침 브리핑 줄(글 엔진이 채움)
  lastReal: number | null; // 마지막 실제 시각(ms). 창을 닫았다 열 때 따라잡기용 — 화면 층만 씀
  // ── 월말 노트북(저장 4판, 모두 선택) ──
  ledger?: Ledger;
  growthMarks?: import("./team-growth").GrowthMark[];
  audience?: { days: import("./audience").AudienceDay[]; authors: string[] };
  dailyCash?: { day: number; entries: { label: string; by: number }[] };
  cashHistory?: {day:number;label:string;by:number}[];
  /** DEC-239 닫힌 달(28일)과 그 분류 이름표. 최근 4주는 cashHistory */
  cashMonths?: import('./ledger').CashMonth[];
  cashLabels?: string[];
  /** 거래 기록이 빠짐없이 시작된 날. 없거나 0 = 처음부터(옛 저장만 0보다 큼) */
  cashFrom?: number;
  /** DEC-197 하루 화면 상태(core/day-flow.ts) */
  dayFlow?: import('./day-flow').DayFlow;
  /** DEC-226 금요일 퇴근길(core/friday-bye.ts) */
  fridayBye?: import('./friday-bye').FridayByeState;
  weekendRoom?: import('./weekend-room').WeekendRoomState;
  savedWorkShots?: string[];
  reports?: MonthReport[]; // 최근 몇 달만
  settle?: Record<string, SettleTrack>;
  goals?: Record<string, number>; // 목표 id → 처음 이룬 날
  /** 창업 시작 흐름(opening.ts). 빠른 시작 · 옛 저장은 null */
  opening?: OpeningState | null;
  /** 안 뽑은 후보 · 데뷔조에서 빠진 연습생 = 다른 회사로 간 사람(데뷔 뒤 라이벌 기사용, 지금은 저장만) */
  otherCompany?: OtherTrainee[];
  /** 이 판의 달력. 없으면 fixture 달력. 창업 판은 데뷔 때 정함 */
  calendar?: { comebacks: number[]; day0Weekday: number; prepStart?: Record<string, number> } | null;
  /** 하루 업무 카드 손패(DEC-078). 없으면 처음 쓸 때 만듦 */
  studio?: import("./studio").StudioState;
  /** 주간 일정 A+B: 멤버 id → 개인 연습 종목(보컬 · 댄스 · 랩 · 매력). 바꿀 때까지 유지. 없으면 rules weekBlocks.defaultFocus */
  practiceFocus?: Record<string, import("./week-blocks").Focus>;
  /** 날마다 매니저가 있던 한 곳(#367, morning-detail.ts). 약속 · 직접 본 장면이 읽는다 */
  visits?: import('./morning-detail').Visit[];
  /** 첫 네 주 직접 본 장면 · LINK 방문 약속(DEC-341, core/seen.ts). 옛 저장에는 없고 지난 날을 소급하지 않음 */
  seen?: import('./seen').SeenState;
  /** 주간 목표 결과(금요일에 한 번, week-theme.ts, DEC-338) */
  goalLog?: import('./week-theme').GoalLog[];
  /** 이벤트 툴로 만든 지표 · 본 이벤트와 고른 답 · 읽는 중인 새 이벤트(stat · story-mark · event-run). 선택 칸, 옛 저장에는 없음 */
  story?: { rng: number; vars: Record<string, number>; seen: Record<string, number>; runs: Record<string, import('./event-run').Run>; due: string[]; /** 겹쳐서 미룬 장면. 조건이 다시 틀려져도 잃지 않는다 */ held?: string[] };
  /** 끝낸 연습 기록과 멤버가 고른 연습(T1, member-practice.ts) */
  memberPractice?: import('./member-practice').MemberPractice;
  /** DEC-210 짝별 호흡(공개 값, 키 = pairKey). 숨김 콤비와 다른 값 */
  duoSync?: Record<string, import("./duo-practice").DuoSync>;
  /** 공백기 멤버 프로듀싱(PR #238): 씨앗 · 작업 · 발매한 멤버 곡. 선택 칸 — 없으면 아직 없음 */
  four?: import('./four-stories').FourStories;
  six?: import('./six-stories').SixStories;
  memberWorks?: import('./member-work').MemberWorkState;
  hand?: HandState | null;
  /** DEC-235 들어준 급한 일: 일정 칸에 넣지 않고 day의 일정 전에 30분. done = 처리함(그날 화면의 한 줄용). 선택 칸 */
  urgentBooked?: UrgentBooking[];
  /** 회사 운영(company.ts): 월 손익 연속 · 구조조정 · 대출 · 승급 제안. 없으면 처음 쓸 때 만듦(저장 4판 선택 칸) */
  ops?: CompanyOps;
  /** SNS · 팬 반응(DEC-087, feed.ts). 없으면 처음 쓸 때 만듦(선택 칸 — 저장 판 번호를 올리지 않음) */
  feed?: FeedState | null;
  /** POST(메일) 제안 기록(선택 칸): 제안 한 건(카드 uid)마다 읽음 · 회신 이력 · 상태. 엔진은 post-state.ts · post.ts */
  post?: PostState | null;
  /** LINK 채팅 선연락(chat.ts, 저장 6판). null이면 처음 쓸 때 만듦 */
  chat?: ChatState | null;
  /** LINK 사진첩: 장면 id → 최초 획득 게임 시점(절대 분) · 하트. 그림 정의는 ui/gallery-defs.ts, 목록은 얻은 것만(이 칸에서 도출 가능한 건 따로 저장 안 함). */
  gallery?: Record<string, { at: number; heart: boolean }>;
  /** DEC-247 HOME 앞에 설 멤버(고른 사람). 없으면 자동. */
  homeFront?: string;
  /** 첫 주 배우기(first-week-lights.ts, DEC-214): 켜진 사람 · 본 날 · 보상. 선택 칸 */
  lights?: import('./first-week-lights').LightsState;
  /** 매니저를 사적으로 부르는 말(호칭)과 반말 허용을 멤버마다 따로 기억(PR #33). 없으면 기본(매니저님 · 해요체). 호감도에 영향 없음 */
  addr?: Record<string, import('../text/link-voice').AddrPref>;
  /** 활동기 순환(DEC-085, activity.ts). 없으면 데뷔 뒤 처음 쓸 때 만듦(저장 5판 선택 칸) */
  activity?: ActivityState | null;
  /** 관계 장면 B01~B18(bond-scenes.ts): 본 장면 · 지금 띄울 장면 · B16 음료 · B17/B18 줄기 단계(선택 칸 — 판 번호 그대로) */
  bondScenes?: import('./bond-scenes').BondSceneState | null;
  /** 멤버 프로필 놀이(DEC-092, bonds.ts): 알아낸 좋아함 · 싫어함 · 생일 챙긴 해 · 선물 기록(선택 칸 — 판 번호 그대로) */
  bonds?: BondState | null;
  /** 회사명 · 그룹명 짓기(DEC-091, naming.ts)(선택 칸 — 판 번호 그대로) */
  naming?: NamingState | null;
  /** 탈퇴 · 기사 대응 · 연례 행사(DEC-093, life.ts). 없으면 처음 쓸 때 만듦(저장 6판 선택 칸) */
  life?: LifeState | null;
  /** 팀 역할 · 콘셉트 회의(DEC-095, team.ts · concept.ts). 데뷔 역할 회의 전엔 없음(선택 칸 — 판 번호 그대로 6) */
  team?: TeamState | null;
  /** 떠난 멤버 근황(DEC-098, alumni.ts): 떠난 사람 · 숨은 갈 길 · 소식 날짜. 없으면 처음 떠날 때 만듦(선택 칸 — 판 번호 그대로 6) */
  alumni?: AlumniState | null;
  /** 결과 후속 기록(P0-3, followup.ts): 업무 결과 → 사내 기록 · LINK 톡 · 다음 아침 대응 카드. 없으면 처음 기록할 때 만듦(선택 칸 — 판 번호 그대로 6) */
  followups?: FollowState | null;
  /** DEC-120 ④ 익숙함 · ⑤ 조합 오전 기록 · ⑥ 주간 요청(raising.ts). 없으면 처음 쓸 때 만듦(선택 칸 — 판 번호 그대로 6, 옛 저장은 빈 값으로 읽음) */
  raising?: RaisingState | null;
  /** 표승재(T01) 확정 이벤트 기록(seungjae.ts): 본 이벤트 · 고른 답 · 후속 · 알림. 없으면 처음 쓸 때 만듦(선택 칸 — 판 번호 그대로 6, 옛 저장은 없는 채로 읽음) */
  seungjae?: SeungjaeState | null;
  /** LINK 관계 사건 · 전화 · 개인톡 진행 기록(link-events.ts, Codex LINK 대본). 없으면 처음 쓸 때 만듦(선택 칸 — 판 번호 그대로 6, 옛 저장은 없는 채로 읽음) */
  link?: import('./link-events').LinkState | null;
  /** DEC-138 톡 보상 기록(하루 경험 한도 · 지급 기록 · 멤버별 최근 행동). 옛 저장은 없음 → 처음 쓸 때 만듦 */
  talk?: import('./talk').TalkState | null;
  /** DEC-153 매니저 수첩 기록(업무 장부 · 관찰 노트 · 다시 읽기). 없으면 처음 쓸 때 만듦(선택 칸 — 저장 호환은 배포 전까지 풀어 둠, 옛 저장은 빈 값으로 읽음) */
  book?: BookState | null;
  /** U7 관계 지도: 이번 주 시작 때의 공개 값(호감도 · 신뢰도 · 경계심 · 단계 이름만). 없으면 처음 쓸 때 만듦(선택 칸 — 판 번호 그대로, 옛 저장은 없는 채로 읽음) */
  relSnap?: import('./relsnap').RelSnap | null;
  /** 데뷔곡 제작(song.ts): 고른 데모 · 편곡 · 파트 · 공개 기록. 없으면 현행 흐름(선택 칸 — 판 번호 그대로 6) */
  song?: SongState | null;
  /** DEC-128 돈 압박 · 멤버 지루함 기록(pressure.ts). 없으면 처음 쓸 때 만듦(선택 칸 — 판 번호 그대로 6, 옛 저장은 없는 채로 읽음) */
  pressure?: PressureState | null;
  /** DEC-129 ③ 인지도 문 · 단골 등급 기록(recognition-state.ts). 없으면 지금 인기에서 읽음(선택 칸 — 판 번호 그대로 6, 옛 저장은 없는 채로 읽음) */
  recog?: RecogState | null;
  /** DEC-129 ④ 숙소 단계 · 유지비 기록(dorm-state.ts). 없으면 단계 0(선택 칸 — 판 번호 그대로 6, 옛 저장은 없는 채로 읽음) */
  dorm?: DormState | null;
  /** DEC-129 ④ 팬 이벤트 기록(dorm.ts). 없으면 처음 열 때 만듦(선택 칸 — 판 번호 그대로 6, 옛 저장은 없는 채로 읽음) */
  fanEv?: FanEventState | null;
  /** DEC-131 목표 미리 알기 기록(signpost.ts): 인기 기록 · 예보 ↓ 이어진 날 · 모의 평가 · 큰 예산 저금 · 튜토리얼 홍보. 없으면 처음 쓸 때 만듦(선택 칸 — 판 번호 그대로 6, 옛 저장은 없는 채로 읽음) */
  signpost?: SignpostState | null;
  /** 11 개인 활동 판정층(solo-career.ts): 화보 횟수 · 잡힌 개인 일 · 멤버별 노출 · 팀 부담. 광고 · 드라마 횟수는 processed에서 읽음(선택 칸 — 판 번호 그대로) */
  soloCareer?: import('./solo-career').SoloState;
  /** 14 매니저 커리어(manager-career.ts): 자리 · 월급 · 영향력 · 맡긴 일 · 이력(선택 칸 — 판 번호 그대로) */
  career?: import('./manager-career').CareerState;
  /** 15 회사 시설(company-growth.ts): 산 시설 · 유지비(선택 칸 — 판 번호 그대로) */
  facilities?: import('./company-growth').Facility[];
}

/**
 * DEC-131: pop = 밤마다 남기는 인기 기록(최근 며칠만) · down = 예보가 「이대로면 못 닿음」인 날이 이어진 수 · ceoDay = 대표 알림을 보낸 마지막 날 ·
 * mock = 모의 평가(키 = 평가 차례 번호, 연장하면 다음 번호): 평가 날 · 두 기준 통과 여부 · 본 날(본 뒤 평가 날까지 주간표가 모자란 쪽 목표를 강조, A1) ·
 * bigTold = 대표가 「다음엔 크게」를 말한 날(이때부터 저금 막대) · bigFull = 막대가 처음 찬 때 대표 말을 했나 · bigDone = 크게가 결재된 뒤(막대 숨김).
 */
export interface SignpostState {
  pop: { d: number; v: number }[]; down: number; ceoDay?: number;
  mock: Record<string, { day: number; avg: boolean; pop: boolean; seen?: number }>;
  bigTold?: number; bigFull?: boolean; bigDone?: boolean;
  /** DEC-165 A3: 잔고가 고정비 N달치를 넘은 날이 이어진 수 · 쓸 곳 알림을 낸 마지막 날 */
  rich?: number; spendDay?: number;
}

/** 품의 결과 · 이벤트 결과의 마지막 글(대표 줄 + 이유 줄). 숫자 없음. */
export interface SpendSay { day: number; lines: string[] }
/** DEC-129 ④: 숙소 단계 · 올린 날 · 결과 판정 여부 · 유지비 낸 횟수 · 내려간 횟수 · 올린 횟수 · 품의 보류가 풀리는 날 · 대표 LINK를 보낼 알림 */
export interface DormState { level: number; since: number; judged: boolean; paid: number; drops: number; ups: number; held: Record<string, number>; notice: 'drop' | null; say: SpendSay | null; dev?: boolean }
/** DEC-129 ④: 이벤트별 마지막으로 연 날 · 연 횟수 · 보류가 풀리는 날 · 잘됨 / 망함 횟수 · 마지막 글 */
export interface FanEventState { last: Record<string, number>; count: Record<string, number>; held: Record<string, number>; good: number; bad: number; say: SpendSay | null }

/** DEC-129 ③: 한 번 연 가장 높은 단계 번호 · 업무별 성공 횟수(단골 등급) · 단계가 처음 열린 날 */
export interface RecogState { best: number; clients: Record<string, number>; doors: Record<string, number> }

/** DEC-128: 마이너스 잔고 밤 수 · 경고 · 둘째 단계 여부 · 멤버별 연습만 한 날 수 · 불만 톡을 보낸 날 */
export interface PressureState { debtDays: number; warned: boolean; limited: boolean; bored: Record<string, number>; told: Record<string, number> }

/** 회사 운영 기록(company.ts). 숫자는 화면에 장부로만 보임 · 대표 성향은 여기 없음. */
export interface CompanyMonth { month: number; day: number; income: Record<string, number>; spend: Record<string, number>; net: number; tier: string; opinion: number }
export type CompanyOffer = { kind: 'tier'; to: string } | { kind: 'restructure' } | { kind: 'invest' };
export interface CompanyOps {
  plus: number; // 회사 월 손익 연속 플러스 달
  bestPlus: number;
  minus: number; // 월말 잔고 마이너스 연속 달
  offer: CompanyOffer | null;
  cuts: Record<string, number>; // 구조조정: 고정비 분류 → 배율
  loan: { perMonth: number; left: number } | null;
  invested: boolean;
  lastBreak: number | null; // 멤버가 마지막으로 무너진 날
  history: CompanyMonth[];
}

export type ManagerGender = 'f' | 'm';

/** 하루 업무 카드(DEC-078, con-05-task-cards). 엔진은 hand.ts. 저장 4판에 선택 칸으로 붙음(옛 4판도 그대로 읽힘). */
export type SlotId = 'am' | 'pm' | 'eve';
export type CardKind = 'urgent' | 'grow' | 'chance';
/** 카드 종류 6(DEC-101). 분류 라벨일 뿐 새 능력치 아님. 저장하지 않고 업무 id로 찾음(hand.ts catOf). */
export type CardCat = 'training' | 'producing' | 'schedule' | 'care' | 'connect' | 'management';
export interface HandCard {
  uid: string;
  kind: CardKind;
  task: string; // data/tasks.json id
  approach: string | null; // 카드가 권하는 방식(없으면 처음 열린 방식)
  members: string[];
  reason: string; // 왜 지금인지 한 줄(숫자 없음)
  need: string | null; // 급한 일이면 data/hand.json urgent id
  day: number; // 들어온 날
  /** DEC-196 인기 눈금을 처음 넘겨 들어온 제안: 꽉 참 · 다시 뽑기에서 밀지 않음 */
  milestone?: true;
  expires: number; // 이 날까지 쓸 수 있음
  /** 결과 후속 대응 카드면 그 결과 기록 id(followup.ts, 선택 칸) */
  follow?: string;
  /** 카드 겉의 상황 제목(DEC-101). 옛 카드에는 없음 → 업무 이름으로 보임(선택 칸) */
  title?: string;
  /** 데뷔곡 수정안 리허설 카드(DEC-125, song.ts): 다시 뽑기 · 꽉 참으로 안 밀림(선택 칸) */
  song?: boolean;
  /** 기획 #371: 제작팀 id. 카드가 처음 만들어질 때만 붙음(선택 칸) */
  partner?: string;
}
/** 칸에 넣은 것: 손패 카드 · 연습 맡기기 · 쉬게 하기(방식 dorm | one | out) · 직접 일정 잡기의 기본 프로그램(DEC-101). */
export type SlotPick =
  | { type: 'card'; card: string; approach: string | null }
  | { type: 'practice' }
  | { type: 'rest'; approach: 'dorm' | 'one' | 'out'; member: string | null }
  /** 직접 일정 잡기(DEC-101): 기본 프로그램 id(rules hand.programs) · 업무 · 방식 · 대상. 연습 · 쉬게 하기는 위의 두 모양으로 둠 */
  | { type: 'program'; id: string; task: string; approach: string | null; members: string[] }
  /** 활동기 고정 일정(activity.ts)이 잠근 칸. 방식(출퇴근길 · 대면/영상통화 등)만 바꿀 수 있음 */
  | { type: 'fixed'; task: string; approach: string; members: string[]; time: string; label: string; /** DEC-119: 특별 훈련 주간이 잠근 칸(선택 칸) */ drill?: true };
export interface UrgentBooking {
  card: HandCard;
  approach: string;
  day: number;
  done?: boolean;
}
export interface HandState {
  day: number; // 마지막으로 카드를 받은 날
  seq: number;
  cards: HandCard[];
  /** DEC-196 이미 제안을 받은 인기 눈금(rules weekBlocks.milestones의 at). 못 넣고 지나가도 다시 주지 않음 */
  milestones?: number[];
  rerolls: number; // 오늘 쓴 다시 뽑기
  slots: Record<'am'|'pm', SlotPick | null> & {eve?: SlotPick|null};
  played: Partial<Record<SlotId, HandCard>>; // 오늘 칸에 걸어 손패에서 뺀 카드(사건이 칸을 쓰면 되돌림)
}

/** 캐스팅 길(DEC-077): 길거리 · 오디션 · 방출 연습생. */
export type CastRoute = 'street' | 'audition' | 'released';
export const CAST_ROUTES: CastRoute[] = ['street', 'audition', 'released'];

/** 후보 카드 하나. member는 숨김 값까지 다 뽑아 둔 것 — 화면은 공개 함수(opening.ts candidateView)만 씀. */
export interface Candidate {
  member: Member;
  route: CastRoute;
  day: number;
  /** 포텐 범위 창의 위치(0~1, 실력마다). 새로고침해도 같은 범위가 보이게 저장 */
  win: Record<SkillId, number>;
  /** 보충 후보 면접 답(셀렉과 같은 규칙, 길마다 몇 번만). 없으면 아직 안 물음 — 옛 저장도 그대로 읽힘 */
  asked?: { q: string; text: string }[];
}

export interface OtherTrainee {
  id: string;
  name: string;
  route: CastRoute | null; // 데뷔조에서 빠진 연습생이면 들어온 길
  day: number;
  why: '거절' | '놓침' | '데뷔조 탈락' | '셀렉 탈락';
}

/** 창업 흐름 단계: 프롤로그 → 데뷔조 셀렉(DEC-081) → 연습생기 → 데뷔(done). 옛 'debutPick'은 저장 5판에서 없앰. */
export type OpeningStage = 'prologue' | 'select' | 'play' | 'done';

/** 셀렉 후보(DEC-081). member는 숨김 값까지 다 뽑아 둔 것 — 화면은 opening.ts selectView만 씀. */
export interface SelectCand {
  member: Member;
  face: number; // 도트 얼굴 시드(가안)
  /** 면접 답의 어긋남(−1~1, 기질 · 화법 · 본업 축마다). 저장해 두어 새로고침해도 같은 답 */
  tilt: Record<string, number>;
  /** 첫인상 단어의 어긋남(−1~1) */
  tiltW: Record<string, number>;
}
export interface SelectState {
  cands: SelectCand[];
  picked: string[]; // 데뷔조로 고른 후보 id(최대 5)
  asked: { cand: string; q: string; text: string }[]; // 쓴 질문권과 받은 답(글)
  left: number; // 남은 질문권
}

/** 7일째 대표 첫 주 보고(노트북 미니). 숫자는 횟수만, 상태는 말로, 신임 변화는 글로. */
export interface WeekReport {
  day: number;
  counts: { practice: number; rest: number; cards: number };
  states: { member: string; word: string }[];
  ceo: string;
  mood: 'up' | 'flat' | 'down';
  trustBy: number; // 숨김(화면은 mood 글만)
  closed: boolean;
  /** 셀렉 때 적어 둔 공개 실력 → 보고 날 실력(멤버마다 많이 오른 축 몇 개). null · 없음 = 기록 없음(옛 저장). 지금 값으로 지어내지 않음 */
  growth?: WeekGrowth[] | null;
  /** 첫 이틀 튜토리얼(fixed4, DEC-114) 새 저장만: 첫 합동 연습 기록(= 비교 기준)과 가장 최근 합동 연습. 없는 쪽은 null = 「기록 부족」 */
  compare?: { first: JointRecord | null; recent: JointRecord | null } | null;
}
/** 합동 연습(train_joint) 결과 한 번의 기록(첫 이틀 튜토리얼, 새 저장만). event = 결과 카드 id(한 번만 적는 열쇠) */
export interface JointRecord { day: number; grade: Grade; approach: string | null; event: string }
/** 창업 시작 흐름 종류. 없음(옛 저장) = 'select'(후보 8명 셀렉). 'fixed4' = 고정 4인 + 첫 이틀 튜토리얼(DEC-114, 새 저장만) */
export type OpeningFlow = 'select' | 'fixed4';
/** 첫 이틀 튜토리얼 진행 기록(fixed4, 새 저장만). 소개 · 일정 · 결과 · 연락은 각각 따로 저장 → 불러와도 다시 만들지 않음 */
export interface FixedState {
  /** 1 첫 출근 → 2 단체 인사 → 3 그룹 이름 짓기(DEC-117) → done(오늘 일정). 건너뛰기도 이름은 지음 */
  intro: 'door' | 'greet' | 'name' | 'done';
  skipped: boolean;
  /** DEC-122 ④: 튜토리얼 강조(코치) 「건너뛰기」 = 안내만 끔. 기능 열림(skipTips)과 별개 · 옛 저장은 없음 = 켜짐 */
  coachOff?: boolean;
  /** 첫 합동 연습 카드를 보장해 준 날(중복 지급 막기) */
  cardDays: number[];
  /** 첫 합동 연습 결과(한 번만 적음, DAY 7 비교 기준) · 둘째 날 방식 결과 · 가장 최근 합동 연습 */
  first: JointRecord | null;
  second: JointRecord | null;
  recent: JointRecord | null;
  /** 첫 LINK(안준희): none → sent(방에 한 번 넣음) → opened | later. 날짜 = 보낸 날 */
  link: 'none' | 'sent' | 'opened' | 'later';
  linkDay: number | null;
  /** Codex 첫 주 대본(2026-12-13)으로 시작한 새 저장 = true. 없음(옛 저장 · 시험용 직접 시작) = 예전 소개 · 예전 첫 7일 대화 그대로 */
  script?: boolean;
  /** 첫 주 본편에서 마지막으로 읽은 장면과 줄. 다시 읽기에는 쓰지 않는다. */
  reading?: { scene: string; page: number; furthest: number };
  /** 첫 주 대본 분기 칸(문자열만): 고른 답 · 준희 부탁 · 이행 여부 · 먼저 연락한 멤버 · 공식 글 · 회의 선택 등. 없음 = 기본 분기 (core/tutscene.ts) */
  flags?: Record<string, string>;
}
/** 첫 주 성장 한 줄: 공개 실력(수첩 막대와 같은 값)의 셀렉 때 → 보고 날. */
export interface WeekGrowth {
  member: string;
  items: { skill: SkillId; before: number; after: number }[]; // 많이 오른 것부터, 바뀐 것만(비면 = 변화 없음)
}

/** 월말 · 데뷔 평가 장면(DEC-117, fixed4만): 공개 값만 — 팀 본업 평균 · 기준 · 통과 여부. 숨김 값 없음. */
export interface EvalScene {
  /** 조건 한 줄(DEC-416, 조건이 있는 평가만) */
  reason?: string;
  /** 판정한 때의 조건 값(화면은 지금 상태로 다시 계산하지 말고 이것을 읽음) */
  gates?: import('./month-exam').Gate[];
  /** rules opening.checkpoints 순서(0 시작) */
  step: number;
  /** DEC-219 무대 5분 전에 옆에 앉은 멤버(데뷔 평가만, 한 번) */
  sat?: string;
  name: string;
  day: number;
  pass: boolean;
  /** 본업 평균(팀, 소수 한 자리) · 기준 */
  avg: number;
  target: number;
  debut: boolean;
  /** 데뷔 평가 미달: 연장 일수 · 대표 신임 감소(rules opening.extension) */
  extension: { days: number; trust: number; n: number; short: number } | null;
  /** 카드를 닫았나 */
  seen: boolean;
  /** DEC-119: 이 평가 미달로 특별 훈련 주간이 시작됐으면 그 기간(선택 칸, 새 저장만) */
  drill?: { from: number; to: number };
  /** DEC-128: 데뷔 평가 둘째 기준(공개 값 「인기」 · 기준 · 통과). 옛 기록엔 없음 */
  stage?: { value: number; target: number; pass: boolean };
  /** DEC-205: 첫째 · 둘째 월말 평가 화면 값 · 진행 단계(month-eval.ts). 데뷔 평가 · 옛 기록엔 없음 */
  month?: MonthEval;
}
export type MonthEvalSkills = { vocal: number; dance: number; rap: number };
export interface MonthEval {
  /** 평가 때 팀 멤버의 본업 셋(내부 단위). from = 첫 평가는 첫 주 기준, 둘째는 지난 평가 때 */
  members: { id: string; from: MonthEvalSkills; now: MonthEvalSkills }[];
  /** 첫 화면 왼쪽 팀 평균(첫 평가 = from 평균, 둘째 = 지난 평가 평균) */
  fromAvg: number;
  /** 둘째 평가만: 지난 평가 통과 여부 */
  prev: { pass: boolean } | null;
  /** 먼저 나가기로 고른 멤버 */
  first: string | null;
  /** 그 멤버에게 실제로 오른 의욕 */
  boost: number;
  stage: 'compare' | 'order' | 'grow' | 'cut' | 'result';
  /** grow 중 지금 보이는 차례(0부터) */
  at: number;
  /** 첫 월말 평가(DEC-343): 순서 · 사진을 고른 뒤 「평가 시작」을 눌러야 시작한다. 없으면 예전처럼 누르는 순간 시작 */
  staged?: true;
  /** 고른 사진의 날. 없으면 「넷을 한 화면에」 */
  photo?: number;
  /** 시작할 때 굳힌 마지막 장면 */
  cut?: import('./seen').AlbumPhoto;
}
/** 특별 훈련 주간(DEC-119, 새 저장만): from~to(내부 day, 둘 다 포함) 동안 오전 칸이 task(보충 연습)로 잠김 */
export interface DrillState { from: number; to: number; task: string }

export interface OpeningState {
  stage: OpeningStage;
  /** 길마다 아직 안 나온 후보 id(시드로 섞은 순서). 캐스팅 세 길은 보충용(DEC-081) */
  pools: Record<CastRoute, string[]>;
  offers: Candidate[]; // 오늘 본 후보(그날 밤까지 정해야 함)
  joined: Record<string, CastRoute>; // 보충으로 들어온 연습생 id → 들어온 길(셀렉 멤버는 없음)
  /** 튜토리얼 건너뛰기: 기능 · 길을 첫날부터 모두 엶 */
  skipTips: boolean;
  /** 지금 몇 번째 평가인지(rules opening.checkpoints 순서). 마지막 = 데뷔 평가 */
  step: number;
  extensions: number; // 데뷔 평가 연장 횟수
  /** 데뷔조 셀렉(DEC-081). 고르고 나면 null */
  select?: SelectState | null;
  /** 셀렉을 마친 날 · 그때 잔고(첫 주 보고 돈 줄) */
  weekStart?: { day: number; balance: number } | null;
  /** 7일째 대표 첫 주 보고 */
  weekReport?: WeekReport | null;
  /** 셀렉 때 본 첫인상 단어(멤버 id → 단어). 첫날 팀 소개 카드가 씀(DEC-100 P0-1). 옛 저장엔 없음 */
  firstLook?: Record<string, string[]> | null;
  /** 첫날 팀 소개 카드에서 먼저 다가간(프로필을 연) 멤버 id. 첫 상호작용 유도가 끝났는지 */
  met?: string[];
  /** 첫 주 보고의 성장 기준: 셀렉 확정(보충은 들어온 날) 때 공개 실력. 옛 저장엔 없음 → 보고에 「기록 없음」 */
  baseline?: { day: number; skills: Record<string, Record<SkillId, number>> } | null;
  /** 흐름 종류(DEC-114). 없으면 옛 흐름 'select' — 옛 저장은 이 칸이 없어서 예전 그대로 돎(선택 칸, 판 번호 그대로 6) */
  flow?: OpeningFlow;
  /** 첫 이틀 튜토리얼 기록(flow 'fixed4'만, 선택 칸) */
  t4?: FixedState | null;
  /** DEC-117(새 저장만): DAY 6 첫 외부 섭외 제안 카드를 손패에 보장해 준 기록(날 · 카드 uid) — 다시 불러도 한 번만 */
  offer4?: { day: number; uid: string } | null;
  /** DEC-117(새 저장만): 월말 · 데뷔 평가 장면 기록(평가마다 한 줄, 본 카드는 seen) */
  evals?: EvalScene[];
  /** DEC-119(새 저장만): 가장 최근 특별 훈련 주간. 없음 = 아직 없음(옛 저장 포함, 선택 칸 → 판 번호 그대로) */
  drill?: DrillState;
  /** 첫 7일 대화형 튜토리얼(DEC-100, firstweek.ts): 본 장면 키(건너뛰기 · 마지막 버튼 · 닫기). 옛 저장엔 없음 → 기본 분기로 처음부터 */
  fw?: { seen: string[] } | null;
}

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

// ── SNS · 팬 반응(DEC-087, con-05-sns). 엔진은 feed.ts. 숫자(좋아요 · 추천)는 올린 때 상태로 계산해 둔 최종값 + 시간 곡선. ──
export type PostKind = 'official' | 'member' | 'fan';
export type BuzzTag = '응원' | '분석' | '밈' | '비판' | '정보';
export interface FeedPost {
  material?:string; quoteLine?:number;
  reviewPhoto?: 'selfie';
  personalId?: string; attachment?: string; byline?: {name:string;handle:string}; replyAt?:number[];
  cutId?: string;
  id: string;
  at: number; // 올린 절대 게임 분(day*1440+minute)
  kind: PostKind;
  author: string; // 'official' | 멤버 id | 팬 계정 id
  photo: string | null; // 사진 칸 한 줄 묘사
  text: string;
  likes: number; // 최종값(곡선 끝)
  /** 검수 결과 화면에서 최종 반응을 이미 보여 준 글. 피드에서 0부터 다시 올리지 않고 같은 수를 보인다 */
  settled?: true;
  comments: number;
  lines: string[]; // 대표 댓글 3줄
  /** 반응 '종류'(official_tired 같은 이름 — DAY 5 분기가 읽음) 또는 옛 방식의 신호 id(팬 글). 원본 id는 sigId. */
  signal: string | null;
  /** 이 글이 남긴 신호의 고유 id(반응 종류와 따로). 없으면(옛 저장) 사람 연결은 읽기만. */
  sigId?: string;
  /** 댓글 줄마다 붙인 뜻 id(lines와 같은 순서). 사건 조건이 글귀 대신 읽음. 없는 줄은 ''. */
  lineIds?: string[];
  /** 이 글이 인용한 원글(글 id). 실제 기록이 있을 때만 채움 — 없으면 화면은 인용 줄을 그리지 않는다. */
  quote?: string;
  /** 예약한 공식 글의 반응 계획. pending이 참인 동안은 공개 전이라 신호 · BUZZ · 여론 · 좋아요가 없다(feedRelease가 한 번만 풀음). */
  rx?: { pending: boolean; kind: string; who: string[]; mult: number; subjects: PostSubjects };
  /** F0 팬 관찰: 이 공식 글이 담은 합동 영상 원본(촬영 영수증)과 버전. notes = lines와 같은 순서의 관찰 정보(공개할 때 채움) */
  film?: { src: string; day: number; seg: string; ver: FilmVer; notes?: (FanNote | null)[] };
}
export type FilmVer = 'full' | 'close';
export type FanReason = 'visual' | 'skill' | 'growth' | 'character' | 'relation' | 'talk' | 'create' | 'group';
export type FanTarget = { kind: 'member' | 'pair' | 'group' | 'unknown'; id: string };
export type FanObsKind = 'question' | 'positive' | 'critic' | 'correction';
/** 댓글 한 줄의 뜻: 관찰(target) 또는 이름을 알려 주는 답글(names · of = 물은 계정) */
export interface FanNote { fan: string; target?: FanTarget; reason?: FanReason; sub?: FanReason; act?: string; kind?: FanObsKind; from?: string; to?: string; names?: string; of?: string }
/** 화면에 실제로 보인 반응 한 건. 피드에서 글이 밀려나도 남는다 */
export interface FanObs {
  id: string; src: string; seg: string; ver: FilmVer; post: string; line: number;
  /** null = 익명(계정 수에 넣지 않음) */
  account: string | null;
  target: FanTarget; reason: FanReason; sub?: FanReason; act: string; kind: FanObsKind; from?: string; to?: string; text: string; at: number;
  /** 대상이 나중에 특정된 시각(정정). 두 건으로 세지 않는다 */
  fixedAt?: number;
}
export interface FanSource { id: string; day: number; seg: string; posts: { id: string; ver: FilmVer; at: number }[]; gone?: 'private' | 'deleted' }
export interface FanAnswer { sig: string; week: number; answer: 'front' | 'swap' | 'keep'; pair: string; sources: string[] }
export interface FanWatch { sources: FanSource[]; obs: FanObs[]; /** 이미 처리한 댓글 줄(글 id:줄) */ done: string[]; answers: FanAnswer[] }
/** 글이 가리키는 사람: 사진 속 · 걱정 댓글이 지목한 · 쓴 사람을 따로 둠. 단체 사진이면 scope 'group'(지친 한 명이 단체를 대신하지 않음). */
export interface PostSubjects { photo: string[]; pointed: string[]; author: string | null; scope: 'member' | 'group' }
export interface BuzzPost { read?: boolean; template?: string; excerpt?: string[]; id: string; at: number; tag: BuzzTag; title: string; up: number; signal: string | null }
/** 팬 계정 NPC. mood는 숨김(화면 · 글에 숫자로 안 나감). */
export type FanStage = 'core' | 'steady' | 'quiet' | 'away';
export interface FanAccount { id: string; mood: number; stage: FanStage; busyUntil: number | null; busyWhy: number; fav: boolean; lastDay: number | null }
/** 사건 신호: 같은 사건이 PULSE(공개) · BUZZ(해석) · LINK(사적)에 다르게 남게 하는 공통 기록. 채팅 엔진은 link 줄을 읽음. */
export interface FeedSignal {
  id: string;
  day: number;
  minute: number;
  kind: string; // data/feed.json buzz · keywords의 on 값
  members: string[];
  pulse: string | null; // 공개 쪽에 남은 한 줄
  buzz: string | null; // 팬 해석 쪽 제목
  link: string | null; // 사적 채널(LINK)용 한 줄 씨앗 — 채팅 엔진이 쓸지 정함
  src?: FeedSrc; // 이 신호를 만든 실제 근원(업무 결과 · 사건). 없으면 연결하지 않음(W04)
  subjects?: PostSubjects; // 글 · BUZZ가 가리키는 사람(없으면 members). PULSE · BUZZ가 같은 값을 읽음
}
/** 소식 글이 가리키는 실제 근원. task: 후속 기록 sourceEventId(= 결과 id) · incident: 사건 uid. label은 만들 때의 이름. */
export interface FeedSrc { kind: 'task' | 'incident'; id: string; label: string }
/** 매니저가 답할 일: 멤버 글 검수 · 악플 대응. */
export interface FeedTask {
  personalCopy?: import('./first-team-stories').PersonalDraft;
  heldReview?: import('./wordReview').HeldReview;
  cutId?: string;
  uid: string;
  kind: 'draft' | 'troll';
  member: string;
  day: number;
  item: number; // data/feed.json drafts · trolls 순번
  status: 'open' | 'done';
  chosen: string | null;
  auto?: boolean; // 답이 없어 시한(day의 밤)에 멤버가 원문으로 올린 것
  misses?: number; // 검수에서 메모를 잘못 놓은 횟수(연속 기록 판정)
}
export interface FeedState {
  openingCovered?: boolean; // 첫 주 공개분은 목록 삭제·만료 후에도 복원하지 않는다.
  scraps?: string[]; storyFaves?:string[]; storyLog?:Record<string,string>;
  savedNews?: string[]; // 저장한 기사(메일 id)
  streak?: number; bonusPhotos?: string[]; // 검수 연속 성공 · 그 보상 사진(data/pulse-bonus.json)
  personal?: import("./personal-pulse").PersonalState;
  photoShelf?: import("./pulsePhotos").Shelf; // 과거 저장은 첫 발행 때 생성
  seq: number;
  salt: number; // 글 고르기 해시에 섞는 값(처음 만들 때의 난수 상태)
  posts: FeedPost[];
  reach?: Record<string, { posts: number; likes: number }>; // 목록에서 밀려난 공식 · 멤버 글의 합(계정의 글 수 · 멤버 팔로워용)
  buzz: BuzzPost[];
  buzzNotes?: { stage?:boolean;air?:import('./ending').Air; id:string; at:number; line:number; source:'text'|'stage'|'burst'; quote:string }[];
  fans: FanAccount[];
  officialDay: number | null; // 공식 글을 올린 마지막 날(하루 1번)
  blocks: number[]; // 멤버 글을 막은 날들
  tasks: FeedTask[];
  hidden: { member: string; day: number; findDay: number; uid: string }[]; // 알리지 않은 악플(나중에 멤버가 직접 봄)
  signals: FeedSignal[];
  notes: { day: number; text: string; fan: string }[]; // 즐겨찾기 계정 변화(수첩 줄)
  badge: number; // 안 본 즐겨찾기 계정 변화
  seen?: { pulse: number; buzz: number }; // 칸 버튼을 마지막으로 본 절대 게임 분(안 읽은 글 세기, W04). 없으면 처음
  lastNight: number | null; // 밤 글을 만든 마지막 날
  lastDraft: number | null;
  lastTroll: number | null;
  rival: { name: string; members: string[]; debuted: number | null; last: number | null } | null;
}

/** POST 회신 이력 한 줄: 문의(들어온 제안) → 회신(보류 · 거절 · 수락) → 확정. */
export interface PostReply { kind: 'inquiry' | 'hold' | 'decline' | 'accept' | 'confirm'; day: number; minute: number; text: string }
/** 제안 한 건의 기록. 키 = 손패 카드 uid(같은 제안의 문의 · 회신 · 확정 · 정산을 한 줄로 묶는 건 ID). */
export interface PostCase {
  uid: string; task: string; title: string; members: string[]; reason: string;
  /** 처음 메일함에 들어온 날 · 기한(이 날까지) */
  day: number; expires: number;
  read: boolean;
  status: 'open' | 'hold' | 'booked' | 'declined' | 'expired';
  replies: PostReply[];
  /** 수락하며 옮긴 기존 일정(이름 · 옮긴 날) */
  moved?: { task: string; name: string; day: number } | null;
  /** DEC-200: 수락하며 잡은 날(절대 날 번호)과 방식. 그 주 일정표를 만들 때 칸에 들어감 */
  slot?: { day: number; approach: string } | null;
  /** 기획 #371: 제작팀 id(카드에서 옮겨 옴) · 이 촬영에서 보낸 사진 · 지난 납품을 이어 쓰는 준비. 모두 선택 칸 */
  partner?: string;
  shoot?: { format: 'pair' | 'solo' | 'group'; by: 'manager' | 'auto'; fee?: number; /** 촬영이 끝난 날 */ done?: number; /** 이 기록을 이어 쓴 제안 uid */ usedBy?: string };
  /** 메일에 적힌 지난 사진(글이 회신 뒤에도 그대로 남게) */
  ask?: 'pair' | 'solo' | 'group';
  prep?: { from: string; pick: string; /** 촬영이 시작되며 실제로 씀 */ used?: true };
}
export interface PostState { cases: Record<string, PostCase> }
