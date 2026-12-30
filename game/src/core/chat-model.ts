// LINK 채팅 상태 타입(con-05-chat.md · DEC-084 · 086 · 088). 엔진은 chat.ts, 글은 data/chat.json.
// 저장 6판에 GameState.chat으로 붙음(옛 판은 null → 처음 쓸 때 만듦).
import type { LinkLifeReaction, LinkLifeShare } from './link-life';

/** 말풍선 한 줄. at = 절대 게임 분(day*1440+minute). from = 멤버 id | 'manager' | 바깥 인물 방 id | 'system'. */
export interface ChatLine {
  tone?: 'warm' | 'hurt' | 'line';
  at: number;
  from: string;
  text: string;
  /** 형식: 사진(한 줄 묘사 + 파일 이름) · 음성메모(길이 + 받아 적은 글) · 삭제된 메시지 · 알림(읽음 · 부재중 등) */
  kind?: 'photo' | 'voice' | 'deleted' | 'note' | 'result';
  meta?: string;
  /** 얼굴 표정(채팅 일러스트): 그 줄 말투에서만(숨은 값 아님). 없으면 기본 표정 */
  mood?: string;
  reaction?: LinkLifeReaction;
  share?: LinkLifeShare;
  /** 내 답으로 바뀐 공개 값(DEC-198). 말풍선에 남는 반응 표시용. */
  fx?: LineFx;
}

/** c 호감도 · r 신뢰도 · g 경계심 · s 체력 · m 의욕 · n 정신 · x 툴에서 만든 지표(이름은 label, 팀 지표는 id가 team). 화면에 이미 공개한 값만. */
export interface LineFx {
  bits: { id: string; k: 'c' | 'r' | 'g' | 's' | 'm' | 'n' | 'e' | 'x'; d: number; label?: string }[];
  /** 관계 단계가 올랐을 때만. 그 멤버가 처음 이 단계에 올랐을 때(cheer)만 크게 보여 줌. */
  up?: { id: string; from: number; to: number };
}

export type ThreadKind = 'member' | 'group' | 'outsider' | 'junk' | 'first' | 'call' | 'arc' | 'life';
/** wait = 답 기다림 · done = 끝남 · ignored = 답 없이 지나감(읽씹) · read = 읽기만 하는 연락 */
export type ThreadStatus = 'wait' | 'done' | 'ignored' | 'read';

export interface ChatThread {
  credited?: true;
  id: string; // 결정적: c날.뽑기:틀:사람
  kind: ThreadKind;
  room: string; // 멤버 id | 'group' | 바깥 방(ceo · senior · family:T03 …) | 'junk'
  tpl: string;
  members: string[]; // 걸린 멤버(효과 대상)
  at: number; // 도착 시각(절대 게임 분)
  lines: ChatLine[];
  turn: number; // 답을 기다리는 줄기 번호. 끝나면 -1
  status: ThreadStatus;
  read: boolean;
  /** 같은 방 앞선 답장을 기다리는 동안 미수신인 일상 선톡. */
  heldForReply?: true;
  chosen: string[]; // 고른 답 id(다시 읽기만, 바꿀 수 없음)
  vars: Record<string, string>;
  arc?: { id: string; part: number };
  /** 실시간 선톡(realtime-dm.ts): 실제로 도착한 시각(ms) · 빠른 답 덤을 따졌나. 보통 대화에는 없음 */
  rt?: { arrivedMs: number; bonus: boolean };
  life?: string;
}

export interface ChatCall {
  waitingForLink?:true; // 수신 시각이 됐지만 답할 LINK가 남아 아직 울리지 않음
  other?:string;
  cursor?:number;
  receipt?:boolean;
  seconds?:number;
  /** DEC-216 SA1(활동이 카드가 되는 1.5초)을 이미 봄: 전화 한 통에 한 번 */
  intro?:boolean;
  /** DEC-216 답한 뒤 바뀐 값(통화 화면의 두 불빛 · 능력 막대). skill은 실제로 오른 만큼만. */
  gain?:{c:number;r:number;g:number;card?:'activity'|'ability';skill?:{id:string;from:number;to:number}};
  id: string;
  member: string;
  script: string;
  at: number;
  /** ring = 울리는 중 · live = 받음(선택 남음) · later = 나중에 걸기 · missed = 부재중 · done = 끝 */
  status: 'ring' | 'live' | 'later' | 'missed' | 'done';
  urgent: boolean;
  thread: string | null; // 통화 기록이 들어간 대화 id
}

export interface ChatArc {
  id: string;
  member: string;
  other: string | null; // 둘의 오해 사연이면 상대 멤버
  part: number; // 다음에 올 화(0부터)
  next: number; // 다음 화가 올 수 있는 날
  score: number; // 답 결(+ 다가감 · − 밀어냄) → 끝 갈래
  vars: Record<string, string>;
}

/** 프로필 기록 한 줄(바뀐 날 · 그때 상태 메시지 · 사진 id · 사연 중이면 true). 사진은 data/chat.json profiles.photoDefs의 id(없으면 '') */
export interface ChatProfileLog { day: number; status: string; photo: string; arc?: boolean }
/** 지금 프로필. photo = 사진 id. history = 바뀐 것만 최근 위(맨 앞이 지금 것, 길이는 rules.chat.profileHistoryMax). stage = 관계 단계 번호(오르면 seen=false) */
export interface ChatProfile { status: string; photo: string; day: number; seen: boolean; history: ChatProfileLog[]; stage: number }

/** 멤버 상태 사연(link-status.ts, 기획 link-status-story §7) 한 줄기의 진행. stage 0 = 아직 안 깔림 · 1~4 = 지금 단계 · done = 끝(풀림 뒤 holdDays 지남) */
export interface MemberArcState {
  id: string; member: string;
  stage: number;
  enteredDay: number; // 지금 단계가 된 날
  next: number; // 이 날이 되면 다음 단계로 저절로 감(묻지 않아도, 3단계 짝 기다림 · 4단계 유지 끝도 이 칸)
  asked: boolean; // 지금 단계에서 묻기에 답했나
  ready: boolean; // 짝 사연 3단계에서 서로를 기다리는 중(승재 ↔ 준희)
  readyDay: number;
  done: boolean;
  keys: string[]; // 갈래 열쇠(DAY 1~4에서 고른 것 · 풀림 선택), 사연이 깔릴 때 읽어 둠
  pick: string; // 풀림 · 선택 자리의 답(없으면 '')
  crossed: boolean; // 교차 언급을 이미 보냈나
  choiceTh: string; // 풀림 선택 대화 id(없으면 '')
}

export interface ChatState {
  contactHistory?: Record<string, import('./link-bond').ContactHistory>;
  delivery?:{day:number;active:string;wait:string[];last:number;slots:Record<string,number>};
  /** 연습 라이브 중 LINK(core/live-link.ts). rang = 오늘 알림을 띄운 것, floor = 연습 중에 답한 시각(절대 게임 분) */
  live?:{day:number;rang:string[];floor?:number};
  /** DEC-216 최근에 쓴 활동 카드(같은 카드가 되풀이되지 않게) */
  cardLog?: { key: string; day: number }[];
  sceneRng?:number;
  sceneNext?:{room:string;day:number;text:string;source:string}[];
  callbacks?: ChatCall[];
  phoneFollow?: {day:number;id:string;room:string;manager?:string;text:string}[];
  day: number; // 오늘 몫을 정한 날
  quota: number;
  count: number; // 오늘 들어온 선연락(몫 안)
  replyable: number; // 그중 답할 것
  maxReply: number;
  per: Record<string, number>; // 사람 → 오늘 받은 수
  draws: string[]; // 오늘 마친 뽑기(morning · slot0 · night …)
  junkPlan: number[]; // 오늘 잡연락 도착 시각
  firstLeft: number; // 매니저 먼저 톡 남은 수
  callDay: number; // 마지막 통화가 있었던 날
  threads: ChatThread[];
  used: Record<string, number>; // 틀 → 마지막으로 쓴 날
  topics: Record<string, { topic: string; day: number }[]>; // 멤버 → 최근 이틀 주제
  firstLog: Record<string, number[]>; // 멤버 → 매니저가 먼저 보낸 날
  ignored: Record<string, number[]>; // 멤버 → 읽씹된 날
  sulk: Record<string, boolean>; // 다음 톡 말투가 서운함
  strain: Record<string, number>; // 단절 누적(숨김)
  warn: Record<string, { lv: number; day: number }>;
  closed: Record<string, number>; // 사적 LINK를 닫은 날
  arc: ChatArc | null;
  arcsDone: string[];
  arcRest: number; // 이 날부터 새 사연
  call: ChatCall | null;
  profiles: Record<string, ChatProfile>;
  /** 크게 축하한 가장 높은 관계 단계(멤버 → 번호). 단계당 한 번. */
  cheered?: Record<string, number>;
  heard: { day: number; from: string; about: string; text: string }[];
  seq: number;
  /** 멤버 상태 사연(link-status.ts): 사연 id → 진행. 저장에 없으면 처음 쓸 때 만듦(저장 판 번호는 그대로) */
  marcs?: Record<string, MemberArcState>;
  maDay?: number; // 멤버 사연을 마지막으로 움직인 날
  viewed?: Record<string, number>; // 멤버 → 프로필 카드를 연 날(상태가 바뀌면 지움). 「상태 보고 묻기」 조건
  stagePush?: Record<string, number>; // 멤버 → 관계 단계 오름 선톡을 보낸 가장 높은 단계
  life?: {
    /** 고민 이야기 · 연습 불참 챙기기(DEC-416) */
    care?: import('./link-care').CareState;
    used: string[];
    /** 원인 대화가 기록에서 사라져도 같은 방의 용건 때문에 미뤄진 선연락은 보관한다. */
    deferredDaily?: string[];
    pushDay?: number;
    pushWeek?: { week: number; count: number };
    sources?: string[];
    invitation?: 'pending' | 'accepted' | 'declined';
  };
}

/** 글이 때를 말하는 톡: 그날 minute(분) 전에는 안 옴. 고르는 순서는 그대로, 도착 시각만 늦춤 */
export const notBefore = (day: number, at: number, minute: number): number => Math.max(at, day * 1440 + minute);
