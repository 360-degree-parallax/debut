// 주간표(블록) 길 시뮬 — 실제 화면과 같은 길로 데뷔 전부터 1년까지 돈다(2026-12-18, balance-plan §2.11).
// 월요일마다 평일 3블록을 assignBlock으로 고르고 confirmWeek → runWeekdays(화면 runWeek와 같은 길). 카드 보이기(show) · 이틀 묶음 · 블록당 제안 하나가 그대로 걸린다.
// 데뷔 뒤 공백기도 주간표를 쓰고 주말은 개인 일정으로 진행한다. 관계 장면은 첫 답을 고르고 닫는다.
// 사건 답: 열린 선택지 중 무작위(year-sim과 같은 규칙), 기사 사건은 덮기(300만)를 빼고. PULSE 멤버 글 검수: 단서 · 사진 있으면 고쳐서, 아니면 승인. 옛 정책은 POLICY=first(늘 첫 선택지 · 검수 안 함).
// 장면 · 회의 답: 월말 보고 닫기, 데뷔곡 · 역할 · 콘셉트 회의는 year-balance-sim 균형 전략, 연례 초대는 거절, 「할 얘기 있어요」는 첫 이유에 맞는 답 → 가장 싼 조건 → 못 걸면 보냄.
// 방식(STYLE): 0 기본 블록(rules weekBlocks.defaults) · 2 화보 · 동행 제안이 열려 있으면 먼저 · 3 제안 먼저 + 수 · 목은 콘텐츠(라이브 · 숏폼 · 자체 콘텐츠 돌아가며) · 4 콘텐츠만.
// 요일마다 고르는 방식(DEC-210, 월~금): 5 둘이 위주 · 6 넷이(합동) 위주 · 7 섞기(둘이 · 넷이) · 8 개인 연습(참고) · 9 셋 섞기(둘이 · 개인 · 넷이). 위주 = 네 날. 수요일은 모두 같이 자체 콘텐츠(인기를 같은 조건으로). 듀엣 영상이 열리면 5 · 7은 첫 날에 넣음.
// 화면(DEC-210)을 따라 하는 세 사람(추천 계산 core/week-recommend): 10 추천대로(「추천으로 채우기」) · 11 대충 고르기(고르기 화면에 처음 놓인 둘이 연습을 그대로 넣기) · 12 콘텐츠 이틀 섞기(둘이 · 콘텐츠 · 넷이 · 콘텐츠 · 둘이, 체력이 낮으면 휴식).
// DUMP=파일: 둘째 주 월요일 아침 저장을 남김(화면 캡처용).
// BEST=1: 5~8의 개인 · 둘이 연습에서 날마다 예상 성장(익숙함 배율까지)이 가장 큰 종목을 고름(개인 · 둘이에 같은 식). 합동은 댄스뿐이라 고를 것이 없음.
// 모든 방식: 월요일 멤버 상태 띠에 「낮음」이 있으면 금요일 숙소 휴식, 둘 이상이면 수 · 목 자유 시간. 그날이 막히면 그날 블록을 숙소 휴식으로 고쳐 다시 확정.
// 게임 계산은 건드리지 않는다(정책만).
// 쓰는 법: node tools/block-sim.mjs STYLE N OUTFILE [UNTIL=470] [OFFER_FROM]
//   POLICY=first면 옛 정책, SET='키=값;…'이면 rules 값을 바꿔 잼(파일은 안 바꿈).
//   OFFER_FROM을 주면 rules weekBlocks.fromDay.offer만 그 값으로 바꿔 잰다(비교용, 파일은 안 바꿈).
//   SIM_OUT=<tsc로 CommonJS로 옮긴 폴더>를 주면 vite 없이 그 폴더의 .js를 require로 읽는다(virtual:art 등은 따로 막아 둬야 함).
import {createRequire} from 'node:module';
import fs from 'node:fs';
const [styleArg, nArg, outFile, untilArg, offerArg] = process.argv.slice(2);
let server = null;
const OUT = process.env.SIM_OUT;
const require_ = createRequire(import.meta.url);
if (!OUT) { const {createServer} = await import('vite'); server = await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}}); }
const load = async (p) => OUT ? require_(OUT + p.replace(/\.ts$/, '.js')) : server.ssrLoadModule(p);
try {
const { act, newStoryGame, R } = await load('/src/game.ts');
// ROOM=1: 주말을 실제 화면처럼 「매니저의 방」 한 번으로. ROOMXP=old면 DEC-207 전 값
const ROOM = !!process.env.ROOM;
// DRILLWK(ROOM=1과 함께): 월말 평가에서 떨어진 주의 토 · 일. old = DEC-231 전(오전 보충 연습 + 오후 연습 맡기기), news = 방에서 소식, practice = 토요일 방에서 보충 연습
const DRILLWK = process.env.DRILLWK;
const { drillOn } = await load('/src/core/opening.ts');
const { roomDay, roomView } = await load('/src/core/weekend-room.ts');
if (process.env.ROOMXP === 'old') R.weekendRoom.xp = { outing: R.weekPlan.outingXp, meeting: R.weekPlan.meetingXp, study: R.weekPlan.studyXp };
const { scheduleFocus, focusPrompt, resolveFocus, rememberShoot } = await load('/src/core/week-choice.ts');
const { ensureHand } = await load('/src/core/hand.ts');
const { serialize, deserialize } = await load('/src/core/save.ts');
const { openEval, closeWeekReport } = await load('/src/core/opening.ts');
const { openIncidents, incidentDef, optionOpen } = await load('/src/core/incidents.ts');
const { declineCall } = await load('/src/core/chat.ts');
const CHAT = await load('/src/core/chat.ts');
const { finishPersonalDay, personalDay, saveEdit, confirmWeek } = await load('/src/core/week-plan.ts');
const { prepareMissions, chooseMission, finishIntro, recommendMission } = await load('/src/core/mission-flow.ts');
const { draft, available, chooseRoute, dilemma, route, answerCheckIn, pendingCheckIn } = await load('/src/core/studio.ts');
const { openStory, answerStory } = await load('/src/core/studio-events.ts');
const { dueReviews } = await load('/src/core/wordReview.ts');
const TH = await load('/src/core/week-theme.ts'), EV = await load('/src/core/evening.ts'), SW = await load('/src/core/today-swap.ts'), WB = await load('/src/core/week-blocks.ts');
// 월요일 목표 카드(DEC-338): 20 첫 카드 그대로 · 21 평가 집중(실력 · 팀워크 · 제작 카드 먼저) · 22 팬 활동 집중(인지도 · 팬덤 · 사업) · 23 회복 병행(건강 · 관계, 지친 날은 아침에 여유로 바꿈)
// 24 대충 누르는 사람(첫 카드 · 아침 기본값 · 밤 답 없음 · LINK 답 없음) · 25 이득만 보는 사람(평가 카드 · 아침마다 가장 많이 오르는 한 명에게 몰기 · 관계가 오르는 포토카드만 고름). 첫 주는 10과 같음.
// 새 길(20~25)은 화면과 같이: 아침마다 멈춰 포토카드를 고르고 「하루 시작」(confirmMorning), 직접 본 장면 LINK에 첫 답, 밤 저녁 물음에 첫 답(24 제외), 금요일 사진 · 평가 무대. LEAD=low|멤버id면 월요일에 집중해서 키울 멤버를 고름.
// FORCE=주:목표id면 그 주 월요일에 그 카드를 고름(후보에 없으면 끼움. 일정이 닿지 않으면 forceFail). 카드끼리 비교용.
// REPLY=1이면 밤마다 답할 수 있는 LINK에 답함(24 제외, 판 · 날마다 다른 선택지).
// NOEVE=1이면 밤 저녁 물음에 답하지 않음(답이 일정을 바꾸는 몫을 가르기용).
const GOAL = { 20: [], 21: ['실력', '팀워크', '제작'], 22: ['인지도', '팬덤', '사업'], 23: ['건강', '관계'], 24: [], 25: ['실력', '팀워크', '제작'] };
const { closeNotebook, openReport } = await load('/src/core/notebook.ts');
const { morningKinds } = await load('/src/core/morning.ts');
const { mockOpen } = await load('/src/core/signpost.ts');
const { memberChips } = await load('/src/core/today.ts');
const { issue, launch, rest: restJob } = await load('/src/core/studio.ts');
const { answerTier, chooseCut, cutOptions, financeOptions, takeFinance } = await load('/src/core/company.ts');
const { seenView, seenOptions, isSeenThread } = await load('/src/core/seen.ts');
const { morningPromise, seenNight } = await load('/src/core/seen-night.ts');
const { photos, shotName } = await load('/src/core/album.ts');
const { byeDue, startBye, byeScenes, byeActive, advanceBye, pickShot, answerStay, finishBye } = await load('/src/core/friday-bye.ts');
const { lineup } = await load('/src/core/month-eval.ts');
const { pendingLife } = await load('/src/core/life-night.ts');
const { LIFE_TEXT } = await load('/src/core/life.ts');
const { moneyBlock } = await load('/src/core/exit.ts');
const { recommendParts, songMeetingOpen } = await load('/src/core/song.ts');
const { roleMeetingOpen, PART_AXES } = await load('/src/core/team.ts');
const { conceptMeetingOpen, conceptMeetingView } = await load('/src/core/concept.ts');
const { groupVoteOpen } = await load('/src/core/naming.ts');
const { weekendInvite, answerWeekend } = await load('/src/core/weekend.ts');
const { assignBlock, blockOptions, BLOCKS, WEEKDAYS } = await load('/src/core/week-blocks.ts');
const { growthAmount } = await load('/src/core/effects.ts');
const { savePracticeFocus, FOCI, FOCUS_SKILL } = await load('/src/core/week-blocks.ts');
const { duoSplits } = await load('/src/core/duo-practice.ts');
const { pairKey } = await load('/src/core/model.ts');
const BEST = process.env.BEST === '1';
const { recommendWeek, dayStart } = await load('/src/core/week-recommend.ts');
const SCREEN = { 10: 'rec', 11: 'lazy', 12: 'content', 20: 'rec', 21: 'rec', 22: 'rec', 23: 'rec', 24: 'rec', 25: 'rec' };
// PMULT · DMULT: 연습 성장 배율 · 보충 연습 배율을 바꿔 잼
if (process.env.PMULT) R.growth.practice.mult = Number(process.env.PMULT);
if (process.env.DMULT) R.growth.practice.drillMult = Number(process.env.DMULT);
const DAILY_PLAN = { 5: ['duo','duo','letter','duo','duo'], 6: ['joint','joint','letter','joint','joint'], 7: ['duo','joint','letter','duo','joint'], 8: ['practice','practice','letter','practice','practice'], 9: ['duo','practice','letter','joint','duo'] };
const {bondView}=await load('/src/core/bond-scenes.ts');
const { currentField, chooseField } = await load('/src/core/personal-settlement.ts');
const { currentResponse, respond: respondFandom, dismissResponse } = await load('/src/core/fandom-response.ts');
const { currentPromise, decidePromise, dismissPromise } = await load('/src/core/fandom-promise.ts');
const { currentRepair, chooseRepair, dismissRepair } = await load('/src/core/fandom-repair.ts');
const {runWeekdays,nextDay,needsChoice} = await load('/src/core/week-auto.ts');
const { pendingActivity, markSeen } = await load('/src/core/activity.ts');
const { finishShowDay } = await load('/src/core/stage-day.ts');
const { placeFixed, SLOTS } = await load('/src/core/hand.ts');
const { RULES, TEST_FIXTURE: F } = await load('/src/core/config.ts');
const { board } = await load('/src/core/week-ac.ts');
const { bundle } = await load('/src/core/week-grid.ts');
const { openTasks, reviewPlan, reviewDraft, privateDraft } = await load('/src/core/feed.ts');
// DAILY=1이면 화면의 「하루씩」 길(DEC-197): 확정 뒤 하루 마감 직전에서 멈추고 nextDay로 넘김. 사건은 화면에서 답할 수 있는 때에만 답함.
const DAILY = process.env.DAILY === '1';
// MORNING=lead: 아침마다 각자 연습 반나절에 실력 평균이 가장 낮은 한 사람을 앞에 세움(DEC-319 1.3 · 0.9배). best = 가장 높은 사람. visit = 추천 그대로 두고 방만 고름(약속한 방 먼저, 없으면 번갈아), 직접 본 장면 LINK에 첫 답(DEC-341)
const MORNING = process.env.MORNING;
const { halfDetail, HALVES, setPair, setSolo, soloRows, morningOpen, confirmMorning, visitRooms } = await load('/src/core/morning-detail.ts');
const { dayCards } = await load('/src/core/morning-card.ts');
const { picksNow } = await load('/src/core/morning-detail.ts');
const pickLead = (s) => {
  const avg = (m) => m.skills.vocal + m.skills.dance + m.skills.rap;
  const lead = s.members.reduce((a, m) => ((MORNING === 'best' ? avg(m) > avg(a) : avg(m) < avg(a)) ? m : a)).id;
  if (MORNING !== 'visit') for (const h of HALVES) if (halfDetail(s, draft(s, R), R, h).kind === 'solo') setSolo(s, R, h, lead);
  const vow = morningPromise(s, R);
  if (vow?.change) { s.__vow = (s.__vow ?? 0) + 1; setPair(s, R, visitRooms(s, draft(s, R), R)[vow.room].ids, 'vocal'); } // 「보컬로 바꾸고 만나기」
  const why = morningOpen(s, R) ? confirmMorning(s, R, visitRooms(s, draft(s, R), R).length ? morningPromise(s, R)?.room ?? s.day % 2 : undefined) : '';
  if (why) throw Error('morning ' + s.day + ' ' + why);
};
const style = Number(styleArg), N = Number(nArg), UNTIL = Number(untilArg || 470);
const NEW = style >= 20, VISIT = MORNING === 'visit' || NEW, LAZY = style === 24;
// 새 아침: 화면(MorningDetail)처럼 골라 둔 카드로 시작. 25는 각자 연습의 한 명을 고르고 관계가 오르는 카드를 앞에 놓음
const pickCards = (s) => {
  if (!morningOpen(s, R)) return;
  if (style === 25) for (const h of HALVES) if (halfDetail(s, draft(s, R), R, h).kind === 'solo') { const best = soloRows(s, R, F, h).filter((r) => r.lead).sort((a, b) => b.by - a.by)[0]; if (best) setSolo(s, R, h, best.lead); }
  const w = draft(s, R), vow = morningPromise(s, R), ids = vow?.room === undefined ? undefined : visitRooms(s, w, R)[vow.room]?.ids;
  const picks = picksNow(s, w, R, dayCards(s, w, R), ids);
  if (style === 25) for (const half of HALVES) {
    const h = dayCards(s, w, R, picks).find((x) => x.half === half);
    const c = h?.kind === 'pick' ? h.cards.filter((c) => c.gain).sort((a, b) => a.from - b.from)[0] : undefined;
    if (c) picks[half] = c.id;
  }
  const why = confirmMorning(s, R, picks);
  if (why) throw Error('cards ' + s.day + ' ' + why);
};
const POLICY = process.env.POLICY ?? 'player'; // player(기본: 기사는 안 덮음 · 검수함) · random(year-sim처럼 덮기도 무작위 · 검수함) · first(2026-12-18 첫 판 정책: 늘 첫 선택지 · 검수 안 함)
if (offerArg !== undefined) R.weekBlocks.fromDay.offer = Number(offerArg);
// SET='a.b.c=값;…'이면 그 rules 값만 바꿔 잰다(후보 비교용, 파일은 안 바꿈). 예: SET='company.activityPerMonth.신생=250000'
for (const kv of (process.env.SET ?? '').split(';').filter(Boolean)) {
  const [path, v] = kv.split('='); const keys = path.split('.'); let o = R;
  for (const k of keys.slice(0, -1)) o = o[k];
  if (!(keys.at(-1) in o)) throw Error('SET 키 없음: ' + path);
  o[keys.at(-1)] = Number(v);
}
const snap = (s) => ({ day: s.day, money: s.company?.balance ?? null, pop: s.group?.popularity, fandom: s.group?.fandom, trust: s.company?.trust,
  mem: s.members.map((m) => ({ id: m.id, sk: Object.fromEntries(['vocal', 'dance', 'rap', 'stage', 'variety', 'allure', 'comm'].map((k) => [k, Math.round((m.skills?.[k] ?? 0) * 10) / 10])),
    st: { stamina: m.state?.stamina, mental: m.state?.mental, motivation: m.state?.motivation }, rel: s.rel?.mgr?.[m.id] ? { chemi: s.rel.mgr[m.id].chemi, rapport: s.rel.mgr[m.id].rapport, guard: s.rel.mgr[m.id].guard } : null })) });
function run(seed) {
  let s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = 7; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning';
  s.calendar = { comebacks: [], day0Weekday: 0 }; s.firstWeek08 = { personal: [] };
  const out = { seed, style, error: null, evals: [], snaps: [], debutDay: null, weeks: 0, stops: {}, blocks: {}, jobs: {}, fieldM1: 0, weekendDays: 0 };
  // 사건 답: year-sim(debut-sim answer)처럼 열린 선택지 중 무작위(판마다 같은 난수). POLICY=first면 옛 정책(늘 첫 선택지 — 기사는 늘 300만 들여 덮음).
  let rs = (seed * 2654435761) % 2147483647 || 1;
  const pick = (n) => { rs = (rs * 48271) % 2147483647; return rs % n; };
  const respond = () => {
    for (const i of openIncidents(s)) {
      const def = incidentDef(i.id);
      let opts = def?.options.filter((x) => optionOpen(s, x, R)) ?? [];
      // 기사(press) 사건은 덮기(300만 · 다시 터짐)를 빼고 밝히기 · 기다리기 중에서(POLICY=random이면 덮기도 섞음, year-sim과 같음)
      if (POLICY === 'player' && def?.press) opts = opts.filter((x) => x.id !== 'cover');
      const o = POLICY === 'first' ? opts[0] : opts[pick(opts.length || 1)];
      if (o) act.choose(s, i.uid, o.id);
    }
    if (s.chat?.call) declineCall(s, R);
    // PULSE 멤버 글 검수: 단서(위험 이유)나 사진 첨부가 있으면 고쳐서 올리기, 아니면 그대로 승인. 비공개 사진 원고는 사진 빼고 고침.
    // POLICY=first면 옛 정책(검수 안 함 → 기한이 지나 원문 자동 공개, 위험 글은 여론 −1씩).
    if (POLICY !== 'first') for (const t of openTasks(s)) {
      if (t.kind !== 'draft') continue;
      const p = reviewPlan(s, t.uid); if (!p) continue;
      const priv = privateDraft(t), want = priv || p.clues.length || p.cutId ? 'fix' : 'ok';
      const e = reviewDraft(s, R, t.uid, want, false, priv ? 'omit' : undefined);
      if (e && want === 'fix') reviewDraft(s, R, t.uid, 'ok');
      out.reviews = (out.reviews ?? 0) + 1;
    }
  };
  const housekeeping = () => {
    // 검증용 선택 정책. 결과 화면도 실제 명령으로 닫아 다음 날로 넘긴다.
    if (currentField(s)) chooseField(s, s.day, 'learn');
    const response = currentResponse(s);
    if (response) {
      if (!response.choice) respondFandom(s, response.key, 'protect');
      dismissResponse(s, response.key);
    }
    const promise = currentPromise(s);
    if (promise) {
      if (!promise.result && !promise.moving) decidePromise(s, promise.key, 'keep');
      dismissPromise(s, promise.key);
    }
    const repair = currentRepair(s);
    if (repair) {
      if (repair.stage === 'open') chooseRepair(s, repair.key, 'skip');
      else if (repair.stage === 'asked') chooseRepair(s, repair.key, 'act');
      dismissRepair(s, repair.key);
    }
    respond();
    if (s.opening?.weekReport && !s.opening.weekReport.closed) closeWeekReport(s);
    if (VISIT) stageEval(s);
    while (openEval(s)) act.closeEval(s);
    if (openReport(s)) closeNotebook(s, R);
    if (mockOpen(s, R)) act.closeMock(s);
    const ops = s.company?.ops ?? s.ops;
    if (s.ops?.offer?.kind === 'tier') answerTier(s, R, true);
    if (s.ops?.offer?.kind === 'restructure') chooseCut(s, R, cutOptions(R)[0].id);
    if (s.ops?.offer?.kind === 'invest' || financeOptions(s, R).some((f) => f.id === 'invest')) takeFinance(s, R, 'invest');
    if (s.ops?.offer) { out.opsLeft = (out.opsLeft ?? 0) + 1; s.ops.offer = null; }
    meetings();
    for (let i = 0, pa; i < 6 && (pa = pendingActivity(s)); i++) pa.kind === 'show' ? finishShowDay(s, R) : markSeen(s, pa.kind); // 방송 날은 기본 엔딩으로(DEC-319: 방송 주도 주간표로 돎)
    // 연례 행사(운동회 · 복면 무대 초대)는 거절 — 옛 하루 길 시뮬이 건드리지 않던 것과 같게 둔다.
    for (let i = 0, sc; i < 6 && (sc = pendingLife(s)); i++) {
      if (sc.kind === 'bond') {
        const view = bondView(s);
        if (!view.done) act.life.bondPick(s, view.choices[0].id);
        act.life.bondClose(s);
        continue;
      }
      if (sc.kind === 'seen') { if (!seenView(s).done) act.life.seenPick(s, seed % 2); act.life.seenClose(s); continue; } // 직접 본 장면(DEC-341)
      if (sc.kind === 'exit') {
        // 「할 얘기 있어요」: 첫 이유에 맞는 답 → 실패하면 가장 싼 계약 조건 → 못 걸면 보냄. 실제 화면에서는 주간 진행이 여기서 멈춘다.
        const ex = s.life.exit, T = LIFE_TEXT.exit;
        if (ex.step === 'talk') { const fit = T.reasons[ex.reasons[0]]?.fit; const o = T.talk.find((x) => x.id === fit) ?? T.talk.find((x) => x.right) ?? T.talk[0]; act.life.talk(s, o.id); out.exits = (out.exits ?? 0) + 1; }
        else if (ex.step === 'money') { const c = R.life.exit.money.cost; const k = ['share', 'rest', 'solo'].filter((x) => !moneyBlock(s, x, R)).sort((a, b) => (c[a] ?? 0) - (c[b] ?? 0))[0] ?? 'let'; act.life.money(s, k); out.exitMoney = (out.exitMoney ?? 0) + 1; if (k === 'let') out.exitLeft = (out.exitLeft ?? 0) + 1; }
        else act.life.closeExit(s);
        continue;
      }
      if (sc.kind === 'sportsInvite') act.life.sports(s, sc.e.key, []);
      else if (sc.kind === 'maskedOffer') act.life.masked(s, sc.s.id, []);
      else if (sc.kind === 'maskedLeak') act.life.leak(s, sc.s.id, 'ignore');
      else act.life.seen(s, sc);
      out.life = (out.life ?? 0) + 1;
    }
  };
  // 사건 집계: uid → 마지막 상태(done = 고름 · expired = 기본값 처리)
  const seen = new Map();
  const tally = () => { for (const i of s.incidents) seen.set(i.uid, [i.id, i.status, i.day % 7]); };
  // 금요일 사진과 월말 평가 무대(DEC-343): 화면과 같은 길로 고르고 닫음. 사진은 판마다 다른 것, 순서도 판마다 다르게
  const fridayPhoto = (x) => {
    if (!byeDue(x) || !startBye(x, R)) return;
    (out.shots ??= []).push(x.fridayBye.shots?.length ?? 0);
    for (let i = 0; i < 12 && byeActive(x); i++) {
      const b = x.fridayBye, sc = byeScenes(b)[b.at];
      if (sc?.kind === 'album') pickShot(x, b.shots[seed % b.shots.length].day);
      if (sc?.kind === 'stay') answerStay(x, R, seed % 2);
      if (!sc || sc.kind === 'memo') break;
      advanceBye(x, b.at);
    }
    finishBye(x);
  };
  const stageEval = (x) => {
    const e = x.opening?.evals?.find((v) => v.day === x.day && v.month?.staged && !v.seen);
    if (!e) return;
    act.evalStart(x);
    const m = e.month, list = photos(x), p = list[seed % (list.length + 1)];
    act.evalFirst(x, lineup(m)[seed % 4]);
    act.evalPhoto(x, p?.day ?? null);
    act.evalGo(x);
    act.evalSkip(x);
    if (m.stage !== 'result') throw Error('평가 무대 ' + m.stage);
    act.closeEval(x);
    out.stage = { album: list.map((v) => shotName(x, v)), cut: shotName(x, m.cut), first: m.first };
  };
  const K = out.track = { rel: {}, first: {}, minSt: 100, lowDays: 0, days: 0, minBal: Infinity, trust: {}, visitGain: 0, weeks: [] };
  const track = (x) => {
    const d = x.day + 1;
    K.days++; const st = Math.min(...x.members.map((m) => m.state.stamina));
    K.minSt = Math.min(K.minSt, st); if (st < 25) K.lowDays++;
    K.minBal = Math.min(K.minBal, x.company.balance);
    for (const m of x.members) {
      const r = x.rel?.mgr?.[m.id]; if (!r) continue;
      const f = (K.first[m.id] ??= {});
      for (const [ax, at] of [['rapport', 40], ['rapport', 60], ['rapport', 80], ['chemi', 40], ['chemi', 60]]) if (r[ax] >= at) f[ax + at] ??= d;
    }
    const sync = Object.values(x.duoSync ?? {});
    if (sync.some((e) => e.opened)) K.first.duoFull ??= d;
    if (sync.some((e) => e.video)) K.first.duoVideo ??= d;
    K.first.duoAll = sync.filter((e) => e.opened).length;
    if ([13, 27, 55, 83, 111, 167, 363].includes(x.day)) {
      K.trust[x.day] = x.company.trust;
      K.rel[x.day] = Object.fromEntries(x.members.map((m) => [m.id, { ...x.rel.mgr[m.id] }]));
    }
    K.visitGain = (x.visits ?? []).length ? K.visitGain + (x.visits ?? []).filter((v) => v.day === x.day && v.gain).length : K.visitGain;
  };
  const night = (x) => {
    if (process.env.REPLY === '1' && !LAZY) for (const t of [...(x.chat?.threads ?? [])]) if (t.status === 'wait') { const o = CHAT.threadOptions(x, t); if (o.length) act.chat.reply(x, t.id, o[(seed + x.day) % o.length].id); }
    track(x);
    // 그날 도착해 하루 화면 전에 이미 읽씹 처리된 톡
    for (const t of x.chat?.threads ?? []) if (t.status === 'ignored' && Math.floor(t.at / 1440) === x.day) out.sameDayIgnored = (out.sameDayIgnored ?? 0) + 1;
    out.endMinute = Math.max(out.endMinute ?? 0, x.minute);
    tally(); respond(); tally();
    if (!personalDay(x) && !dueReviews(x).length && x.studio?.mission) { const e = openStory(x, R); if (e?.options) answerStory(x, e.id, e.source, (seed + x.day) % 2); }
    rememberShoot(x);
    if (VISIT) seenNight(x, R);
    if (x.day % 28 === 27 || x.day === 83) out.snaps.push(snap(x));
  };

  // 데뷔 준비 회의(데뷔곡 · 역할 · 콘셉트 · 그룹명 투표): year-balance-sim의 균형 전략과 같은 답. 옛 하루 길 시뮬은 이 회의를 안 풀었음.
  const meetings = () => {
    for (let k = 0; k < 12; k++) {
      let did = false;
      const bestParts = () => Object.fromEntries(PART_AXES.map((ax) => { const best = [...s.members].sort((a, b) => b.skills[ax] - a.skills[ax])[0]; return [ax, Object.fromEntries(s.members.map((m) => [m.id, m.id === best.id ? '메인' : '서브']))]; }));
      const sg = s.song;
      if (sg) {
        let e = 'x';
        if (sg.stage === 'demo' && sg.cands[0]) e = act.song.demo(s, sg.cands[0]);
        else if (sg.stage === 'arrange') e = act.song.arrange(s, 'original');
        else if (sg.stage === 'parts') e = act.song.parts(s, recommendParts(s));
        else if (sg.stage === 'take') e = act.song.take(s, 'keep');
        else if (sg.stage === 'summary') e = act.song.summary(s) ? null : 'x';
        else if (sg.stage === 'review') e = act.song.keep(s, R.song.keepIds[0]);
        if (e === null) did = true;
      }
      if (roleMeetingOpen(s)) {
        const center = [...s.members].sort((a, b) => b.skills.allure + b.skills.stage - (a.skills.allure + a.skills.stage))[0];
        act.team.roles(s, { leader: s.members[0].id, center: center.id, parts: bestParts() }); did = true;
      }
      const cm = conceptMeetingOpen(s);
      if (cm) {
        const v = conceptMeetingView(s); let e = null;
        if (cm.step === 'center') { const cid = v?.members.find((m) => m.center)?.id ?? s.members[0].id; e = act.team.center(s, cid, null); if (e && e.includes('메인')) e = act.team.center(s, cid, bestParts()); }
        else if (cm.step === 'budget') { const want = s.company.balance > 12000000 ? 'normal' : 'basic'; e = act.team.budget(s, want); if (!e && s.team?.meeting?.step === 'budget') { e = act.team.budget(s, 'basic'); } }
        else if (cm.step === 'concept') e = act.team.concept(s, 'members', v?.cards[0]?.id ?? null);
        else if (cm.step === 'title') e = act.team.title(s, v?.titles[0]?.id ?? 'ballad');
        else act.team.close(s);
        if (e) { out.meetErr = (out.meetErr ?? 0) + 1; act.team.close(s); if (cm.step !== 'done' && s.team) s.team.meeting = null; }
        did = true;
      }
      if (groupVoteOpen(s)) { act.nameGroup(s, 0); did = true; }
      if (!did) break;
    }
  };
  const Y = out.year = { months: [], negDays: 0, minBal: Infinity, atDebut: null, firstWinDay: null, tierUps: [] };
  let lastDay = s.day;
  const yearTick = () => {
    const d = s.company?.debutDay;
    if (typeof d === 'number' && s.day >= d) {
      if (Y.atDebut === null) Y.atDebut = s.company.balance;
      if (s.company.balance < 0) Y.negDays += s.day - lastDay;
      if (s.company.balance < Y.minBal) { Y.minBal = s.company.balance; Y.minDay = s.day; }
    }
    lastDay = s.day;
    const last = s.ops?.history.at(-1);
    if (last && !Y.months.some((x) => x.day === last.day)) Y.months.push({ day: last.day, net: last.net, bal: s.company.balance, inc: last.income, sp: last.spend, mode: s.mode, tier: last.tier, pop: s.group.popularity, fandom: s.group.fandom, opinion: s.group.opinion });
    if (Y.firstWinDay === null) { const w = s.activity?.ranks.find((r) => r.win); if (w) Y.firstWinDay = w.day; }
    if (s.ops?.offer?.kind === 'tier') Y.tierUps.push(s.day + ':' + s.ops.offer.to);
  };
  const hooks = {
    start: (x) => { act.start(x); scheduleFocus(x, R); },
    finish: (x) => {
      for (let i = 0; i < 25 && x.phase === 'running'; i++) {
        respond();
        const f = focusPrompt(x, R);
        if (f) resolveFocus(x, R, f.options[0]?.id);
        else if (pendingCheckIn(x)) answerCheckIn(x, R, false);
        act.finishAll(x);
      }
    },
    endDay: (x) => {
      night(x);
      out.minStamina = Math.min(out.minStamina ?? 100, ...x.members.map((m) => m.state.stamina)); out.minBalance = Math.min(out.minBalance ?? Infinity, x.company.balance);
      if (x.day % 7 < 5) for (const h of WB.halfViews(x, { ...draft(x, R), plan: undefined }, R, x.day % 7)) { const id = h.act || 'etc'; (out.acts ??= {})[id] = (out.acts[id] ?? 0) + 1; }
      if (GOAL[style] && !LAZY && !process.env.NOEVE) {
        EV.eveNight(x, R); const v = EV.eveView(x, R, F), o = v?.pick === undefined ? v?.options[0] : undefined;
        if (o) { if (EV.answerEve(x, R, F, o.act)) throw Error('eve ' + x.day); out.eves = (out.eves ?? 0) + 1; }
      }
      act.endDay(x); return true;
    },
  };
  const debuted = () => s.company?.debutDay != null || s.phase === 'debut' || s.mode === 'activity';
  const weekSnap = (x) => ({ day: x.day, sk: x.members.map((m) => [m.skills.vocal, m.skills.dance, m.skills.rap, m.skills.allure, m.skills.stage, m.skills.variety]), pop: x.group.popularity, fan: x.group.fandom, op: x.group.opinion,
    bal: x.company.balance, trust: x.company.trust, st: x.members.map((m) => m.state.stamina), mental: x.members.map((m) => m.state.mental), mot: x.members.map((m) => m.state.motivation),
    rap: x.members.map((m) => x.rel.mgr[m.id]?.rapport ?? 0), chemi: x.members.map((m) => x.rel.mgr[m.id]?.chemi ?? 0), guard: x.members.map((m) => x.rel.mgr[m.id]?.guard ?? 0),
    sync: Object.values(x.duoSync ?? {}).reduce((a, e) => a + e.n + (e.opened ? 5 : 0), 0), mxp: Object.values(x.manager.xp ?? {}).reduce((a, b) => a + b, 0), avg: x.members.reduce((a, m) => a + m.skills.vocal + m.skills.dance + m.skills.rap, 0) / x.members.length / 3 });
  const planWeek = () => {
    K.weeks.push(weekSnap(s));
    prepareMissions(s, R);
    if (GOAL[style]) {
      TH.prepareThemes(s, R, F);
      const cards = s.studio?.mission?.cards ?? [];
      const [fw, fid] = (process.env.FORCE ?? '').split(':'), forced = fid && Number(fw) === s.studio?.week;
      if (forced && !cards.some((c) => c.id === fid)) {
        if (TH.goalPlan(s, draft(s, R), R, F, { id: fid }).ok) { cards.push({ id: fid, why: 'plain', title: TH.themeTitle(fid) }); if (s.studio.mission) s.studio.mission.cards = cards; }
        else out.forceFail = 'no plan';
      }
      if (cards.length) {
        const c = (forced && cards.find((c) => c.id === fid)) || cards.find((c) => GOAL[style].includes(TH.goalOf(c.id).line)) || cards[0];
        const lead = process.env.LEAD === 'low' ? [...s.members].sort((a, b) => (a.skills.vocal + a.skills.dance + a.skills.rap) - (b.skills.vocal + b.skills.dance + b.skills.rap))[0].id : process.env.LEAD;
        if (forced) out.forced = c.id === fid;
        const e = TH.startTheme(s, R, F, c.id, true, lead);
        if (e) throw Error('theme ' + s.day + ' ' + e);
        finishIntro(s.studio);
        if (!TH.goTheme(s, R)) throw Error('go ' + s.day + ' ' + c.id);
        (out.goals ??= []).push([s.studio.week, c.id, c.why, cards.length]); out.weeks++;
        return;
      }
      out.noCards = (out.noCards ?? 0) + 1;
    }
    const m = s.studio?.mission;
    if (m && SCREEN[style]) { const id = !m.selected && recommendMission(s, s.studio, R); if (id) chooseMission(s, id, R); finishIntro(s.studio); }
    else if (m && !m.chosen) { const ids = m.slate.ids.filter((x) => !m.blocked.includes(x)); if (ids.length) chooseMission(s, ids[(seed + s.day) % ids.length], R); finishIntro(s.studio); }
    const base = draft(s, R);
    let w = base;
    const daily = DAILY_PLAN[style];
    const screen = SCREEN[style];
    if (screen === 'rec') {
      const r = recommendWeek(s, w, R, F);
      w = r.next;
      if (r.error) out.blocks['err:rec'] = (out.blocks['err:rec'] ?? 0) + 1;
    } else if (screen) for (let d = 0; d < 5; d++) {
      const at = dayStart(s, w, R, F, d);
      const low = at.at.members.some((m) => m.state.stamina < R.studio.lowStamina);
      const ids = screen === 'lazy' ? ['duo', 'practice', 'dorm'] : [low ? 'dorm' : ['duo', 'letter', 'joint', 'letter', 'duo'][d], 'practice', 'dorm'];
      for (const id of ids) {
        const r = assignBlock(s, w, R, d, id, undefined, at.duo, at.focus);
        if (r.error) continue;
        w = r.next; out.blocks[id] = (out.blocks[id] ?? 0) + 1;
        break;
      }
    }
    if (daily) {
      const low = memberChips(s, R).filter((m) => m.low).length;
      let video = style === 5 || style === 7 || style === 9;
      // BEST: 이번 주를 짜며 익숙함 · 호흡이 어떻게 바뀔지 따라감
      const fam = Object.fromEntries(s.members.map((m) => [m.id, Object.fromEntries(FOCI.map((f) => [f, s.raising?.fam?.[m.id]?.['train_solo:' + FOCUS_SKILL[f]]?.n ?? 0]))]));
      const gauge = Object.fromEntries(Object.entries(s.duoSync ?? {}).map(([k, e]) => [k, e.n]));
      const mults = R.raising.familiarity.mults, mult = (n) => mults[Math.min(n, mults.length - 1)];
      const score = (m, f) => growthAmount(s, m.id, FOCUS_SKILL[f], 1, R) * (mult(fam[m.id][f]) + mult(fam[m.id][f] + 1));
      const best = (xs, v) => xs.reduce((a, x) => (v(x) > v(a) ? x : a));
      const member = (id) => s.members.find((m) => m.id === id);
      const bestSolo = () => Object.fromEntries(s.members.map((m) => [m.id, best(FOCI, (f) => score(m, f))]));
      const bestDuo = () => {
        const plans = duoSplits(s).map((pairs, split) => {
          let total = 0;
          const focus = pairs.map(([a, b]) => {
            const burst = (gauge[pairKey(a, b)] ?? 0) === R.duoPractice.max - 1 ? R.duoPractice.burstMult : 1;
            const value = (f) => burst * [a, b].reduce((n, id) => n + score(member(id), f) * (member(id).skills[FOCUS_SKILL[f]] < member(id === a ? b : a).skills[FOCUS_SKILL[f]] ? 1 + R.duoPractice.lowBonus : 1), 0);
            const f = best(FOCI, value); total += value(f); return f;
          });
          return { split, focus, total };
        });
        return plans.length ? best(plans, (p) => p.total) : undefined;
      };
      const after = (id, plan) => {
        const used = {};
        if (id === 'practice') { const f = BEST ? bestSolo() : s.practiceFocus ?? {}; for (const m of s.members) used[m.id] = f[m.id]; }
        if (id === 'duo' && plan) duoSplits(s)[plan.split].forEach(([a, b], i) => { used[a] = used[b] = plan.focus[i]; const k = pairKey(a, b); gauge[k] = ((gauge[k] ?? 0) + 1) % R.duoPractice.max; });
        const rested = id === 'dorm' || id === 'free';
        for (const m of s.members) for (const f of FOCI) fam[m.id][f] = used[m.id] === f ? Math.min(4, fam[m.id][f] + 2) : Math.max(0, fam[m.id][f] - (rested ? 2 : 1));
      };
      for (let d = 0; d < 5; d++) {
        const rest = d === 4 && low >= 1 ? 'dorm' : (d === 2 || d === 3) && low >= 2 ? 'free' : undefined;
        let id = rest ?? daily[d];
        if (!rest && video && blockOptions(s, w, R, d, WEEKDAYS).some((o) => o.act.id === 'duovideo' && !o.error)) { id = 'duovideo'; video = false; }
        if (BEST && id === 'practice') savePracticeFocus(s, R, bestSolo());
        const plan = BEST && id === 'duo' ? bestDuo() : undefined;
        let r = assignBlock(s, w, R, d, id, WEEKDAYS, plan);
        if (!r.error) after(id, plan);
        if (r.error) { out.blocks['err:' + id] = (out.blocks['err:' + id] ?? 0) + 1; id = 'practice'; r = assignBlock(s, w, R, d, id, WEEKDAYS); }
        if (!r.error) { w = r.next; out.blocks[id] = (out.blocks[id] ?? 0) + 1; }
      }
    }
    for (let b = 0; !daily && !screen && b < BLOCKS.length; b++) {
      const g = [0, 0, 1, 1, 2][b];
      const opts = blockOptions(s, w, R, b);
      const ok = (id) => opts.some((o) => o.act.id === id && !o.error);
      const content = ['fanlive', 'camera', 'letter'][Math.floor(s.day / 7) % 3];
      const want = style === 2 ? ['photo', 'escort'].find(ok)
        : style === 3 ? (['photo', 'escort'].find(ok) ?? (g === 1 && ok(content) ? content : undefined))
        : style === 4 ? (g === 1 && ok(content) ? content : undefined) : undefined;
      // 쉬는 블록: 월요일 멤버 상태 띠에 「낮음」이 하나라도 있으면 금요일은 숙소 휴식, 둘 이상이면 수·목도 자유 시간(화면에서 보이는 것만 보고 고름).
      const low = memberChips(s, R).filter((m) => m.low).length;
      const rest = g === 2 && low >= 1 ? 'dorm' : g === 1 && low >= 2 ? 'free' : undefined;
      const id = (want && !(g === 2 && low >= 1) ? want : undefined) ?? rest ?? want ?? R.weekBlocks.defaults[g];
      const r = assignBlock(s, w, R, b, id);
      if (!r.error) { w = r.next; out.blocks[id] = (out.blocks[id] ?? 0) + 1; }
      else out.blocks['err:' + id] = (out.blocks['err:' + id] ?? 0) + 1;
    }
    const e = saveEdit(s, draft(s, R), w, R);
    if (e) out.blocks['saveEdit:' + e.slice(0, 20)] = (out.blocks['saveEdit:' + e.slice(0, 20)] ?? 0) + 1;
    for (const c of board(s, s.studio, R)) if (c.job && !c.past) for (const j of bundle(c.job)) {
      out.jobs[j.task] = (out.jobs[j.task] ?? 0) + 1;
      if (s.day < 28 && ['field_shoot', 'field_escort'].includes(j.task)) out.fieldM1++;
    }
    if (!confirmWeek(s, s.studio, R, {daily: DAILY})) throw Error('confirm ' + s.day);
    out.weeks++;
  };
  try {
    let previousDay = -1;
    while (s.day < UNTIL) {
      if (s.day <= previousDay) throw Error('day did not advance: ' + s.day + ' ' + s.phase);
      previousDay = s.day;
      if (debuted() && out.debutDay === null) out.debutDay = s.day;
      yearTick();
      housekeeping();
      ensureHand(s, R);
      if (DRILLWK === 'old' && drillOn(s) && personalDay(s) && s.phase === 'morning') {
        out.weekendDays++; out.drillWeekend = (out.drillWeekend ?? 0) + 1;
        s.hand.slots = { am: { type: 'fixed', task: R.opening.drill.task, approach: R.opening.drill.approach, members: s.members.slice(0, 4).map((m) => m.id), time: R.opening.drill.time, label: '보충 연습', drill: true }, pm: null };
        if (!act.hand.start(s)) throw Error('drill weekend ' + s.day);
        hooks.finish(s); night(s); act.endDay(s);
        continue;
      }
      if (ROOM && roomDay(s, R)) {
        out.weekendDays++;
        const day = s.day;
        act.weekendRoom.open(s);
        if (DRILLWK === 'practice' && act.weekendRoom.drill(s)) { out.drillWeekend = (out.drillWeekend ?? 0) + 1; act.weekendRoom.night(s); }
        else if (s.weekendRoom.now.stage === 'news') act.weekendRoom.go(s);
        const v = roomView(s);
        if (v?.a && !v.now.gain && v.now.stage === 'scene' && act.weekendRoom.answer(s, v.answers.length ? 0 : -1)) out.roomGains = (out.roomGains ?? 0) + 1;
        else if (v?.now.gain && v.now.week === Math.floor(day / 7) && v.now.stage === 'night') { /* 바로 다녀온 소식 */ }
        hooks.finish(s); night(s); act.endDay(s);
        if (s.day === day) throw Error('room ' + day + ' ' + s.phase);
        continue;
      }
      if (personalDay(s)) {
        out.weekendDays++;
        const day = s.day;
        if (!finishPersonalDay(s, R, day)) throw Error('weekend ' + day);
        hooks.finish(s);
        if (s.phase !== 'night') throw Error('wphase ' + day + ' ' + s.phase);
        night(s); act.endDay(s);
        if (day % 7 === 6) s = deserialize(serialize(s));
        continue;
      }
      if (s.phase === 'morning' && !available(s, R)) {
        // 특별 훈련 주간 등 스튜디오가 닫힌 날: 옛 시뮬처럼 하루 손패 길
        out.handDays = (out.handDays ?? 0) + 1;
        for (const slot of SLOTS) if (!s.hand.slots[slot]) placeFixed(s, slot, { type: 'practice' });
        if (!act.hand.start(s)) throw Error('hand ' + s.day + ' ' + s.mode);
        hooks.finish(s);
        if (s.phase !== 'night') throw Error('hphase ' + s.day + ' ' + s.phase);
        night(s); act.endDay(s);
        continue;
      }
      if (s.phase === 'morning' && s.day % 7 >= 5) {
        // 데뷔 뒤 주말: 블록 없이 그날 칸 편성(화면 「자세히」) — 짜인 게 없으면 숙소 휴식
        out.wkendStudio = (out.wkendStudio ?? 0) + 1;
        const w = draft(s, R);
        if (!w.jobs.length || issue(s, w, R)) w.jobs = [restJob()];
        if (!launch(s, w, R, true)) throw Error('wkend launch ' + s.day + ' ' + issue(s, w, R));
        hooks.start(s); hooks.finish(s);
        if (s.phase !== 'night') throw Error('kphase ' + s.day + ' ' + s.phase);
        night(s); act.endDay(s);
        continue;
      }
      if (process.env.DUMP && s.day === 7 && s.phase === 'morning' && seed === 100) fs.writeFileSync(process.env.DUMP, serialize(s));
      if (s.phase === 'morning' && (!s.studio?.plan || s.studio.week !== Math.floor(s.day / 7))) planWeek();
      const from = s.day;
      let guard = 0, r, fixes = 0;
      const dayHooks = MORNING || NEW ? { ...hooks, morning: true } : hooks; // 화요일부터의 아침에도 고르게(DEC-341에서 고침 — 전에는 월요일만)
      // (DAILY) 하루마다 한 바퀴
      do {
        r = (DAILY && r?.stop === 'day' && s.phase === 'night' && nextDay(s, R, dayHooks, s.day)) || runWeekdays(s, R, dayHooks);
        // 근교 여행 날(단체 휴가를 이루는 날)은 쉬는 날로 바꾸지 않음 — 바꾸면 고른 목표가 없어짐
        if (r.stop === 'morning' && style === 23 && !draft(s, R).jobs.some((j) => j.task === 'rest_out') && s.members.some((m) => m.state.stamina < R.studio.tiredStamina)) SW.swapToday(s, R, 'dorm');
        if (r.stop === 'morning') NEW ? pickCards(s) : pickLead(s);
        tally();
        out.stops[r.stop] = (out.stops[r.stop] ?? 0) + 1;
        housekeeping();
        if (VISIT && s.phase === 'night') fridayPhoto(s);
        if (VISIT && !LAZY && s.phase === 'night') for (const t of [...(s.chat?.threads ?? [])]) if (isSeenThread(t) && t.status === 'wait' && seenOptions(s, t).length) act.chat.reply(s, t.id, seenOptions(s, t)[0].id);
        if (pendingCheckIn(s)) answerCheckIn(s, R, false);
        if (weekendInvite(s, R)) answerWeekend(s, R, s.day, false);
        if (s.phase === 'morning' && dilemma(s, draft(s, R), R) && route(draft(s, R)) < 0) { const w = draft(s, R); chooseRoute(s, w, seed % 3, R); s.studio = w; }
        if (r.stop === 'mission') { const m = s.studio?.mission; const ids = m?.slate.ids.filter((x) => !m.blocked.includes(x)) ?? []; if (ids.length) chooseMission(s, ids[(seed + s.day) % ids.length], R); if (s.studio) finishIntro(s.studio); }
        if ((r.stop === 'blocked' || r.stop === 'empty') && s.phase === 'morning' && !available(s, R)) { out.handHandoff = (out.handHandoff ?? 0) + 1; break; } // 활동 고정 일정 날 → 손패 길
        if (r.stop === 'blocked' || r.stop === 'empty') {
          // 그날이 막히면(돈 · 체력 등) 그날 블록을 숙소 휴식으로 바꿔 다시 확정 — 화면에서 플레이어가 고치는 것과 같은 길.
          const why = issue(s, draft(s, R), R) || r.stop;
          out.blockedWhy = out.blockedWhy ?? {}; out.blockedWhy[String(why).slice(0, 30)] = (out.blockedWhy[String(why).slice(0, 30)] ?? 0) + 1;
          const b = s.day % 7;
          const x = assignBlock(s, draft(s, R), R, b, 'dorm', BLOCKS);
          if (x.error || saveEdit(s, draft(s, R), x.next, R) || !confirmWeek(s, s.studio, R) || ++fixes > 3) { if (process.env.DBG) { const w = draft(s, R); console.log(JSON.stringify({ day: s.day, jobs: w.jobs, cal: w.calendar, pm: w.afternoons, note: w.note, wish: w.wish, eve: w.eve, sel: w.mission?.selected, rec: w.receipts.map((r) => [r.day, r.task]), inc: s.incidents.filter((i) => i.status === "open").map((i) => i.id) })); } throw Error(r.stop+" "+s.day+" "+s.mode+" "+why+" "+draft(s,R).jobs.map(j=>j.task)); }
          continue;
        }
      } while (r.stop !== 'weekend' && ++guard < (DAILY ? 30 : 15) && s.day % 7 < 5);
      if (s.day === from && available(s, R)) throw Error(['stuck', s.day, r.stop, s.phase, needsChoice(s,R), pendingLife(s)?.kind, pendingActivity(s)?.kind, ...morningKinds(s,true)].filter(Boolean).join(' '));
    }
  } catch (e) { out.error = String(e.message || e).slice(0, 200); }
  K.endSnap = weekSnap(s);
  out.evals = (s.opening?.evals ?? []).map((e) => ({ name: e.name, day: e.day, pass: e.pass, avg: e.avg, target: e.target, debut: e.debut, stage: e.stage ?? null }));
  out.end = snap(s);
  out.goalLog = s.goalLog ?? [];
  if (out.stage) out.stage.link = s.chat?.threads.filter((t) => t.life?.startsWith('seen:end.')).map((t) => t.life.slice(9)).join() ?? '';
  if (s.seen) out.seen = { ...s.seen, visits: (s.visits ?? []).length, vowChange: s.__vow ?? 0 };
  out.duo = { full: Object.values(s.duoSync ?? {}).filter((e) => e.opened).length, video: Object.values(s.duoSync ?? {}).filter((e) => e.video).length };
  out.managerXp = Math.round(Object.values(s.manager.xp ?? {}).reduce((a, b) => a + b, 0) * 10) / 10;
  out.managerSkills = Object.values(s.manager.skills ?? {}).reduce((a, b) => a + b, 0);
  tally(); out.inc = {};
  for (const [id, status] of seen.values()) { const c = (out.inc[id] ??= { done: 0, expired: 0, open: 0 }); c[status]++; }
  const a = s.activity;
  if (a) { Y.cycles = a.records.map((r) => ({ cycle: r.cycle, bestRank: r.bestRank, nominee: r.nominee, win: r.win, revenue: r.revenue })); Y.awards = a.awards.map((x) => ({ day: x.day, award: x.award, prize: x.prize })); }
  Y.end = s.company.balance; Y.tier = s.company.tier; out.lastDay = s.day; out.mode = s.mode; out.debutFlag = s.company?.debutDay ?? null;
  return out;
}
const rows = [];
const FROM = Number(process.env.FROM ?? 0); // FROM=k면 k번째 시드부터(나눠 돌리기)
for (let i = FROM; i < FROM + N; i++) rows.push(run(100 + 7 * i));
fs.writeFileSync(outFile, JSON.stringify(rows));
console.log('done', rows.length, 'errors', rows.filter((r) => r.error).length, JSON.stringify(rows.filter((r) => r.error).slice(0, 3).map((r) => r.error)));
// 요약(글): 첫 월말 통과 · 27일차 잔고 · 데뷔 평가 첫 시도 · 데뷔한 판의 상 · 데뷔 뒤 잔고가 0 밑으로 간 판
{
  const med = (x) => { const v = x.filter((n) => n != null).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const ev = (r, p) => r.evals.filter((e) => e.name.startsWith(p));
  const m1 = rows.map((r) => ev(r, '첫 월말')[0]).filter(Boolean);
  const d1 = rows.map((r) => ev(r, '데뷔 평가')[0]).filter(Boolean);
  const deb = rows.filter((r) => !r.error && r.debutFlag != null);
  const man = (v) => (v == null ? '-' : Math.round(v / 1e4) + '만');
  console.log(`첫 월말 통과 ${m1.filter((e) => e.pass).length}/${rows.length} · 27일차 잔고 ${man(med(rows.map((r) => r.snaps.find((x) => x.day === 27)?.money)))} · 첫 달 화보 · 동행 ${(rows.reduce((a, r) => a + r.fieldM1, 0) / rows.length).toFixed(1)}회`);
  console.log(`데뷔 평가 첫 시도 ${d1.filter((e) => e.pass).length}/${d1.length} (인기 중앙 ${med(d1.map((e) => e.stage?.value))}) · 데뷔 ${deb.length}판, 데뷔일 중앙 ${med(deb.map((r) => r.debutFlag))}`);
  // DEC-210 비교: 첫 월말 평균 · 첫 달 끝 실력 · 호흡
  const avg = (x) => x.length ? (x.reduce((a, b) => a + b, 0) / x.length).toFixed(1) : '-';
  const core = (snapx) => snapx ? snapx.mem.reduce((a, m) => a + m.sk.vocal + m.sk.dance + m.sk.rap, 0) / (snapx.mem.length * 3) : null;
  const allure = (snapx) => snapx ? snapx.mem.reduce((a, m) => a + m.sk.allure, 0) / snapx.mem.length : null;
  console.log(`첫 월말 평균 ${avg(m1.map((e) => e.avg))}(기준 ${avg(m1.map((e) => e.target))}) · ${UNTIL}일 끝 보컬·댄스·랩 평균 ${avg(rows.map((r) => core(r.end)))} · 매력 ${avg(rows.map((r) => allure(r.end)))} · 인기 ${avg(rows.map((r) => r.end.pop))} · 체력 ${avg(rows.map((r) => r.end.mem.reduce((a, m) => a + m.st.stamina, 0) / r.end.mem.length))} · 호흡 가득 찬 짝 ${avg(rows.map((r) => r.duo.full))} · 영상 ${avg(rows.map((r) => r.duo.video))}`);
  if (UNTIL > 200 && deb.length) console.log(`상 받음 ${deb.filter((r) => (r.year.awards ?? []).some((a) => a.prize)).length}/${deb.length} · 1위 ${deb.filter((r) => r.year.firstWinDay != null).length}/${deb.length} · 데뷔 뒤 잔고 0 밑 ${deb.filter((r) => r.year.negDays > 0).length}/${deb.length} · 끝 잔고 중앙 ${man(med(deb.map((r) => r.year.end)))} · 최저 잔고 중앙 ${man(med(deb.map((r) => r.year.minBal)))} · 0 밑 날 중앙 ${med(deb.map((r) => r.year.negDays))}`);
}
} finally { await server?.close(); }
