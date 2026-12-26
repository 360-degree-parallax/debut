// 시작 화면의 「저장 기록 열기」: 저장 화면(KA2x)을 불러오기만 되게 엶. 게임 중 저장은 수첩(ui/desk/Desk.tsx).
import { useState } from 'preact/hooks';
import { slotStore } from './save-store';
import { SavesScreen } from './desk/Saves';

const db = slotStore();

export function SlotDesk({ dev = false }: { dev?: boolean }) {
  const [open, set] = useState(false);
  const [slots] = useState(() => db.list().some((x) => x.status !== 'empty'));
  if (!slots) return null;
  return <>
    <button type="button" class="od-load" onClick={() => set(true)}>저장 기록 열기</button>
    {open && <SavesScreen dev={dev} close={() => set(false)} />}
  </>;
}
