// 첫 방송을 본 날 「한 번 더 보기」: ① 빈 「퇴사 예정일」 → ② 그 멤버의 엔딩만 다시 → ③ 미룸. 가로 전용.
// 언제 나오고 어떻게 넘어가는지는 core/stage-day.ts. 글 · 그림 표는 data/last-look.json. 퇴사 예정일은 저장하지 않는다.
import { useEffect, useRef, useState } from 'preact/hooks';
import data from '../../data/last-look.json';
import { hasArt } from '../art';
import { FINALE } from '../core/finale';
import { nextLook, type LookStep, type ShowDay } from '../core/stage-day';
import type { GameState } from '../core/model';
import { portraitUrl } from './Face';

/** 두 번 누르기가 ②를 바로 지나치지 않게 잠깐 누름을 받지 않음. */
const TAP_WAIT = 400;

/** 엔딩에 잡은 사람의 그림. 둘이 마친 날은 준희. 표에 없으면 그 멤버 사진, 그것도 없으면 네 사람 무대. */
export function lookArt(id: string | undefined, has: (path: string) => boolean = hasArt): { path: string; fx: number; cut?: number } {
  const key = id === 'duo' ? 'T20' : id ?? '';
  const row = (data.art as Record<string, { path: string; fx: number; cut?: number; next?: string; nextFx?: number }>)[key];
  if (row) return row.next && has(row.next) ? { path: row.next, fx: row.nextFx ?? row.fx } : { path: row.path, fx: row.fx, cut: row.cut };
  const own = `roster/pixel/vn-1221/${key}.png`;
  return has(own) ? { path: own, fx: 0.5 } : data.fallback;
}

export function LastLook({ t, step, run }: { t: ShowDay; step: LookStep; run: (f: (s: GameState) => unknown) => void }) {
  const pic = lookArt(t.pick?.id);
  const [ratio, setRatio] = useState(1.5);
  const since = useRef(0);
  const next = () => run((x) => nextLook(x, step));
  useEffect(() => {
    if (step !== 'lookReplay') return;
    since.current = performance.now();
    const id = setTimeout(next, data.replayMs);
    return () => clearTimeout(id);
  }, [step]);
  const title = FINALE.date.title;
  const label = step === 'lookAsk' ? title : step === 'lookReplay' ? data.replay : data.later.join(' ');
  return (
    <div class={`sd ll ${step}`} role="dialog" aria-modal="true" aria-label={label}>
      <img class={`ll-pic${ratio < 1 ? ' tall' : ''}`} src={portraitUrl(pic.path)} alt="" draggable={false}
        style={{ '--fx': pic.fx, '--cut': pic.cut ?? 9, '--ar': ratio } as never}
        onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1.5)} />
      <i class="ll-side" />
      <i class="ll-floor" />
      {step === 'lookAsk' && (
        <div class="ll-ask">
          <div class="ll-field" role="img" aria-label={`${title}, ${data.empty}`}>
            <span>{title}</span>
            <u><i /></u>
          </div>
          <p>{data.lines.map((l) => <span key={l}>{l}</span>)}</p>
        </div>
      )}
      {step === 'lookLater' && <h2 class="ll-later">{data.later.map((l) => <span key={l}>{l} </span>)}</h2>}
      {step === 'lookReplay'
        ? <>
          <div class="ll-time" aria-hidden="true"><i style={{ animationDuration: `${data.replayMs}ms` }} /></div>
          <button type="button" class="ll-skip" aria-label={data.skip} onClick={() => { if (performance.now() - since.current >= TAP_WAIT) next(); }} />
        </>
        : <button type="button" class="ll-btn" key={step} onClick={next}>{step === 'lookAsk' ? data.again : data.home}</button>}
    </div>
  );
}
