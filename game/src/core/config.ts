import type { LinkCareRules } from './link-care';
// config/rules.json에서 값만 꺼낸다. 엔진은 이 모양의 객체를 주입받는다(테스트에서 바꿔 끼우기 쉽게).
import rulesJson from '../../config/rules.json';
import fixtureJson from '../../fixtures/test-start.json';
import type { CompanyRules } from './company';
import type { FeedRules } from './feed';
import type { ProfileRules } from './bonds';
import type { NamingRules } from './naming';
import type { LifeRules } from './life';
import type { TeamRules } from './team';
import type { ProducingRules } from './album-producing';
import type { TeaserRules } from './teaser-plan';
import type { AlumniRules } from './alumni';
import type { FollowRules } from './followup';
import type { RaisingRules } from './raising';
import type { SeungjaeRules } from './seungjae';
import type { LinkRules } from './link-events';
import type { LinkVoiceRules } from '../text/link-voice';
import type { TalkRules } from './talk';
import type { SongRules } from './song';
import type { PressureRules } from './pressure-state';
import type { RecognitionRules } from './recognition-state';
import type { SignpostRules } from './signpost-state';
import type { SupportRules } from './support-state';
import type { BudgetRules } from './budget-state';
import type { DormRules, FanRules } from './dorm-state';
import type { WalletRules } from './wallet';
import type { ReleaseRules } from './edition';
import type { ReturnLoopRules } from './realtime-dm';
import type { ConcertRules } from './concert';
import type { CostumeRules } from './costumes';

type V<T> = { value: T; status: string; source: string };
const v = <T>(x: unknown) => (x as V<T>).value;
const r = rulesJson as Record<string, any>;

export interface DecayRule { graceDays: number; perDay: number; floor: number }

type RelPts = { c?: number; r?: number; g?: number };
/** 활동 한 번에 오르는 표시 점수의 범위(DEC-408) */
export interface GainBand { main: [number, number]; side: [number, number]; mainScale: number; sideScale: number; spread: number; mainOf: Partial<Record<string, string>> }

export interface Rules {
  fanWatch: { on: boolean; windowDays: number; candidateDays: number; experimentAccounts: number; repeatSources: number; repeatAccounts: number; repeatEvidence: number; lines: number; keep: number };
  managerAge: number;
  decay: Partial<Record<'rapport' | 'chemi' | 'combi' | 'battle', DecayRule>>;
  hiLo: { first: number; up: number; down: number };
  guardThaw: { days: number; step: number; floor: number }; // DEC-164 G1
  openUp: { rapport: number; guardMin: number; quietDays: number; good: number }; // DEC-164 G5
  guardCrackBands: { mid: number; high: number };
  soulmate: { combiMin: number; mutualDays: number; windowDays: number };
  loyalBands: number[];
  tags: {
    reliance: { on: { chemiMin: number; mentalMax: number }; off: { chemiBelow: number; mentalAtLeast: number } };
    wariness: { on: { guardMin: number; memoryTag: string }; off: { guardBelow: number } };
    soloRival: { windowDays: number; minActs: number };
    nemesis: { on: { battleMin: number; crackMin: number }; off: { battleBelow: number; crackBelow: number } };
  };
  memoryLifetime: Record<string, number | null>;
  bandEdges: { mid: number; high: number };
  potentialSize: Record<string, number>;
  potentialLean: { leanPlus: [number, number]; otherMinus: [number, number] };
  seedSizeRule: { smallMax: number; normalMax: number; bigMax: number };
  growth: { band?: GainBand; basePerSlot: number; senseRef: number; innateFactor: Partial<Record<string, number>>; motivationFactor: { at0: number; at100: number }; fieldFactor?: Partial<Record<string, number>>; top?: { from: number; factor: number }; firstCareerYear?: number; recoveryPoints?: number; prepWeekday?: number; earlyTraining?: number; practice?: { mult: number; drillMult: number; tasks: string[]; drillTasks: string[] }; content?: { mult: number; tasks: string[]; skills: string[] } };
  stateDrift: Record<'mental' | 'motivation', { toward: number; rate: number }>;
  /** restById: 사건 id → 그 사건이 누구에게든 한 번 열리면 쉬는 날 수(멤버마다 쿨다운과 따로, DEC-094). */
  incidents: { perDay: number; softPerDay: number; sameIdPerDay: number; recentDays: number; recentPenalty: number; restById?: Record<string, number> };
  contractYears: number;
  workdayMinutes: number;
  dayStartMinute: number;
  realMsPerGameHour: number;
  skillLevels: number[];
  judge: { base: number; perLevel: number; aptWeight: number; relWeight: number; greatShare: number; botchShare: number; min: number; max: number };
  gradeScale: Record<'great' | 'success' | 'fail' | 'botch', number>;
  /** 아이돌 유형 판정(DEC-074, 가안). */
  idol: { monthDays: number; keepMargin: number; confirmMonths: number; replaceGap: number; windowDays: number };
  offseason: OffseasonRules;
  /** 월말 노트북(con-05-opening §4 · manager-company §15, 가안). */
  notebook: NotebookRules;
  linkCare: LinkCareRules;
  /** 첫 팀 개인 이야기(P1-02, 가안) */
  worldStory: import('./life/stories').WorldStoryRules;
  /** 약속과 비밀의 결과(P1-04, 가안) */
  worldMemo: import('./life/memo').WorldMemoRules;
  /** 밤 LINK에서 답하는 약속 · 회복 동행 · 비밀(가안) */
  worldAsk: import('./life/ask').WorldAskRules;
  /** 멤버가 먼저 청하는 만남(가안) */
  worldInvite: import('./life/invite').WorldInviteRules;
  /** 찾아간 곳에서 생기는 일(가안) */
  worldPlace: import('./life/place').WorldPlaceRules;
  /** 네 사람이 따로 보내는 주말(life/weekend-own.ts) */
  worldWeekend: import('./life/weekend-own').WorldWeekendRules;
  /** 다른 회사 네 팀의 한 주(4단계, 가안) */
  worldRival: import('./life/nova').WorldRivalRules;
  /** 되풀이되는 일반 업무 묶기(5단계 · #446, 가안) */
  worldWork: import('./life/workload').WorldWorkRules;
  /** 멤버 사이가 합동 연습에 미치는 영향 · 훈련 적성(5단계 · #448 · #439, 가안) */
  worldPair: import('./life/bond').WorldPairRules;
  worldFit: import('./life/aptitude').WorldFitRules;
  opening: OpeningRules;
  /** 하루 업무 카드(DEC-078, con-05-task-cards 가안). */
  hand: HandRules;
  /** 회사 운영 · 데뷔 뒤 목표(manager-company §15-4, 가안). 엔진은 company.ts. */
  company: CompanyRules;
  /** SNS · 팬 반응(DEC-087, con-05-sns 가안). 엔진은 feed.ts. */
  feed: FeedRules;
  /** LINK 채팅 선연락 엔진(DEC-084 · 086 · 088, 가안). 엔진은 chat.ts. */
  chat: ChatRules;
  /** LINK 멤버 상태 사연 · 상태 보고 묻기 · 연락 습관(link-status-story, 가안). 엔진은 link-status.ts. */
  linkStory: LinkStoryRules;
  /** 멤버 프로필 놀이(DEC-092, 가안). 엔진은 bonds.ts. */
  profile: ProfileRules;
  /** 회사명 · 그룹명 짓기(DEC-091, 가안). 엔진은 naming.ts. */
  naming: NamingRules;
  /** 활동기 순환(DEC-085 · DEC-090, 가안). 엔진은 activity.ts. */
  activity: ActivityRules;
  /** 탈퇴 · 기사 대응 · 연례 행사(DEC-093, 가안). 엔진은 life.ts · exit.ts · press.ts · annual.ts. */
  life: LifeRules;
  /** 팀 역할 · 콘셉트 회의(DEC-095, 가안). 엔진은 team.ts · concept.ts. */
  team: TeamRules;
  /** 앨범 프로듀싱(08, 가안). 엔진은 album-producing.ts. */
  producing: ProducingRules;
  /** 컴백 티저 일정(09, 가안). 엔진은 teaser-plan.ts. */
  teasers: TeaserRules;
  /** 떠난 멤버 근황(DEC-098, 가안). 엔진은 alumni.ts · alumni-night.ts. */
  alumni: AlumniRules;
  /** 결과 후속 사건(DEC-100 P0-3, 가안). 엔진은 followup.ts. */
  followup: FollowRules;
  /** 표승재(T01) 확정 이벤트 연결(가안). 엔진은 seungjae.ts. */
  seungjae: SeungjaeRules;
  /** LINK 관계 사건 · 전화 · 개인톡(Codex LINK 대본, 가안). 엔진은 link-events.ts. */
  link: LinkRules;
  /** DEC-138 톡 보상(관계 세 값 · 기술 경험, 가안). 엔진은 talk.ts. */
  talk: TalkRules;
  /** DEC-139 계정 지갑 · 상품(가안). 엔진은 wallet.ts. */
  wallet: WalletRules;
  /** PR #33 첫 팀 화법 V5.1 호칭 · 말높이(가안 · 확정 섞임). 엔진은 text/link-voice.ts. */
  linkVoice: LinkVoiceRules;
  /** DEC-189 · 190 첫 출시 판(유료판 · 무료판)과 값. 엔진은 edition.ts. */
  release: ReleaseRules;
  groupLevel: typeof rulesJson.groupLevel.value;
  duo: typeof rulesJson.duo.value;
  /** DEC-150 이야기 화면(대본 로그) 값. 화면만 읽음 */
  scriptLog: { autoCharMs: number; autoBaseMs: number; zoomMax: number; resultLineDefault: boolean };
  /** DEC-152 다시 들어오게 하는 고리(실시간 선톡 · 빠른 답). 엔진은 realtime-dm.ts. */
  returnLoop: ReturnLoopRules;
  /** DEC-128 돈 압박 · 멤버 지루함(가안). 엔진은 pressure.ts. */
  pressure: PressureRules;
  /** DEC-129 ③ 인지도가 여는 문 · 단골 등급(가안). 엔진은 recognition-state.ts. */
  recognition: RecognitionRules;
  /** DEC-131 목표 미리 알기(가안). 엔진은 signpost.ts. */
  signpost: SignpostRules;
  /** 주간 운영(Studio, game/docs/plans/studio.md). 가안. */
  weekPlan: typeof rulesJson.weekPlan.value;
  /** DEC-210 둘이 연습 */
  duoPractice: { growMult: number; lowBonus: number; burstMult: number; max: number; videoMult: number; teamTask: string; firstWeekDay: number };
  /** 주간 일정 A+B(평일 3블록 · 개인 연습 종목, 09-handoff/weekly-ab.md). 가안. 엔진은 week-blocks.ts. */
  weekBlocks: { defaultFocus: Record<string,string>; defaults: string[]; extraTasks: string[];
    /** DEC-178 제안으로 여는 블록 카드(활동 id → 업무 id)와 제안 수명(다음 주 금요일, longShare만큼은 그다음 주 금요일). */
    offers: { acts: Record<string,string>; longShare: number };
    /** DEC-178 블록 목록에 보이기 시작하는 날(내부 day). */
    fromDay: { fanlive: number; offer: number; open: number };
    /** DEC-196 데뷔 전 인기 눈금: at에 처음 닿으면 task 제안 한 번 */
    milestones: { at: number; task: string }[];
    /** DEC-196 주간 블록 숏폼 촬영 성공: 멤버 한 명 · 한 칸당 데뷔 전 인기 */
    shortformPopularity: number;
    text: { offer: string; offerUsed: string; closed: string; money: string; limit: string; member: string; card: string; external: string; past: string; fixed: string; song: string; /** 평일 확정을 막는 빈칸 안내({blocks} = 「월 · 화 빈칸 3칸」) */ gap: string; desc: Record<string,string> } };
  studio: StudioRules;
  /** DEC-225 팀 기록(가안). 엔진은 team-record.ts. */
  teamRecord: { floor: number };
  /** DEC-203 주말 = 매니저의 방(가안). 엔진은 weekend-room.ts. '' = 소식 없는 주말 */
  weekendRoom: { rotation: string[]; xp: {outing:number;meeting:number;study:number}; firstXp: {outing:number;meeting:number} };
  /** DEC-197 하루씩 진행(가안). 엔진은 day-flow.ts. */
  /** DEC-216 전화 카드(가안). 엔진은 call-cards.ts. */
  callCards: { need: number; skillByScript: Record<string,string>; activity: { rel: RelPts; eff: Record<string,number> }; ability: { rel: RelPts; eff: Record<string,number> }; repeatDays: number; max: number };
  weekDaily: { report: { trust: number }; focusShare: { lead: number; rest: number }; visitWeeks: number; recommend: string[]; goalPick: string[]; goalBlocks: Record<string,string[][]>; toastDelayMs: number; toastMs: number; toastGapMs: number; maxToasts: number };
  /** 멤버가 고른 연습(T1, 가안). 엔진은 member-practice.ts. */
  /** 아침 포토카드(DEC-338, morning-card.ts): 한 칸에 보이는 카드 수 · 한 번에 오르는 양(신뢰도 · 호감도) · 호흡 칸 · 한 사람 일주일 횟수 */
  morningCard: { cards: number; by: number; sync: number; perWeek: number };
  memberPractice: { fromDay: number; windowDays: number; needDays: number; overdueDays: number; keepDays: number; pairDays: number; lineDays: number };
  fridayBye: { stayEvery: number; rel: number; recentWeeks: number };
  /** DEC-222 마무리 화면(가안). 엔진은 finale.ts. */
  finale: { screenFans: { street: number; poster: number }; roadPhotos: number };
  /** DEC-129 ① 외부 레슨 · 멤버 케어(돈으로 사는 것, 가안). 엔진은 hand.ts · support-state.ts. */
  support: SupportRules;
  /** 선택지 효과 한 줄(DEC-099, 가안). 엔진은 hint.ts. */
  hint: HintRules;
  /** 익숙함 · 조합 보너스 · 주간 요청(DEC-120, 가안). 엔진은 raising.ts. */
  raising: RaisingRules;
  /** 데뷔곡 제작(debut-song-production-flow, 가안). 엔진은 song.ts. */
  song: SongRules;
  /** DEC-129 ② 컴백 제작 예산 · 대표 결재(가안). 엔진은 budget-state.ts · budget.ts. */
  budget: BudgetRules;
  /** DEC-129 ④ 숙소 개선(가안). 엔진은 dorm-state.ts · dorm.ts. */
  dorm: DormRules;
  /** DEC-129 ④ 팬 이벤트(가안). 엔진은 dorm.ts. */
  fanEvent: FanRules;
  /** POST(메일) 화면 값(가안). 엔진은 post.ts. */
  post: { simpleTasks: string[]; doneKeepDays: number; maxMoveDays: number; fit: { firstDay: number; tasks: string[] }; partner: { firstDay: number; before: number; extendMinutes: number; closes: number } };
  /** 징글 값(가안). 화면 전용(src/ui/jingle.ts), 엔진은 읽지 않음. */
  concert: ConcertRules;
  costumes: CostumeRules;
  /** 컬렉션 판 테두리(DEC-229): 그 앨범 판매량이 이 값 이상이면 은 · 금 · 백금 */
  recordShop: { border: { silver: number; gold: number; platinum: number } };
  sound: { jingleDuckDb: number; jingleDuckAttackMs: number; jingleDuckReleaseMs: number; jingleGain: number; crowdGain: number; jingleGapMs: number; jingleSoftGapMs: number;
    /** 감정 보이스(DEC-258, src/ui/voice.ts). 화면 전용 */
    voiceGain: number; voiceRepeatMs: number; voiceMoodGapLines: number; voiceLateMs: number };
}

/** 선택지 효과 한 줄(DEC-099). 값은 모두 가안. */
export interface HintRules {
  bands: Record<string, { small: number; big: number }>;
  maxClauses: number;
}

/** 채팅(con-05-chat.md). 값은 모두 가안. */
export interface ChatRules {
  /** 프로필 기록 최대 줄 수(가안) */
  profileHistoryMax: number;
  /** 관계 단계(DEC-176, 가안): 점수 = (호감도 + 신뢰도 + (100 − 경계심)) / 3, 경계 값마다 한 단계 오름. 내려갈 때는 경계보다 downMargin 넘게 떨어져야 */
  relStage: { cuts: number[]; downMargin: number };
  quota: [number, number];
  /** PR #237: 데뷔 뒤 공백기 날 하루 선연락 몫에 더하는 수(가안) */
  offseasonQuotaBonus: number;
  replyable: [number, number];
  perPerson: number;
  groupPerDay: number;
  templateRest: number;
  drawShare: { morning: number; slot: number };
  junkPerDay: [number, number];
  propensity: { talk: number; chemi: number; motivation: number; rapport: number; guard: number; min: number };
  timeWeight: Record<'day' | 'night', Record<'day' | 'night' | 'any', number>>;
  kindWeight: { member: number; group: number; outsider: number };
  first: { perDay: number; fade: number };
  arc: { gap: [number, number]; startP: number; firstDay: number; restDays: number };
  ignore: { halfDayMinutes: number; rapport: number; readOkRapport: number; repeatDays: number; repeatCount: number };
  bond: { ignoreStrain: number; hurtStrain: number; warmRelief: number; nightRelief: number; warn1: number; warn2: number; close: number; reopenRapport: number };
  call: { perDay: number; nightFrom: number; p: number; mentalLow: number; urgentMental: number; fromDay: number };
  /** DEC-350 놓친 전화를 다시 걸 수 있는 날 수(놓친 날 뒤로, 그날 일정 시작 전까지) */
  redial: { days: number };
  typing: { baseMs: number; perStage: number; perWarn: number; minMs: number };
  keepDays: number;
  effectScale: number;
}

/** 연락 습관(멤버마다): 먼저 거는 횟수 곱 · 뽑기마다 곱 · 도착 시각이 몰리는 분 · 형식 무게 */
export interface HabitRule { rate: number; draw: { morning: number; slot: number; night: number }; window?: [number, number]; fmt: Partial<Record<'photo' | 'voice' | 'burst' | 'long', number>> }
/** LINK 멤버 상태 사연 · 묻기 · 연락 습관 · 저장해 둔 이름(link-status-story, 가안). 엔진은 link-status.ts. */
export interface LinkStoryRules {
  arc: { startDay: number; stage2FromDay: number; gap: [number, number]; maxMid: number; holdDays: number; pairWaitDays: number; choiceWaitDays: number; askNextGap: number };
  ask: { fromDay: number };
  habit: Record<string, HabitRule>;
  heart: { byStage: number[]; dropByGuard: { low: number; mid: number; high: number } };
  stagePush: { fromDay: number };
}

type Grades = Record<'great' | 'success' | 'fail' | 'botch', number>;
type Range = [number, number];
/** 활동기(con-05-activity 가안). 뜻은 config/rules.json activity의 source. */
export interface ActivityRules {
  /** DEC-220 팬사인회 쪽지를 건넨 멤버 의욕(가안) */
  fansignNote: { match: number; other: number };
  /** DEC-351 공개 전 라이브의 시청자 · 하트(보여 주기만) */
  newsong: { base: number; perFandom: number; grow: number[]; heartRate: number[] };
  /** 음악방송 날(DEC-204, 가안). 엔진은 stage-day.ts. */
  stageDay: {
    pickMotivation: number; firstPickMotivation: number; pubShare: number;
    win: { motivation: number; popularity: number; firstMotivation: number; firstPopularity: number };
    boardPerWeek: number; lockerPerWeek: number; lowMotivation: number; relationJump: number; plentyStamina: number;
  };
  cycle: { firstGapDays: number; cycleDaysByTier: Record<string, number>; minLeadDays: number };
  shift: {
    days: number; maxPerCycle: number; trustCost: { pull: number; push: number };
    accept: Record<string, { pull: number; push: number }>; brokenPushBonus: number; minDaysBeforeComeback: number;
  };
  prep: {
    fixedDays: number[]; fixedSlot: 'am' | 'pm'; cardChance: number; albumBase: number; albumPerCore: number; debutAlbumBonus: number;
    albumGrade: Grades; bands: { low: number; high: number };
  };
  live: { musicShows: Range; fansign: Range; variety: Range; restDay: Range; prerecSeatByTier: Record<string, number>; prerecPerNetwork: number };
  stage: { base: number; core: number; stage: number; album: number; stamina: number; prerecMod: number; showcaseMod: number; min: number; max: number; pts: Grades };
  fans: {
    pubGain: Grades; centerBonus: number; commCore: number; varietyTalk: number; gapDecayPerWeek: number;
    start: { pub: Range; core: Range }; perCore: number; perPubSq: number;
  };
  ranking: {
    music: number; album: number; broadcast: number; vote: number; musicWeek: number[]; albumWeek: number[]; tierBoost: Record<string, number>;
    rivalSpread: number; rivalComebackChance: number; rivalOffFactor: number; easyNomineeRank: number;
    /** 신인 가산: 활동 번호가 cycles 이하(데뷔 활동)인 동안 우리 점수에 boost를 곱함. */
    rookie?: { cycles: number; boost: number };
  };
  settle: { albumPerCore: number; fansignAlbum: number; albumPrice: number; productionByTier: Record<string, number>; debutProduction?: number; debutPayAtSettle?: boolean; comebackPayAtSettle?: boolean; musicBands: { low: number; high: number } };
  award: { yearDays: number; day: number; rookieYears: number; spread: number; score: { nominee: number; win: number; perShow: number; per1000Fans: number; bestRankTop10: number } };
  incidents: { prerecStreak: number; obsessMental: number; cancelStamina: number; sasaengCore: number };
}

export interface NotebookRules {
  skillGrade: Record<'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS', number>; // 실력 등급 아래 경계(표시 점수 10,000점 기준)
  lowBar: number; // 체력 · 멘탈 · 의욕 막대가 빨강이 되는 값 미만
  teamStaminaBar: number; // TEAM 멤버 화면에서 체력이 산호색이 되는 값 미만
  fixed4Startup: Record<string, number>;
  fixedCostPerDay: Record<string, Record<string, number>>; // 체급 → 분류 → 하루 원
  lessonPerMemberDay: number;
  split: { member: number };
  deductions: { debutAlbum: number; costume: number; dormShare: number; lessonShare: number };
  suspects: { id: string; label: string; amount: number; need: number }[];
  settleReact: {
    minusMotivation: number; longMinusMonths: number; longMinusLoyal: number; firstBlackLoyal: number;
    fixLoyal: number; soloBlackCrack: number; fuseFindPct: number; foundGuard: number;
  };
  ceoWeights: { main: number; other: number };
  ceoScore: { moneyUnit: number; peopleHigh: number; peopleLow: number; peopleDanger: number; faceUp: number; faceBig: number; opinionLow: number; max: number };
  keepReports: number;
  trainees: number;
  /** 결재 보고서(DEC-137, 가안). 엔진은 month-report.ts */
  reportPick: { candidatesMax: number; count: number; positionWeight: number[] };
  reportScore: { tone: { good: number; flat: number; bad: number }; stampOk: number; stampNo: number };
  reportSpin: { bonus: number; foundPct: number; foundTrust: number; nowTrust: number; foundCapHold: boolean };
}

/** 하루 업무 카드(DEC-078). 엔진은 hand.ts. */
export interface HandRules {
  slotMinutes: { am: number; pm: number; eve:number };
  draw: { perDay: number; firstDay: number; max: number };
  expireDays: { grow: number; chance: number };
  urgentMargin: Record<string, number>;
  /** DEC-235 급한 일을 들어주면 일정 전에 붙는 시간(분) */
  urgentMinutes: number;
  grow: { nearGap: number; gapMin: number; pairMin: number };
  reroll: { base: number; bonus: number; scheduleLevel: number };
  outingRisk: number;
  incidentUsesSlot: boolean;
  /** 직접 일정 잡기(DEC-101): 시기마다 기본 프로그램. practice · rest는 연습 맡기기 · 쉬게 하기 */
  programs: Record<ProgramPeriod, ProgramDef[]>;
  /** 조건 카드가 오는 조건(DEC-101, 가안) */
  when: { weakBehind: number };
  /** 오늘 화면 보기(DEC-100 P0-2 · P0-4, 가안). 엔진은 today.ts */
  view?: HandViewRules;
  /** 홈 개선(DEC-115 · DEC-118, 가안): 매니저 감 띠 경계 · 팀 등급 경계 · 미리보기 실력 범위 기준 · 계약 한 해 */
  homeView: HomeViewRules;
}
export type ProgramPeriod = 'debutPrep' | 'activity' | 'offseason';
export interface ProgramDef { id: string; task: string; approach: string }
export interface HomeViewRules {
  gut: { high: number; fair: number; shaky: number };
  teamGrade: { S: number; A: number; B: number; C: number };
  growRef: { gap: number; motivation: number };
  contractYearDays: number;
}
export interface HandViewRules { risks: number; topChanges: number; lowBalance: number; goalSoonDays: number; gainDays: number; strongFirst: string[] }

/** 창업 시작 흐름(DEC-076 · 077, con-05-opening 가안). */
export interface OpeningRules {
  unlocks: Record<'queue' | 'approach' | 'reroll' | 'incident' | 'social' | 'street' | 'audition' | 'released', number>;
  lights: { fans: number };
  /** 새 저장(opening.flow 'fixed4', DEC-114)의 해금 날. 옛 저장은 unlocks. link = 첫 LINK(탭 · 방)가 열리는 날 */
  unlocksFixed4: Record<'queue' | 'approach' | 'link' | 'reroll' | 'incident' | 'social' | 'street' | 'audition' | 'released', number>;
  /** 첫 이틀 튜토리얼(DEC-114): 첫 합동 연습 카드 보장 날 · 시한 · 대상 · 첫 LINK 보내는 멤버 */
  fixed4: { cardDays: number[]; cardLifeDays: number; jointTeam: string[]; jointTask: string; linkFrom: string; fandomNameDay: number };
  /** DEC-117(새 저장만): 라이벌 NHF 선데뷔 날 · DAY 6 첫 섭외 제안 카드(날 · 업무 · 방식 · 시한 일수) */
  fixed4Script: { roomOkPercent: number; plannerKnowsPercent: number };
  /** 첫 주 대본 미룬 분기(Codex DAY 3 · 5 · 6): 합동 카드 표식이 보이는 날 범위 · 공식 글 반응으로 칠 최소 댓글 수 */
  fixed4Tut2: { joinMarkFrom: number; joinMarkTo: number; reactMinComments: number };
  fixed4GrowthStart?: Record<string, Record<string, number>>;
  /** PR #411 전의 시작 값(그때 시작한 저장의 성장 보정 판정용) */
  fixed4Prev?: { start: Record<string, Record<string, number>>; growthStart: Record<string, Record<string, number>> };
  fixed4Start: Record<string, Record<string, number>>; // 새 저장 고정 4인 시작 실력(내부 단위)
  fixed4Schedule: { novaDebutDay: number; offerDay: number; offerTask: string; offerApproach: string; offerLifeDays: number };
  /** DEC-119(새 저장만): 월말 평가 미달 특별 훈련 주간(일 수 · 잠기는 칸 · 업무 · 방식 · 표시 시각) + 평가 대표 한마디 아슬아슬 폭 */
  drill: { days: number; slot: 'am' | 'pm'; task: string; approach: string; time: string; closeMargin: number };
  routeShares: Record<'street' | 'audition' | 'released', number>;
  /** 데뷔조 셀렉(DEC-081). */
  select: {
    count: number; questions: number; skillBelowCeiling: [number, number]; words: [number, number];
    skew: { base: number; perLevel: number; floor: number; impressionExtra: number };
    bias: Record<string, number>;
    answerBands: { low: number; high: number };
  };
  street: { minutes: number; cost: number; scoutXp: number; sizeShift: [number, number]; skillBelowCeiling: [number, number] };
  audition: { fee: number; count: [number, number]; scoutXp: number; skillBelowCeiling: [number, number] };
  released: { minutes: number; need: Record<string, number>; networkXp: number; skillBelowCeiling: [number, number]; memoryTag: string; memoryImportance: 1 | 2 | 3 | 4 };
  debutTeamSize: number;
  /** 새 저장(fixed4, DEC-116)의 데뷔조 인원 */
  debutTeamSizeFixed4: number;
  posterAt: { eval: number; debut: number };
  checkpoints: { day: number; name: string; target: number; debut?: boolean }[];
  /** DEC-205 월말 평가에서 먼저 나가기로 고른 멤버에게 오르는 값 */
  evalFirst: { motivation: number };
  /** 데뷔 평가 연장. ease = 연장 한 번마다 데뷔 평가 기준을 낮추는 양(최대 easeMax, DEC-094). */
  extension: { days: number; trustPenalty: number; ease?: number; easeMax?: number };
  /** DEC-128 데뷔 평가 둘째 기준(인기). 새 저장만. */
  debutTraining: { days: number; perDay: number; max: number; popularity: number };
  debutStage: { popularity: number; ease: number; easeMax: number };
  prologueAptBonus: number;
  scoutWindow: number[];
  /** 보충 후보 한 명에게 물을 수 있는 면접 질문 수(길마다). */
  castQuestions: Record<'street' | 'audition' | 'released', number>;
  debutComebackOffset: number;
  /** 7일째 대표 첫 주 보고. */
  weekReport: { day: number; trustScale: number; trustMax: number; busyCards: number; stateBands: { low: number; high: number } };
}

/** 공백기 · 활동기 달력(con-05-offseason-rules §1 가안). PR #237부터 두 구간 모두 하루 모드 주간표로 돈다. */
export interface OffseasonRules {
  calendar: { prepDays: number; activeDays: number };
}

/** 주간 운영 값(rules.json studio). leadByGoal = 주간 목표마다 중심 멤버 id(빈 칸 = 없음). */
export interface StudioRules {
  firstDay: number; recordingDay: number; parallelMinutes: number; pointScale: number; parallelGrowth: number; eventGrowth: number; eventRate: number;
  specialRate: number;  specialStamina: number; opportunityDay: number; specialLevels: number[]; lowStamina: number; tiredStamina: number; examLead: number;
  parallelFatigue: number; parallelRest: number; sceneStartDay: number; sceneGap: number; requestWeeks: number[]; interruptAfter: number; pairMinutes: number; repeatLimit: number;
  independentAfter: number; archiveWeeks: number; leadByGoal: string[];
}

export const RULES: Rules = {
  groupLevel: rulesJson.groupLevel.value,
  duo: rulesJson.duo.value,
  managerAge: v(r.managerAge),
  decay: v(r.relations.decay),
  hiLo: v(r.relations.hiLo),
  guardThaw: v(r.relations.guardThaw),
  openUp: v(r.relations.openUp),
  guardCrackBands: v(r.relations.guardCrackBands),
  soulmate: v(r.relations.soulmate),
  loyalBands: v(r.relations.loyalBands),
  tags: v(r.relations.tags),
  memoryLifetime: v(r.memory.lifetimeDays),
  bandEdges: v(r.member.bandEdges),
  potentialSize: v(r.member.potentialSize),
  potentialLean: v(r.member.potentialLean),
  seedSizeRule: v(r.member.seedSizeRule),
  growth: { ...v(r.member.growth), practice: v(r.member.practiceGrowth), content: v(r.member.contentGrowth), band: v(r.member.gainBand) } as Rules['growth'],
  stateDrift: v(r.member.stateDrift),
  incidents: v(r.incidents.limits),
  contractYears: v(r.contract.years),
  workdayMinutes: v(r.time.workdayMinutes),
  dayStartMinute: v(r.time.dayStartMinute),
  realMsPerGameHour: v(r.time.realMsPerGameHour),
  skillLevels: v(r.manager.skillLevels),
  judge: v(r.manager.judge),
  gradeScale: v(r.manager.gradeScale),
  idol: {
    monthDays: v(r.idol.monthDays),
    keepMargin: v(r.idol.keepMargin),
    confirmMonths: v(r.idol.confirmMonths),
    replaceGap: v(r.idol.replaceGap),
    windowDays: v(r.idol.windowDays),
  },
  offseason: Object.fromEntries(Object.entries(r.offseason).map(([k, x]) => [k, v(x)])) as unknown as OffseasonRules,
  notebook: Object.fromEntries(Object.entries(r.notebook).map(([k, x]) => [k, v(x)])) as unknown as NotebookRules,
  hand: Object.fromEntries(Object.entries(r.hand).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as HandRules,
  linkCare: Object.fromEntries(Object.entries(r.linkCare).map(([k, x]) => [k, v(x)])) as unknown as LinkCareRules,
  worldStory: Object.fromEntries(Object.entries(r.worldStory).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldStory'],
  worldMemo: Object.fromEntries(Object.entries(r.worldMemo).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldMemo'],
  worldAsk: Object.fromEntries(Object.entries(r.worldAsk).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldAsk'],
  worldInvite: Object.fromEntries(Object.entries(r.worldInvite).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldInvite'],
  worldPlace: Object.fromEntries(Object.entries(r.worldPlace).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldPlace'],
  worldWeekend: Object.fromEntries(Object.entries(r.worldWeekend).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldWeekend'],
  worldRival: Object.fromEntries(Object.entries(r.worldRival).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldRival'],
  worldWork: Object.fromEntries(Object.entries(r.worldWork).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldWork'],
  worldPair: Object.fromEntries(Object.entries(r.worldPair).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldPair'],
  worldFit: Object.fromEntries(Object.entries(r.worldFit).map(([k, x]) => [k, v(x)])) as unknown as Rules['worldFit'],
  opening: Object.fromEntries(Object.entries(r.opening).map(([k, x]) => [k, v(x)])) as unknown as OpeningRules,
  feed: Object.fromEntries(Object.entries(r.feed).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as FeedRules,
  company: Object.fromEntries(Object.entries(r.company).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as CompanyRules,
  chat: Object.fromEntries(Object.entries(r.chat).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as ChatRules,
  linkStory: Object.fromEntries(Object.entries(r.linkStory).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as LinkStoryRules,
  profile: Object.fromEntries(Object.entries(r.profile).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as ProfileRules,
  naming: Object.fromEntries(Object.entries(r.naming).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as NamingRules,
  activity: Object.fromEntries(Object.entries(r.activity).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as ActivityRules,
  life: Object.fromEntries(Object.entries(r.life).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as LifeRules,
  team: Object.fromEntries(Object.entries(r.team).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as TeamRules,
  producing: Object.fromEntries(Object.entries(r.producing).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as ProducingRules,
  teasers: Object.fromEntries(Object.entries(r.teasers).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as TeaserRules,
  alumni: Object.fromEntries(Object.entries(r.alumni).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as AlumniRules,
  hint: Object.fromEntries(Object.entries(r.hint).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as HintRules,
  followup: Object.fromEntries(Object.entries(r.followup).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as FollowRules,
  seungjae: Object.fromEntries(Object.entries(r.seungjae).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as SeungjaeRules,
  talk: Object.fromEntries(Object.entries(r.talk).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as TalkRules,
  wallet: Object.fromEntries(Object.entries(r.wallet).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as WalletRules,
  linkVoice: Object.fromEntries(Object.entries(r.linkVoice).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as LinkVoiceRules,
  scriptLog: Object.fromEntries(Object.entries(r.scriptLog).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['scriptLog'],
  returnLoop: Object.fromEntries(Object.entries(r.returnLoop).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as ReturnLoopRules,
  release: Object.fromEntries(Object.entries(r.release).map(([k, x]) => [k, v(x)])) as unknown as ReleaseRules,
  link: Object.fromEntries(Object.entries(r.link).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as LinkRules,
  raising: Object.fromEntries(Object.entries(r.raising).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as RaisingRules,
  recognition: Object.fromEntries(Object.entries(r.recognition).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as RecognitionRules,
  pressure: Object.fromEntries(Object.entries(r.pressure).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as PressureRules,
  signpost: Object.fromEntries(Object.entries(r.signpost).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as SignpostRules,
  support: Object.fromEntries(Object.entries(r.support).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as SupportRules,
  song: Object.fromEntries(Object.entries(r.song).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as SongRules,
  budget: Object.fromEntries(Object.entries(r.budget).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as BudgetRules,
  dorm: Object.fromEntries(Object.entries(r.dorm).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as DormRules,
  weekPlan: r.weekPlan.value,
  callCards: Object.fromEntries(Object.entries(r.callCards).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['callCards'],
  fridayBye: Object.fromEntries(Object.entries(r.fridayBye).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['fridayBye'],
  finale: { screenFans: v<{street:number;poster:number}>(r.finale.screenFans), roadPhotos: v<number>(r.finale.roadPhotos) },
  weekDaily: Object.fromEntries(Object.entries(r.weekDaily).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['weekDaily'],
  memberPractice: Object.fromEntries(Object.entries(r.memberPractice).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['memberPractice'],
  weekendRoom: { rotation: v<string[]>(r.weekendRoom.rotation), xp: v<{outing:number;meeting:number;study:number}>(r.weekendRoom.xp), firstXp: v<{outing:number;meeting:number}>(r.weekendRoom.firstXp) },
  duoPractice: Object.fromEntries(Object.entries(r.duoPractice).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['duoPractice'],
  weekBlocks: Object.fromEntries(Object.entries(r.weekBlocks).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['weekBlocks'],
  studio: v<StudioRules>(r.studio),
  fanWatch: v<Rules['fanWatch']>(r.fanWatch),
  morningCard: Object.fromEntries(Object.entries(r.morningCard).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['morningCard'],
  teamRecord: { floor: v<number>(r.teamRecord.floor) },
  fanEvent: Object.fromEntries(Object.entries(r.fanEvent).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as FanRules,
  post: Object.fromEntries(Object.entries(r.post).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['post'],
  concert: Object.fromEntries(Object.entries(r.concert).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as ConcertRules,
  costumes: Object.fromEntries(Object.entries(r.costumes).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as CostumeRules,
  recordShop: { border: v(r.recordShop.border) as Rules['recordShop']['border'] },
  sound: Object.fromEntries(Object.entries(r.sound).filter(([k]) => !k.startsWith('_')).map(([k, x]) => [k, v(x)])) as unknown as Rules['sound'],
};

/** 시험 전용 값(제품 값 아님). */
export type Fixture = typeof fixtureJson;
export const TEST_FIXTURE: Fixture = fixtureJson;
