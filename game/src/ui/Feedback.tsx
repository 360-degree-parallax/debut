import {ReviewLibrary,reviewEvent} from './Series';
import { captureGame } from '../feedback-capture';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { FEEDBACK_CHANNEL, signalFeedbackHost } from '../feedback-rail';
import {
  DEVICE_MAX, REPORT_CATEGORIES, REPORT_MAX, REPORT_PAGES, editedDevice, readReportContext, readReportDevice,
  ReportSendError, reportEndpoint, sendReport, githubFeedback, issueDraft,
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
  const [browsing,browse] = useState(false);
  const [target,setTarget] = useState('');
  const [copied,copy] = useState(false);
  const assign=(label:string)=>{
    setTarget(label);setCategory('writing');browse(false);setError('');copy(false);
  };
  const message=(target?target+'\n':'')+text.trim();
  const limit=REPORT_MAX-(target?target.length+1:0);
  const github=githubFeedback();
  const endpoint = github?null:reportEndpoint();
  const draft=github&&context?issueDraft(context,target?'writing':category||'other',message,editedDevice(model,device).model):null;

  const [preview, setPreview] = useState<string | null>(null);
  const [attach, setAttach] = useState(false);
  const generation = useRef(0);
  const clearCapture = () => {
    generation.current++;
    setPreview(null);
    setAttach(false);
  };
  const show = (label?:string) => {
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
    void captureGame(github).then(finish, () => finish('')).finally(() => clearTimeout(timer));
    if (!text.trim() || result === 'sent') {

      setResult(null);
      setDevice(unknown);
      setCategory('');
      if (!inFlight.current) { setModel(''); reportRef.current = undefined; }
      void readReportDevice().then(setDevice);
    }
    if(label)assign(label);
    else if(!text.trim()||result==='sent')setTarget('');
    copy(false);
    signalFeedbackHost(FEEDBACK_CHANNEL.opened);
    setOpen(true);
  };
  const showRef = useRef(show);
  showRef.current = show;
  useLayoutEffect(() => {
    const showFromRail = () => showRef.current();
    const fromSeries=(e:Event)=>{
      const label=(e as CustomEvent<unknown>).detail;
      if(typeof label==='string'&&label.startsWith('[콘텐츠 검수 · ')&&label.length<180)showRef.current(label);
    };
    window.addEventListener(reviewEvent,fromSeries);
    window.addEventListener(FEEDBACK_CHANNEL.open, showFromRail);
    signalFeedbackHost(FEEDBACK_CHANNEL.ready);
    return () => {window.removeEventListener(reviewEvent,fromSeries);window.removeEventListener(FEEDBACK_CHANNEL.open, showFromRail);};
  }, []);
  const submit = async (event: Event) => {
    event.preventDefault();
    if(draft){
      if(!text.trim()||message.length>REPORT_MAX)return;
      setError('');
      try{
        const pending=navigator.clipboard.writeText(draft.copy);
        window.open(draft.url,'_blank','noopener,noreferrer');
        await pending;
        copy(true);
      }catch{setError('자동 복사가 안 돼요. 내용을 직접 복사한 뒤 GitHub 열기를 눌러 주세요.')}
      return;
    }
    if (!endpoint || !context || message.length>REPORT_MAX || !text.trim() || inFlight.current || result === 'sent') return;
    inFlight.current = true;
    setResult('sending');
    setError('');
    const details = editedDevice(model, device);
    const old = reportRef.current;
    const type = target ? 'writing' : category || 'other';
    // When an answer was lost after the write, the same report can be safely retried.
    const screenshot = attach && preview ? preview.slice(preview.indexOf(',') + 1) : undefined;
    const retry = old?.screenshot === screenshot && old?.message === message && old.category === type && old.device.model === details.model && old.device.source === details.source;
    const report: Report = retry ? old : { ...context, screenshot, reportId: crypto.randomUUID(), message, category: type, device: details };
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
    browse(false);setOpen(false);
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
                  disabled={!!target || result === 'sending'}>
                  <option value="">분류 선택</option>
                  {Object.entries(REPORT_CATEGORIES).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
                </select>
              </label>
              <div class="sr-tag">
                <button type="button" class="sr-pick" disabled={result==='sending'} onClick={()=>browse(true)}>{target||'콘텐츠 검수 · 원고 찾기'}</button>
                {target&&<button type="button" class="sr-pick" disabled={result==='sending'} onClick={()=>{setTarget('');copy(false)}}>해제</button>}
              </div>
              <label class="feedback-text">
              <span>어디를 어떻게 개선하면 좋을까요?</span>
              <textarea value={text} maxLength={limit} rows={3} placeholder="예: 주간표에서 맨 아래 버튼이 가려져요."
                disabled={result === 'sending'} onInput={e => {setText(e.currentTarget.value);copy(false)}} required/>
              <small>{text.length} / {limit}{text.length>limit?' · 내용을 줄여 주세요':''}</small>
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
                onInput={e => {setModel(e.currentTarget.value);copy(false)}}/></label>
              {preview ? <label class="feedback-shot">
                <img src={preview} alt="제보 직전 게임 화면"/>
                 {github?<a href={preview} download="DEBUT-screen.png">화면 저장 후 이슈에 첨부</a>:<span><input type="checkbox" checked={attach} disabled={result === 'sending'}
                  onChange={e => { setAttach(e.currentTarget.checked); if (error === failure.attachment) setError(''); }}/> 화면 첨부</span>}
                <small>이름이나 대화가 보일 수 있어요.</small>
              </label> : <small role="status">{preview === null ? '화면 준비 중 · 글만 보내도 돼요.' : '캡처하지 못했어요. 글만 보낼 수 있어요.'}</small>}
            </div>
          </div>
          <footer class="feedback-actions">
            {error ? <p role="alert">{error}</p> : draft?<p>{copied?'복사 완료 · GitHub 본문에 붙여넣고 제출하세요.':'비공개 · 초대 계정만 가능해요. 내용을 복사하고 GitHub에서 붙여넣어 제출하세요.'}</p>:<p>{endpoint ? '게임 운영팀의 비공개 제보함으로 보내요. 개인정보는 적지 말아 주세요.' : '아직 제보함이 연결되지 않아 보낼 수 없어요.'}</p>}
            {draft&&error&&<a href={draft.url} target="_blank" rel="noopener noreferrer">GitHub 열기</a>}
            {!github&&target&&<button type="button" disabled={!text.trim()||result==='sending'} onClick={async()=>{
              try{await navigator.clipboard.writeText(message);copy(true)}
              catch{setError('복사하지 못했어요. 내용을 선택해 복사해 주세요.')}
            }}>{copied?'복사됨':'요청 복사'}</button>}
            <button type="submit" disabled={(!endpoint&&!draft) || text.length>limit || !text.trim() || result === 'sending'}>{draft?'복사 후 GitHub 열기':result === 'sending' ? '보내는 중…' : '제보 보내기'}</button>
          </footer>
        </>}
      </form>
    </Sheet>}
    {browsing&&<ReviewLibrary close={()=>browse(false)} pick={assign}/>}
  </>;
}
