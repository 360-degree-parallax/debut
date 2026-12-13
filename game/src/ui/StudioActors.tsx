import { useEffect, useRef, useState } from 'preact/hooks';
import { hasArt } from '../art';
import { BodySprite } from './BodySprite';
import { portraitUrl } from './Face';
import { STUDIO_FACING_ROW, studioDestination, studioRoute, studioWalkPath, studioWalkPose, type StudioFacing, type StudioPoint } from './studio-walk';

export interface StudioActor {
  id: string;
  name: string;
  action: string;
  status: string;
  left: number;
}

type Pose = { point: StudioPoint; facing: StudioFacing; frame: number };
type Move = { from: StudioPoint; to: StudioPoint; facing: StudioFacing; start: number; duration: number };
const KEYS: Record<string, { delta: StudioPoint; facing: StudioFacing } | undefined> = {
  ArrowLeft: { delta: { x: -8, y: 0 }, facing: 'west' },
  ArrowRight: { delta: { x: 8, y: 0 }, facing: 'east' },
  ArrowUp: { delta: { x: 0, y: -8 }, facing: 'north' },
  ArrowDown: { delta: { x: 0, y: 8 }, facing: 'south' },
};

export function StudioActors({ room, actors, selected, onPick }: {
  room: string;
  actors: StudioActor[];
  selected?: string;
  onPick: (id: string) => void;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const animation = useRef<number | null>(null);
  const touchStart = useRef<StudioPoint | null>(null);
  const moves = useRef(new Map<string, Move>());
  const [active, setActive] = useState('');
  const [poses, setPoses] = useState<Record<string, Pose>>({});
  const currentPoses = useRef(poses);
  const selectedActor = actors.find(({ id }) => id === (active || selected) && hasArt(studioWalkPath(id)));
  const canWalk = actors.some(({ id }) => hasArt(studioWalkPath(id)));

  useEffect(() => () => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
  }, []);

  function setPose(id: string, pose: Pose) {
    currentPoses.current = { ...currentPoses.current, [id]: pose };
    setPoses(currentPoses.current);
  }

  function animate(now: number) {
    const next = { ...currentPoses.current };
    for (const [id, move] of moves.current) {
      const pose = studioWalkPose(move.from, move.to, now - move.start, move.duration);
      next[id] = { ...pose, facing: move.facing };
      if (!pose.frame) moves.current.delete(id);
    }
    currentPoses.current = next;
    setPoses(next);
    animation.current = moves.current.size ? requestAnimationFrame(animate) : null;
  }

  function position(actor: StudioActor): StudioPoint {
    return currentPoses.current[actor.id]?.point ?? { x: actor.left, y: 99 };
  }

  function moveTo(actor: StudioActor, destination: StudioPoint, bounds: DOMRect) {
    const from = position(actor);
    const to = studioDestination(destination);
    const route = studioRoute(from, to, bounds);
    if (!route) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      moves.current.delete(actor.id);
      setPose(actor.id, { point: to, facing: route.facing, frame: 0 });
      return;
    }
    moves.current.set(actor.id, { from, to, start: performance.now(), ...route });
    setPose(actor.id, { point: from, facing: route.facing, frame: 1 });
    if (animation.current === null) animation.current = requestAnimationFrame(animate);
  }

  function moveOnFloor(clientX: number, clientY: number, element: HTMLDivElement): boolean {
    if (!selectedActor || document.elementFromPoint(clientX, clientY) !== element) return false;
    const bounds = element.getBoundingClientRect();
    const point = { x: (clientX - bounds.left) / bounds.width * 100, y: (clientY - bounds.top) / bounds.height * 100 };
    if (point.y < 70) return false;
    moveTo(selectedActor, point, bounds);
    return true;
  }

  return <>
    <div
      ref={scene}
      class="st-scene"
      style={{ backgroundImage: `url("${portraitUrl(`studio/${room}.webp`)}")` }}
      onClick={(event) => moveOnFloor(event.clientX, event.clientY, event.currentTarget)}
      onTouchStart={(event) => {
        const touch = event.touches.length === 1 ? event.touches[0] : undefined;
        touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchCancel={() => { touchStart.current = null; }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        const touch = event.changedTouches[0];
        touchStart.current = null;
        if (!start || !touch || Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 10) return;
        if (moveOnFloor(touch.clientX, touch.clientY, event.currentTarget)) event.preventDefault();
      }}
    >
      {actors.map((actor) => {
        const { id, name, action, status, left } = actor;
        const art = studioWalkPath(id);
        const walk = hasArt(art);
        const pose = poses[id];
        const facing = pose?.facing ?? 'south';
        const frame = pose?.frame ?? 0;
        return <button
          key={id} type="button" data-action={action}
          data-selected={(active || selected) === id}
          data-facing={walk ? facing : undefined} data-frame={walk ? frame : undefined}
          style={{
            left: `${pose?.point.x ?? left}%`,
            bottom: `${100 - (pose?.point.y ?? 99)}%`,
            width: 'clamp(56px, 20cqw, 78px)',
            zIndex: pose ? Math.round(pose.point.y) : 99,
          }}
          onClick={() => { setActive(id); onPick(id); }}
          onKeyDown={(event) => {
            const key = KEYS[event.key];
            if (!walk || !key || !scene.current) return;
            event.preventDefault();
            const from = position(actor);
            const move = moves.current.get(id);
            const pending = move?.facing === key.facing ? move.to : from;
            setActive(id);
            moveTo(actor, { x: pending.x + key.delta.x, y: pending.y + key.delta.y }, scene.current.getBoundingClientRect());
          }}
        >
          {walk ? <div aria-hidden="true" style={{
            width: 'min(100%, 64px)', aspectRatio: '1', imageRendering: 'pixelated',
            backgroundImage: `url("${portraitUrl(art)}")`, backgroundSize: '500% 400%',
            backgroundPosition: `${frame * 25}% ${STUDIO_FACING_ROW[facing] / 3 * 100}%`,
            filter: 'drop-shadow(0 2px 1px rgb(0 0 0 / 45%))',
          }} /> : <BodySprite id={id} />}
          <span>{name}<small>{status}</small></span>
        </button>;
      })}
    </div>
    {canWalk && <small class="st-caption">멤버 선택 후 바닥을 누르거나 방향키로 이동</small>}
  </>;
}
