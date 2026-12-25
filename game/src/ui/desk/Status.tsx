// 기다릴 때(KC6x) · 인터넷 끊김(KB6x) · 오류 · 저장 손상(같은 모양).
import { useEffect, useState } from 'preact/hooks';
import { Component, type ComponentChildren } from 'preact';
import text from '../../../data/desk.json';
import { FOUR } from './four';
import { art, at, Btn, fs, Stage, Txt } from '../act/kit';
import { standArt } from '../new-art';
import { vnBust } from '../vn-art';
import { portraitUrl } from '../Face';
import { memberColor } from '../vn-logic';
import { blocked, failed, limited } from '../save-store';
import './desk.css';

const COLOR = FOUR.map((id) => memberColor(id)?.bg ?? '#9B7BF0');

/** 0.3초 넘게 기다릴 때만 그림. */
export function Waiting() {
  const [show, set] = useState(false);
  useEffect(() => { const t = setTimeout(() => set(true), text.wait.ms); return () => clearTimeout(t); }, []);
  if (!show) return null;
  return <div class="dk-status dk-wait"><Stage kind="dk ax-dk-wait" label={text.wait.text}>
    {FOUR.map((id, i) => <i key={id} class="dk-wait-col dk-bleed-y" style={{ ...at(i * 248.25, 0, 248, 459), '--c': COLOR[i]!, animationDelay: i * 0.35 + 's' }}>
      <b style={{ ...art(vnBust(id)?.src ?? standArt(id), '50% 100%') }} />
    </i>)}
    <i class="dk-wait-shade dk-bleed-b" style={at(0, 300, 993, 159)} />
    <Txt x={0} y={360} w={993} size={28} center>{text.wait.text}</Txt>
    {FOUR.map((id, i) => <i key={id} class="dk-wait-dot" style={{ ...at(436 + i * 32, 414, 18, 18), '--c': COLOR[i]!, animationDelay: i * 0.35 + 's' }} />)}
  </Stage></div>;
}

/** 그림 위에 제목 · 한 줄 · 단추(끊김 · 오류 · 저장 손상 같은 모양). */
export function Halt({ title, sub, kind, children, label }: { title: string; sub: string; kind: string; children: ComponentChildren; label?: string }) {
  return <div class={'dk-status dk-halt-' + kind} role="alert"><Stage kind={'dk ax-dk-halt'} label={label ?? title}>
    <i class="ax-bg dk-halt-art dk-bleed" style={{ ...art(text.offline.art, '50% 30%') }} />
    <Txt x={42} y={302} size={38}>{title}</Txt>
    <Txt x={44} y={358} w={640} size={18} soft>{sub}</Txt>
    {children}
  </Stage></div>;
}

/** 게임 중 인터넷이 끊기면: 먼저 저장하고 알림. 다시 연결되면 스스로 닫힘. */
export function Offline({ save }: { save: () => string }) {
  const [off, set] = useState(false);
  const [issue, setIssue] = useState('');
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    new Image().src = portraitUrl(text.offline.art); // 끊긴 뒤에도 그림이 보이게 미리 받아 둠
    const down = () => { setIssue(save()); setChecked(false); set(true); }, up = () => set(false);
    addEventListener('offline', down); addEventListener('online', up);
    return () => { removeEventListener('offline', down); removeEventListener('online', up); };
  }, []);
  if (!off) return null;
  const O = text.offline;
  const note = issue === '' ? O.saved : issue === limited ? O.limited :
    issue === blocked ? O.blocked : issue === failed ? O.failed : null;
  return <Halt kind="offline" title={O.title} sub={checked ? O.still : O.sub}>
    {note && <span class="dk-chip" style={{ ...at(42, 398), ...fs(15) }}>{note}</span>}
    <Btn x={716} y={372} w={238} h={58} onClick={() => { if (navigator.onLine) set(false); else setChecked(true); }}>{O.go}</Btn>
  </Halt>;
}

export function Crash() {
  return <Halt kind="crash" title={text.crash.title} sub={text.crash.sub}>
    <Btn x={716} y={372} w={238} h={58} onClick={() => location.reload()}>{text.crash.go}</Btn>
  </Halt>;
}

/** 그리기 오류가 나면 빈 화면 대신 「다시 열기」. */
export class ErrorScreen extends Component<{ children: ComponentChildren }, { failed: boolean }> {
  state = { failed: false };
  componentDidCatch(error: unknown) { console.error(error); this.setState({ failed: true }); }
  render() { return this.state.failed ? <Crash /> : <>{this.props.children}</>; }
}
