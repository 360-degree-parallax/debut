// 회의 · 결재 장면 틀(U8): 탭 화면 위 시트 대신 전체 화면 장면 — 배경 그림 + 말하는 사람 한 명(상반신) + 이름표 + 대사 한 칸, 아래에 그 회의의 기존 선택 카드.
// 회의 로직 · 글은 각 화면 그대로(여기서는 틀만). 배경 · 말하는 사람 배치 = data/meeting-scene.json. 숨김 값은 받지도 않음.
import { ceoImg } from './ceo-art';
import { memberImg } from './member-art';
import { DebutReveal } from './PublicMotion';
import { useEffect, useRef } from 'preact/hooks';
import { useScenePause } from './ScenePause';
import { hasArt } from '../art';
import cfgJson from '../../data/meeting-scene.json';
import { portraitUrl } from './Face';
import { vnBust } from './vn-art';
import './meeting-scene.css';

interface Kind { bg: string; speaker: string; mood?: string }
const CFG = cfgJson as unknown as { bust: { mood: string }; kinds: Record<string, Kind> };

export interface MeetingSceneProps {
  /** data/meeting-scene.json kinds 키 */
  lineup?: string[];
  kind: string;
  /** 접근성 이름(보통 회의 제목) */
  label: string;
  /** 말하는 사람 id 덮어쓰기(표 값 대신). null = 그림 없음 */
  speaker?: string | null;
  /** 이름표 글 */
  name?: string;
  /** 대사 한 칸(그 회의의 기존 글) */
  line?: string;
  /** 안쪽 카드에 붙일 클래스(옛 .tm-card · .co-card 등) */
  cardClass?: string;
  /** 안쪽 카드에 붙일 속성(data-step 등 화면 검사 선택자) */
  attrs?: Record<string, string>;
  children: preact.ComponentChildren;
}

export function MeetingScene(p: MeetingSceneProps) {
  const k = CFG.kinds[p.kind];
  const who = p.speaker === undefined ? k?.speaker : p.speaker;
  const bust = who ? vnBust(who, k?.mood ?? CFG.bust.mood) : null;
  const bg = k?.bg && hasArt(k.bg) ? k.bg : null;
  const root = useRef<HTMLDivElement>(null);
  const hold = useScenePause(root, { title: p.label });
  useEffect(() => { // 장면이 떠 있는 동안 아래 탭 바를 숨기고 상태줄만 둠(HOME으로 물러나면 다시 보임)
    if (hold.paused) return;
    document.documentElement.classList.add('in-meeting');
    return () => document.documentElement.classList.remove('in-meeting');
  }, [hold.paused]);
  return (
    <div ref={root} class={`${hold.paused ? 'ms-held' : 'modal wide'} meeting-scene ms-${p.kind}`} style={hold.style} role={hold.paused ? 'region' : 'dialog'} aria-modal={hold.paused ? undefined : 'true'} aria-label={p.label} data-kind={p.kind}>
      {bg && <img class="ms-bg" src={portraitUrl(bg)} alt="" aria-hidden="true" />}
      <div class="ms-veil" aria-hidden="true" />
      <div class="ms-stage">
        {bust && <img class={`ms-bust ${bust.pixel ? 'is-px' : ''}`} {...(who === 'ceo' ? ceoImg('talk', 1.15, { aspectRatio: '1.15' }) : memberImg(portraitUrl(bust.src), 'talk'))} alt="" aria-hidden="true" />}
        {p.lineup && <DebutReveal ids={p.lineup}/>}
        {(p.name || p.line) && (
          <div class="ms-say">
            {p.name && <b class="ms-name">{p.name}</b>}
            {p.line && <p class="ms-line">{p.line}</p>}
          </div>
        )}
      </div>
      <div class={`modal-card ms-card ${p.cardClass ?? ''}`} {...(p.attrs ?? {})}>{p.children}</div>
      {hold.panel}
      {hold.dialog}
    </div>
  );
}
