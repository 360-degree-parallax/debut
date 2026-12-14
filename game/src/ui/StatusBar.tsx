import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { available } from '../core/studio';
import { R } from '../game';
import { HomeHeader, ResSheet } from './Home';
import { resView } from './home-view';
import { StudioMeter } from './Studio';
import './statusbar.css';

interface Props {
  s: GameState;
  onNote: () => void;
  inNote: boolean;
  storeOpen: boolean;
}

// 본문과 독립적으로 유지해 탭과 일정 단계가 바뀌어도 같은 위치에서 연다.
export function StatusBar({ s, onNote, inNote, storeOpen }: Props) {
  const [open, setOpen] = useState(false);
  const res = resView(s, R);
  useEffect(() => {
    if (storeOpen) setOpen(false);
  }, [storeOpen]);
  return <>
    <HomeHeader s={s} res={res} onNote={onNote} inNote={inNote} onRes={() => setOpen(true)} />
    {open && !storeOpen && <ResSheet s={s} res={res} onClose={() => setOpen(false)}
      extra={available(s, R) ? <StudioMeter s={s} /> : null} />}
  </>;
}
