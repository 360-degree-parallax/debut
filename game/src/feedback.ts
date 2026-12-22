export const REPORT_MAX = 1000;
export const DEVICE_MAX = 64;
export const SEND_TIMEOUT = 12_000;

export const REPORT_CATEGORIES = {
  layout: '화면 · 잘림', interaction: '버튼 · 조작', navigation: '화면 이동', writing: '문구 · 이야기',
  media: '이미지 · 소리', progression: '진행 · 규칙', performance: '속도 · 로딩', accessibility: '접근성', other: '기타',
};
export type ReportCategory = keyof typeof REPORT_CATEGORIES;
type Size = { width: number; height: number };
export type DeviceSource = 'browser' | 'manual' | 'unavailable';
export interface ReportDevice {
  model: string | null;
  source: DeviceSource;
}
export interface ReportContext {
  page: string;
  scene: string | null;
  screen: Size;
  viewport: Size;
  gameViewport: Size;
  orientation: 'landscape' | 'portrait';
  dpr: number;
  build: string | null;
}
export interface Report extends ReportContext {
  screenshot?: string;
  reportId: string;
  message: string;
  category: ReportCategory;
  device: ReportDevice;
}

export const REPORT_PAGES: Record<string, string> = {
  home: 'HOME', link: 'LINK', pulse: 'PULSE', post: 'POST', team: 'TEAM', store: 'STORE',
  notebook: '수첩', onboarding: '게임 시작', 'save-recovery': '진행 복구',
  'weekly-planner': '주간표', weekend: '매니저의 방', evaluation: '평가',
  'visual-novel': '비주얼노벨', menu: '전체 메뉴', settings: '설정', call: '전화',
  overlay: '현재 열린 창',
};

function newestVisible(root: ParentNode, selector: string): HTMLElement | undefined {
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).reverse().find(e =>
    e.isConnected && e.getClientRects().length > 0 && !e.closest('[hidden]') && getComputedStyle(e).visibility === 'visible');
}

const routes = [
  ['[data-full-menu]', 'menu', null],
  ['.weekend-evidence', 'weekend', 'evidence'],
  ['.sl-drawer', 'notebook', null],
  ['.we-sheet', 'weekend', 'activity'],
  ['.call-modal', 'call', null],
  ['.pref-layout', 'settings', null],
  ['[data-monthly], .eval-cinema, .evs', 'evaluation', 'result'],
  ['.vn, .sl-stage', 'visual-novel', null],
  ['.wb-overview, .wb-pick, .wb-focus-edit, .wg', 'weekly-planner', null],
  ['.we-room', 'weekend', 'room'],
  ['.wkr-scene', 'weekend', 'activity'],
  ['.wkr', 'weekend', 'room'],
] as const;
const shellPages: Record<string, string> = {
  'tab-today': 'home', 'tab-chat': 'link', 'tab-pulse': 'pulse', 'tab-mail': 'post',
  'tab-me': 'team', 'tab-store': 'store', 'tab-note': 'notebook',
};

export function topReportDialog(root: ParentNode = document): HTMLDialogElement | undefined {
  // A native dialog confines pointer and keyboard input to its own layer.
  // Mount the quiet trigger within the most recently opened native top layer.
  return Array.from(root.querySelectorAll<HTMLDialogElement>('dialog[open]:not(.feedback-sheet)')).reverse()
    .find(d => d.getClientRects().length > 0 && !d.closest('[hidden]'));
}

/** Identifiers only: never read content, player names, URLs or save state. */
export function reportPage(root: ParentNode = document): Pick<ReportContext, 'page' | 'scene'> {
  const app = root.querySelector('.wrap.app');
  const native = topReportDialog(root);
  const overlay = native ?? (app && newestVisible(app, '[role="dialog"]:not(.feedback-sheet)'));
  const zone = overlay ?? app ?? root;
  const containing = (selector: string) => (zone instanceof HTMLElement && zone.matches(selector) ? zone : newestVisible(zone, selector));
  const shell = app && Object.keys(shellPages).find(name => app.classList.contains(name));
  const shellPage = shell ? shellPages[shell]! : null;
  // Only the active dialog can override the underlying tab.
  if (native?.matches('.wr-weekend')) return { page: 'weekend', scene: 'evidence' };
  const product = native?.dataset.storeConfirm;
  if (shellPage === 'store' && (product === 'pass' || product === 'topup')) {
    return { page: 'store', scene: product };
  }
  if (native?.matches('.wr-sheet')) {
    if (app && newestVisible(app, '.we-room') && !newestVisible(app, '.wr[data-review], .proof-desk')) {
      return { page: 'weekend', scene: 'evidence' };
    }
    const from = shellPage === 'home' || shellPage === 'post' ? shellPage : 'pulse';
    return { page: from, scene: containing('.wr-token') ? 'compare' : 'review' };
  }
  const review = containing('.wr[data-review], .proof-desk');
  if (review) {
    const page = shellPage === 'home' || shellPage === 'post' ? shellPage : 'pulse';
    return { page, scene: review.dataset.comparing === 'true' ? 'compare' : 'review' };
  }
  const authoredScene = containing('[data-scene]')?.dataset.scene;
  if (authoredScene && /^d[1-9][0-9]?\.[a-z][a-z0-9.-]{0,39}$/i.test(authoredScene)) {
    return { page: containing('.chat, .fw8-night') ? 'link' : 'visual-novel', scene: authoredScene };
  }
  for (const [selector, page, scene] of routes) {
    const el = containing(selector);
    if (!el) continue;
    if (page === 'weekly-planner') {
      return { page, scene: containing('.wb-pick, .wb-focus-edit, .wk-activity-editor, .wk-repeat-screen, .ac-check')
        ? 'activity' : containing('.wg') ? 'grid' : 'blocks' };
    }
    if (page === 'evaluation') {
      return { page, scene: containing('[data-monthly]') ? 'monthly' : containing('.eval-cinema[data-evaluation="monthly"]') ? 'monthly' : 'result' };
    }
    return { page, scene };
  }
  if (native) return { page: 'overlay', scene: null };
  const page = shellPage ?? (containing('.solo [role="alert"]') ? 'save-recovery' : 'onboarding');
  if (page === 'link') {
    const selected = containing('[data-lk-tab][aria-selected="true"]')?.dataset.lkTab;
    return { page, scene: containing('.chat-in') ? 'room' : selected === 'gallery' ? 'gallery' : selected === 'friends' ? 'friends' : 'chats' };
  }
  if (page === 'pulse') {
    const news = containing('.pane-news[data-news]')?.dataset;
    const mode = news?.pulseTab ?? news?.news;
    return { page, scene: mode === 'buzz' || mode === 'scoop' ? mode : 'feed' };
  }
  if (page === 'post') return { page, scene: containing('.reading-full, .post[data-post="screen"]') ? 'detail' : 'inbox' };
  if (page === 'store') {
    const shelf = containing('[data-store-shelf]')?.dataset.storeShelf;
    if (shelf === 'look') return { page, scene: 'costume' };
    if (shelf === 'packs') return { page, scene: 'tickets' };
    if (shelf === 'pass' || shelf === 'full') return { page, scene: 'shop' };
    const sub = containing('[data-store-page]')?.dataset.storePage;
    return { page, scene: sub && ['shop', 'attend', 'gacha', 'pass', 'costume', 'tickets', 'topup'].includes(sub) ? sub : null };
  }
  return { page, scene: null };
}

const size = (width: number, height: number): Size => ({
  width: Math.max(1, Math.min(16384, Math.round(width || 1))),
  height: Math.max(1, Math.min(16384, Math.round(height || 1))),
});

export function readReportContext(w: Window = window, build = import.meta.env?.VITE_FEEDBACK_BUILD): ReportContext {
  let viewport = size(w.innerWidth, w.innerHeight);
  try { if (w.top) viewport = size(w.top.innerWidth, w.top.innerHeight); } catch { /* cross-origin embedding, keep current viewport */ }
  const gameViewport = size(w.innerWidth, w.innerHeight);
  return {
    ...reportPage(w.document),
    screen: size(w.screen.width, w.screen.height), viewport, gameViewport,
    orientation: viewport.width >= viewport.height ? 'landscape' : 'portrait',
    dpr: Math.max(.25, Math.min(16, Math.round((w.devicePixelRatio || 1) * 100) / 100)),
    build: typeof build === 'string' && /^[a-zA-Z0-9._-]{1,48}$/.test(build) ? build : null,
  };
}

type ModelHints = { getHighEntropyValues?: (hints: ['model']) => Promise<{ model?: string }> };
type DeviceNavigator = Pick<Navigator, 'platform'> & { userAgentData?: ModelHints };
const cleanModel = (value: string) => value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, DEVICE_MAX);

export async function readReportDevice(n: DeviceNavigator = navigator): Promise<ReportDevice> {
  try {
    const hints = await n.userAgentData?.getHighEntropyValues?.(['model']);
    const model = typeof hints?.model === 'string' ? cleanModel(hints.model) : '';
    if (model) return { model, source: 'browser' };
  } catch { /* unsupported/restricted hint; do not infer a model from screen dimensions */ }
  if (n.platform === 'iPhone' || n.platform === 'iPad' || n.platform === 'iPod') {
    return { model: n.platform, source: 'browser' }; // this is a generic family, never a specific generation
  }
  return { model: null, source: 'unavailable' };
}

export function editedDevice(manual: string, detected: ReportDevice): ReportDevice {
  const model = cleanModel(manual);
  return model ? { model, source: 'manual' } : detected;
}

export function reportEndpoint(raw = import.meta.env?.VITE_FEEDBACK_ENDPOINT, base = globalThis.location?.href): URL | null {
  if (!raw || !base) return null;
  try {
    const page = new URL(base);
    const target = new URL(raw, page);
    if (target.username || target.password || target.search || target.hash) return null;
    const local = target.origin === page.origin && target.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(target.hostname);
    return target.protocol === 'https:' || local ? target : null;
  } catch { return null; }
}

export class ReportSendError extends Error {
  constructor(readonly kind: 'busy' | 'offline' | 'invalid' | 'attachment' | 'unconfirmed') {
    super(kind);
  }
}

export async function sendReport(endpoint: URL, report: Report, fetcher: typeof fetch = fetch): Promise<string> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), SEND_TIMEOUT);
  try {
    const response = await fetcher(endpoint, {
      method: 'POST', headers: { 'Content-Type': report.screenshot ? 'application/json; capture=webp' : 'application/json' }, redirect: 'error',
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      body: JSON.stringify(report), signal: controller.signal,
    });
    if (response.status === 429) throw new ReportSendError('busy');
    if (response.status === 400 || response.status === 413) throw new ReportSendError(report.screenshot ? 'attachment' : 'invalid');
    if (!response.ok) throw new ReportSendError('unconfirmed');
    const receipt = await response.json().catch(() => null) as { accepted?: boolean; id?: string } | null;
    if (receipt?.accepted !== true || receipt.id !== report.reportId) throw new ReportSendError('unconfirmed');
    return receipt.id;
  } catch (err) {
    if (err instanceof ReportSendError) throw err;
    throw new ReportSendError('offline');
  } finally { clearTimeout(id); }
}

// Pages에서만 전용 저장소를 사용한다. 로컬 수신기와 별도 배포의 설정은 유지한다.
export const githubFeedback = () => location.hostname === '360-degree-parallax.github.io'
  || import.meta.env.VITE_FEEDBACK_GITHUB === '1';

export function issueDraft(ctx:ReportContext,category:ReportCategory,message:string,model:string|null){
  const url=new URL('https://github.com/360-degree-parallax/debut-feedback/issues/new');
  const page=REPORT_PAGES[ctx.page]??ctx.page;
  const size=(v:Size)=>v.width+'×'+v.height;
  url.searchParams.set('title','['+REPORT_CATEGORIES[category]+'] '+page+(ctx.scene?' · '+ctx.scene:''));
  const info=['## 화면 정보','',page,ctx.scene, size(ctx.gameViewport)+' 게임',size(ctx.viewport)+' 브라우저',
    size(ctx.screen)+' 기기 화면','DPR '+ctx.dpr,ctx.build].filter(Boolean).join('\n');
  // 개인 기종과 자유 입력은 URL, 방문 기록에 남기지 않는다.
  url.searchParams.set('body',info+'\n\n## 제보 내용\n\n');
  return {url:url.href,copy:message+(model?'\n\n기종 · '+model:'')};
}
