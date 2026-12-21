import { captureGame } from '../feedback-capture';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { FEEDBACK_CHANNEL, signalFeedbackHost } from '../feedback-rail';
import {
  DEVICE_MAX, REPORT_CATEGORIES, REPORT_MAX, REPORT_PAGES, editedDevice, readReportContext, readReportDevice,
  ReportSendError, reportEndpoint, sendReport,
  type Report, type ReportCategory, type ReportContext, type ReportDevice,
} from '../feedback';
import { Sheet } from './kit';

const sizeLabel = (v: ReportContext['viewport']) => `${v.width} × ${v.height}`;
const failure = {
  busy: '제보가 한꺼번에 들어오고 있어요. 잠시 뒤 다시 보내 주세요.',
  offline: '연결이 끊겼어요. 작성한 내용은 그대로 있으니 연결을 확인하고 다시 보내 주세요.',
  attachment: '화면을 첨부한 제보가 접수되지 않았어요. 글만 보내려면 화면 첨부를 해제하고 다시 보내 주세요.',
  invalid: '내용을 받지 못했어요. 글자 수나 기종을 확인하고 다시 보내 주세요.',
  unconfirmed: '접수됐는지 확인하지 못했어요. 작성한 내용은 그대로 있으니 다시 시도해 주세요.',
};
const unknown: ReportDevice = { model: null, source: 'unavailable' };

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

  const [preview, setPreview] = useState<string | null>(null);
  const [attach, setAttach] = useState(false);
  const generation = useRef(0);
  const clearCapture = () => {
    generation.current++;
    setPreview(null);
    setAttach(false);
  };
  const show = () => {
    if (open || inFlight.current) return;
    clearCapture();
    const ticket = generation.current;
    setContext(readReportContext());
    const finish = (image: string) => {
      if (ticket !== generation.current) return;
      generation.current++;
      setPreview(image);
    };
    const timer = window.setTimeout(() => finish(''), 5000);
    void captureGame().then(finish, () => finish('')).finally(() => clearTimeout(timer));
    if (!text.trim() || result === 'sent') {

      setResult(null);
      setDevice(unknown);
      setCategory('');
      if (!inFlight.current) { setModel(''); reportRef.current = undefined; }
      void readReportDevice().then(setDevice);
    }
    signalFeedbackHost(FEEDBACK_CHANNEL.opened);
    setOpen(true);
  };
  const showRef = useRef(show);
  showRef.current = show;
  useLayoutEffect(() => {
    const showFromRail = () => showRef.current();
    window.addEventListener(FEEDBACK_CHANNEL.open, showFromRail);
    signalFeedbackHost(FEEDBACK_CHANNEL.ready);
    return () => window.removeEventListener(FEEDBACK_CHANNEL.open, showFromRail);
  }, []);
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
    const screenshot = attach && preview ? preview.slice(preview.indexOf(',') + 1) : undefined;
    const retry = old?.screenshot === screenshot && old?.message === text.trim() && old.category === type && old.device.model === details.model && old.device.source === details.source;
    const report: Report = retry ? old : { ...context, screenshot, reportId: crypto.randomUUID(), message: text.trim(), category: type, device: details };
    reportRef.current = report;
    try {
      await sendReport(endpoint, report);
      setText('');
      setModel('');
      clearCapture();
      reportRef.current = undefined;
      setResult('sent');
    } catch (err) {
      setResult(null);
      setError(err instanceof ReportSendError ? failure[err.kind] : failure.unconfirmed);
    } finally { inFlight.current = false; }
  };
  const close = () => {
    clearCapture();
    if (reportRef.current?.screenshot) reportRef.current = undefined;
    setOpen(false);
    requestAnimationFrame(() => signalFeedbackHost(FEEDBACK_CHANNEL.closed));
  };
  return <>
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
              {preview ? <label class="feedback-shot">
                <img src={preview} alt="제보 직전 게임 화면"/>
                <span><input type="checkbox" checked={attach} disabled={result === 'sending'}
                  onChange={e => { setAttach(e.currentTarget.checked); if (error === failure.attachment) setError(''); }}/> 화면 첨부</span>
                <small>이름이나 대화가 보일 수 있어요.</small>
              </label> : <small role="status">{preview === null ? '화면 준비 중 · 글만 보내도 돼요.' : '캡처하지 못했어요. 글만 보낼 수 있어요.'}</small>}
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
