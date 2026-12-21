// Authored DEBUT routes, not play history. Structural groups need no report key.
const r = (id, label, parent = null, page = id, scene = null, route = '') =>
  ({ id, label, parent, page, scene, route });
export const pages = Object.freeze([
  r('onboarding','시작·튜토리얼',null,'onboarding',null,'App / FirstWeek'),
  r('save-recovery','저장 복구',null,'save-recovery',null,'App / SaveRecovery'),
  r('home','HOME',null,'home',null,'App → Today'),
  r('home-review','글 검수','home','home','review','Today → WordReview'),
  r('home-compare','단서 대조','home-review','home','compare','WordReview → 단서 대조'),
  r('weekly-planner','주간표','home','weekly-planner',null,'Today → Week / WeekBlocks'),
  r('weekly-blocks','블록 편성','weekly-planner','weekly-planner','blocks','WeekBlocks'),
  r('weekly-activity','활동 고르기','weekly-planner','weekly-planner','activity','WeekBlocks → 활동 선택'),
  r('weekly-grid','칸별 편집','weekly-planner','weekly-planner','grid','WeekBlocks → 주간 일정 상세'),
  r('weekend','주말 일정','home','weekend',null,'Today → PersonalWeekend'),
  r('weekend-room','주말 일정 메인','weekend','weekend','room','PersonalWeekend'),
  r('weekend-activity','주말 일정 상세','weekend','weekend','activity','PersonalWeekend → 활동'),
  r('weekend-evidence','검수 자료','weekend','weekend','evidence','PersonalWeekend → 검수 자료'),
  r('evaluation','평가','home','evaluation',null,'App → EvalScene'),
  r('evaluation-monthly','월말 평가','evaluation','evaluation','monthly','EvalScene → 월말'),
  r('evaluation-result','평가 결과','evaluation','evaluation','result','EvalScene → 공개된 판정'),
  r('visual-novel','비주얼노벨','home','visual-novel',null,'App / Today → VnStage'),
  r('call','전화','home','call',null,'App → Call'),
  r('overlay','공통 팝업','home','overlay',null,'App → 활성 팝업'),
  r('link','LINK',null,'link',null,'App → Chat'),
  r('link-chats','대화 목록','link','link','chats','Chat → 대화'),
  r('link-room','대화방','link','link','room','Chat → 대화 상세'),
  r('link-friends','친구','link','link','friends','Chat → 친구'),
  r('link-gallery','사진첩','link','link','gallery','Chat → 사진첩'),
  r('pulse','PULSE',null,'pulse',null,'App → Feed'),
  r('pulse-feed','피드','pulse','pulse','feed','PULSE → 피드'),
  r('pulse-buzz','BUZZ','pulse','pulse','buzz','PULSE → BUZZ'),
  r('pulse-scoop','SCOOP','pulse','pulse','scoop','PULSE → SCOOP'),
  r('pulse-review','글 검수','pulse','pulse','review','PULSE → WordReview'),
  r('pulse-compare','단서 대조','pulse-review','pulse','compare','WordReview → 단서 대조'),
  r('post','POST',null,'post',null,'App → POST'),
  r('post-inbox','업무 메일함','post','post','inbox','POST → 목록'),
  r('post-detail','메일 본문','post','post','detail','POST → 본문'),
  r('post-review','글 검수','post','post','review','POST → WordReview'),
  r('post-compare','단서 대조','post-review','post','compare','WordReview → 단서 대조'),
  r('team','TEAM',null,'team',null,'App → MePane'),
  r('settings','설정','team','settings',null,'TEAM → 설정'),
  r('store','STORE',null,'store',null,'App → Storefront'),
  r('store-shop','상품 목록','store','store','shop','STORE → shop'),
  r('store-attend','출석 달력','store','store','attend','STORE → attend'),
  r('store-gacha','뽑기','store','store','gacha','STORE → gacha'),
  r('store-pass','매니저 패스','store','store','pass','STORE → pass'),
  r('store-costume','코스튬','store','store','costume','STORE → costume'),
  r('store-tickets','대화권','store','store','tickets','STORE → tickets'),
  r('store-topup','충전','store','store','topup','STORE → topup'),
  r('notebook','수첩',null,'notebook',null,'App → Notebook'),
  r('menu','전체 메뉴',null,'menu',null,'App → StatusBar'),
]);
export const pageById = new Map(pages.map(n => [n.id, n]));
export function locatePage(page, scene) {
  return pages.find(n => n.page === page && n.scene && n.scene === scene)
    ?? pages.find(n => n.page === page && !n.scene) ?? null;
}
export function trailFor(node) {
  const trail = [];
  for (let n = node; n; n = pageById.get(n.parent)) trail.unshift(n.label);
  return trail;
}
export function reportRoute(page, scene) {
  const node = locatePage(page, scene);
  return { id: node?.id ?? null, trail: node ? trailFor(node) : ['맵에 없는 화면'],
    route: node?.route || null, unknownScene: !!scene && (!node || !node.scene) };
}
export function routeFilter(nodeId) {
  const node = pageById.get(nodeId);
  if (!node) return null;
  // A parent includes jump-in points and descendant screens without implying
  // that this report's player really visited each breadcrumb.
  const all = new Set([node.id]);
  for (const child of pages) if (all.has(child.parent)) all.add(child.id);
  const descendants = pages.filter(n => all.has(n.id));
  return node.scene
    ? { pairs: descendants.filter(n => n.scene).map(({page,scene})=>({page,scene})) }
    : { pages: [...new Set(descendants.map(n => n.page))] };
}

const c = (id, label, details) => ({ id, label, details: details.map(([id, label]) => ({ id, label })) });
export const categories = [
  c('layout','레이아웃·가림', [['clipped','잘림·겹침'],['small','작은 화면·회전'],['scroll','스크롤·영역'],['spacing','배치·간격']]),
  c('interaction','버튼·터치', [['tap','눌리지 않음'],['target','터치 영역'],['gesture','제스처·입력'],['state','선택 상태']]),
  c('navigation','이동·동선', [['back','뒤로가기'],['entry','진입·해금'],['context','화면 맥락'],['menu','메뉴·탭']]),
  c('writing','문구·정보 위계', [['clarity','문구 이해'],['priority','시선·우선순위'],['typo','오탈자'],['label','라벨·용어']]),
  c('media','이미지·음향', [['image','이미지·잘림'],['animation','애니메이션'],['sound','음향·자막']]),
  c('progression','진행·게임 규칙', [['blocked','진행 불가'],['choice','선택·분기'],['save','저장·복귀'],['result','결과·보상']]),
  c('performance','로딩·속도·오류', [['loading','로딩 지연'],['crash','멈춤·튕김'],['network','전송·네트워크']]),
  c('accessibility','접근성', [['contrast','명암·글자'],['keyboard','키보드·초점'],['reader','스크린리더'],['motion','움직임 줄이기']]),
  c('other','기타·분류 대기', [['suggestion','개선 제안'],['unclear','정보 더 필요']]),
];
export const statusGroups = [
  { id:'unresolved', label:'미해결', statuses: [
    {id:'unresolved',label:'새로 접수'}, {id:'triaged',label:'분류 완료'},
    {id:'in_progress',label:'수정 중'}, {id:'retest',label:'재검증 대기'}] },
  { id:'resolved', label:'해결', statuses: [
    {id:'fixed',label:'수정 완료'}, {id:'duplicate',label:'중복'},
    {id:'not_reproducible',label:'재현 안 됨'}] },
];
export const statuses = statusGroups.flatMap(g => g.statuses.map(s => ({...s, group:g.id})));
