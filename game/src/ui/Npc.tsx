// NPC 얼굴(대표 · 트레이너 · 선배 매니저)과 장면 배경. 그림 목록(virtual:art)에 있는 것만 그림 — 없으면 아무것도 안 그림(이름표만).
// 얼굴: public/roster/pixel/npc/<who>.webp(96×96, 화면에선 48 · 96 정수배, pixelated). 매니저(나)는 얼굴 없음.
import { hasArt } from '../art';
import { portraitUrl } from './Face';
import sceneMap from '../../data/scene-map.json';
import { MemberFace } from './Face';
import { BodySprite } from './BodySprite';
import './npc.css';

export const npcPath = (who: string): string => `roster/pixel/npc/${who}.webp`;
export const npcHas = (who: string): boolean => who !== 'manager' && hasArt(npcPath(who));

export function NpcFace({ who, size = 48 }: { who: string; size?: number }) {
  if (!npcHas(who)) return null;
  return <img class="npc-face" src={portraitUrl(npcPath(who))} width={size} height={size} alt="" aria-hidden="true" />;
}

/** 튜토리얼 장면 → 배경 그림 표. 그림이 목록에 있을 때만 씀(연습실은 파일이 생기면 DAY 2~3에 자동으로). */
export const SCENE_ART: Record<string, string> = {
  'day1-intake': 'scene/ceo-office.webp',
  'day7-report': 'scene/ceo-office.webp',
  'day2-schedule': 'scene/practice-room.webp',
  'day3-approach': 'scene/practice-room.webp',
};
export const sceneArtOf = (scene: string): string | null => { const p = SCENE_ART[scene]; return p && hasArt(p) ? p : null; };

export const npcBodyPath = (who: string): string => `roster/pixel/npc-fullbody/${who}.webp`;
export const npcBodyHas = (who: string): boolean => who !== 'manager' && hasArt(npcBodyPath(who));

/** 장면 전신: BodySprite 1배(예전과 같은 모양). 정지 그림만 있으면 정지 그림. */
function SceneSprite({ still, className, style }: { still: string; className: string; style: { left: string; zIndex?: number } }) {
  return <BodySprite still={still} scale={1} className={className} style={style} />;
}

/** 대화 창 위 장면 칸: 320×180 원본을 폭에 맞춰 cover(아래 맞춤), 아래로 갈수록 면 색으로 어두워짐.
 *  cast = 이 장면에 나오는 NPC(전신 그림이 목록에 있는 사람만 섬), active = 지금 말하는 사람(앞 · 또렷, 나머지는 흐리게). 매니저(나)는 안 세움. */
export function SceneArt({ src, cast = [], active }: { src: string; cast?: string[]; active?: string }) {
  const who = cast.filter(npcBodyHas);
  return (
    <div class="scene-art" aria-hidden="true" style={{ backgroundImage: `url("${portraitUrl(src)}")` }}>
      {who.map((w, i) => (
        <SceneSprite key={w} className={`scene-npc ${w === active ? 'on' : ''}`} still={npcBodyPath(w)} style={{ left: `${((i + 1) * 100) / (who.length + 1)}%` }} />
      ))}
    </div>
  );
}

/** 진행 중 업무 → 장면 그림 경로(data/scene-map.json: 업무 id 먼저, 없으면 영역). 그림이 목록에 없으면 null. */
export function runSceneOf(task: string, area: string): string | null {
  const m = sceneMap as { byTask: Record<string, string>; byArea: Record<string, string> };
  const name = m.byTask[task] ?? m.byArea[area];
  const p = name ? `scene/${name}.webp` : null;
  return p && hasArt(p) ? p : null;
}

/** 진행 중 칸 장면: 멤버 전신을 바닥선에 세움. 한 명 = 가운데, 둘 = 좌우, 셋 이상 = 줄(52px 간격, 조금 겹침). 전신 그림이 없으면 얼굴로 대신. */
export function RunScene({ src, members }: { src: string; members: string[] }) {
  const n = members.length;
  const step = n === 2 ? 96 : 52;
  const practiceRoom = src === 'scene/practice-room.webp';
  return (
    <div class={`scene-art run-scene${practiceRoom ? " practice-room" : ""}`} aria-hidden="true" style={{ backgroundImage: `url("${portraitUrl(src)}")` }}>
      {members.map((id, i) => {
        const left = `calc(50% + ${(i - (n - 1) / 2) * step}px)`;
        const body = `roster/pixel/fullbody/${id}.webp`;
        const style = { left, zIndex: practiceRoom ? i + 1 : i };
        return hasArt(body)
          ? <SceneSprite key={id} className="scene-npc" still={body} style={style} />
          : <span key={id} class="scene-npc face" style={style}><MemberFace id={id} size={48} /></span>;
      })}
    </div>
  );
}
