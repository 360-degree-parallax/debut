// DEC-234: 새 옷을 받으면 이야기가 끝난 뒤 짧은 알림 한 줄. 불러온 판에 이미 있던 옷은 알리지 않음(의상 입구의 새 표시만).
import { useEffect, useRef, useState } from 'preact/hooks';
import { WARDROBE, gotOutfits, outfit, type OutfitId } from '../core/wardrobe';
import type { GameState } from '../core/model';
import './wardrobe.css';

export function OutfitNotice({ s, quiet }: { s: GameState; quiet: boolean }) {
  const got = gotOutfits(s);
  const before = useRef<{ s: GameState; got: string[] } | null>(null);
  const [wait, setWait] = useState<string[]>([]);
  useEffect(() => {
    const prior = before.current;
    before.current = { s, got };
    if (!prior || prior.s !== s) { setWait([]); return; }
    const add = got.filter((k) => !prior.got.includes(k));
    if (add.length) setWait((w) => [...w, ...add]);
  }, [s, got.join()]);
  const show = quiet ? wait[0] : undefined;
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(() => setWait((w) => w.slice(1)), 2600);
    return () => clearTimeout(t);
  }, [show]);
  if (!show) return null;
  const [member, id] = show.split(':') as [string, OutfitId];
  const name = s.members.find((m) => m.id === member)?.name ?? '';
  return <p class="wr-toast" role="status">{WARDROBE.text.got.replace('{이름}', name).replace('{옷}', outfit(member, id).name)}</p>;
}
