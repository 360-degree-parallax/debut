import { createPortal } from 'preact/compat';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import {
  DEVICE_MAX, REPORT_CATEGORIES, REPORT_MAX, REPORT_PAGES, editedDevice, readReportContext, readReportDevice,
  ReportSendError, reportEndpoint, sendReport, topReportDialog,
  type Report, type ReportCategory, type ReportContext, type ReportDevice,
} from '../feedback';
import { Sheet } from './kit';

const sizeLabel = (v: ReportContext['viewport']) => `${v.width} × ${v.height}`;
const failure = {
  busy: '제보가 한꺼번에 들어오고 있어요. 잠시 뒤 다시 보내 주세요.',
  offline: '연결이 끊겼어요. 작성한 내용은 그대로 있으니 연결을 확인하고 다시 보내 주세요.',
  invalid: '내용을 받지 못했어요. 글자 수나 기종을 확인하고 다시 보내 주세요.',
  unconfirmed: '접수됐는지 확인하지 못했어요. 작성한 내용은 그대로 있으니 다시 시도해 주세요.',
};
const unknown: ReportDevice = { model: null, source: 'unavailable' };

function useReportHost() {
  const [host, setHost] = useState<HTMLElement | undefined>();
  useLayoutEffect(() => {
    let pending = 0;
    // Track only native dialogs; no page content is read or collected here.
    const refresh = () => setHost(topReportDialog());
    const observer = new MutationObserver(changes => {
      const dialogChange = changes.some(change => change.type === 'attributes'
        ? change.target instanceof HTMLDialogElement
        : [...change.addedNodes, ...change.removedNodes].some(n => n instanceof Element &&
          (n.matches('dialog') || n.querySelector('dialog[open]'))));
      if (dialogChange && !pending) pending = requestAnimationFrame(() => { pending = 0; refresh(); });
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    refresh();
    return () => { observer.disconnect(); cancelAnimationFrame(pending); };
  }, []);
  return host;
}

function FeedbackTrigger({ host, show }: { host?: HTMLElement; show: () => void }) {
  const lift = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = lift.current;
    if (!node || !host || typeof node.showPopover !== 'function') return;
    try { node.showPopover(); }
    catch { node.removeAttribute('popover'); }
    return () => { if (node.matches(':popover-open')) node.hidePopover(); };
  }, [host]);
  const button = <button type="button" class="feedback-trigger" onClick={show} aria-label="화면 제보" aria-haspopup="dialog">
    <span>제보</span>
  </button>;
  if (!host) return button;
  return createPortal(typeof HTMLElement.prototype.showPopover === 'function'
    ? <div ref={lift} popover="manual" class="feedback-lift">{button}</div>
    : button, host);
}

export function Feedback() {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<ReportContext>();
  const [device, setDevice] = useState<ReportDevice>(unknown);
  const [text, setText] = useState('');
  const [category, setCategory] = useState<ReportCategory | ''>('');
  const [model, setModel] = useState('');
  const [result, setResult] = useState<'sending' | 'sent' | null>(null);
  const [error, setError] = useState('');
  const reportRef = useRef<Report | undefined>(undefined);
  const inFlight = useRef(false);
  const endpoint = reportEndpoint();
  const host = useReportHost();
  const show = () => {
    if (!text.trim() || result === 'sent') {
      setContext(readReportContext());
      setResult(null);
      setDevice(unknown);
      setCategory('');
      if (!inFlight.current) { setModel(''); reportRef.current = undefined; }
      void readReportDevice().then(setDevice);
    }
    setOpen(true);
  };
  const submit = async (event: Event) => {
    event.preventDefault();
    if (!endpoint || !context || !text.trim() || inFlight.current || result === 'sent') return;
    inFlight.current = true;
    setResult('sending');
    setError('');
    const details = editedDevice(model, device);
    const old = reportRef.current;
    const type = category || 'other';
    // When an answer was lost after the write, the same report can be safely retried.
    const retry = old?.message === text.trim() && old.category === type && old.device.model === details.model && old.device.source === details.source;
    const report: Report = retry ? old : { ...context, reportId: crypto.randomUUID(), message: text.trim(), category: type, device: details };
    reportRef.current = report;
    try {
      await sendReport(endpoint, report);
      setText('');
      setModel('');
      setResult('sent');
    } catch (err) {
      setResult(null);
      setError(err instanceof ReportSendError ? failure[err.kind] : failure.unconfirmed);
    } finally { inFlight.current = false; }
  };
  const close = () => setOpen(false);
  return <>
    <FeedbackTrigger host={host} show={show}/>
    {open && context && <Sheet label="화면 제보" onDismiss={close} class="feedback-sheet">
      <form class="feedback-inner" onSubmit={submit} aria-busy={result === 'sending'}>
        <header class="feedback-head">
          <div><h2>화면 제보</h2><p>{REPORT_PAGES[context.page] ?? '현재 화면'}{context.scene && <code> · {context.scene}</code>}</p></div>
          <button type="button" class="feedback-close" onClick={close} aria-label="제보창 닫기" autofocus>×</button>
        </header>
        {result === 'sent' ? <div class="feedback-ok" role="status">제보를 접수했어요. 고마워요!</div> : <>
          <div class="feedback-fields">
            <section class="feedback-entry">
              <label class="feedback-category"><span>분류 (선택)</span>
                <select value={category} onChange={e => setCategory(e.currentTarget.value as ReportCategory | '')}
                  disabled={result === 'sending'}>
                  <option value="">분류 선택</option>
                  {Object.entries(REPORT_CATEGORIES).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
                </select>
              </label>
              <label class="feedback-text">
              <span>어디를 어떻게 개선하면 좋을까요?</span>
              <textarea value={text} maxLength={REPORT_MAX} rows={3} placeholder="예: 주간표에서 맨 아래 버튼이 가려져요."
                disabled={result === 'sending'} onInput={e => setText(e.currentTarget.value)} required/>
              <small>{text.length} / {REPORT_MAX}</small>
              </label>
            </section>
            <div class="feedback-meta">
              <p>제보와 함께 보내는 정보</p>
              <dl>
                <div><dt>화면</dt><dd>{sizeLabel(context.screen)} CSS px</dd></div>
                <div><dt>브라우저</dt><dd>{sizeLabel(context.viewport)} CSS px</dd></div>
                <div><dt>게임</dt><dd>{sizeLabel(context.gameViewport)} CSS px</dd></div>
                <div><dt>방향 · 화면 배율</dt><dd>{context.orientation === 'landscape' ? '가로' : '세로'} · DPR {context.dpr}</dd></div>
                {context.build && <div><dt>빌드</dt><dd>{context.build.slice(0, 12)}</dd></div>}
              </dl>
              <label class="feedback-model"><span>기종 (선택)</span><input type="text" value={model} maxLength={DEVICE_MAX}
                placeholder={device.model ?? '자동 확인 안 됨 · 직접 입력'} disabled={result === 'sending'}
                onInput={e => setModel(e.currentTarget.value)}/></label>
              <small>게임 기록·계정·스크린샷은 보내지 않아요.</small>
            </div>
          </div>
          <footer class="feedback-actions">
            {error ? <p role="alert">{error}</p> : <p>{endpoint ? '게임 운영팀의 비공개 제보함으로 보내요. 개인정보는 적지 말아 주세요.' : '아직 제보함이 연결되지 않아 보낼 수 없어요.'}</p>}
            <button type="submit" disabled={!endpoint || !text.trim() || result === 'sending'}>{result === 'sending' ? '보내는 중…' : '제보 보내기'}</button>
          </footer>
        </>}
      </form>
    </Sheet>}
  </>;
}
