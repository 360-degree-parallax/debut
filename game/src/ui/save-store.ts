// 브라우저 저장소와 게임 엔진 사이. 현재 기록을 먼저 확정하고 남는 공간만 백업에 쓴다.
import { importSave, serialize } from '../core/save';
import { SAVE_VERSION, type GameState } from '../core/model';
import { decodeSlot, encodeSlot, slotCount, slotKey, validSlot, type SaveMeta } from '../core/save-slots';

const main = 'debut-save';
const recent = main + '-backup-1';
const older = main + '-backup-2';
type Slots = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const failed = '저장하지 못했어요. 창을 닫기 전에 저장 공간을 확인하고 다시 시도해 주세요.';
export const limited = '현재 진행은 저장했지만 백업 공간이 부족해요.';
export const blocked = '저장 기록을 읽지 못해 자동 저장을 멈췄어요. 다시 열어 보거나 기존 기록을 지우고 새로 시작해 주세요.';

export function saveStore(storage: () => Slots = () => localStorage) {
  let previous: string | null = null;
  let locked = false;
  let replacing = false;
  let skipRecent = false;
  function read(accept: (s: GameState) => boolean) {
    let found = false;
    try {
      const db = storage();
      for (const key of [main, recent, older]) {
        const raw = db.getItem(key);
        if (raw === null) continue;
        found = true;
        if (key === main) {
          // 더 새 빌드에서 쓴 원본은 이전 백업으로 덮어쓰지 않는다.
          let version: unknown;
          try { version = JSON.parse(raw)?.version; } catch { /* 손상된 JSON은 백업 검사 */ }
          if (typeof version === 'number' && version > SAVE_VERSION) break;
        }
        const result = importSave(raw);
        if (!result.ok || !accept(result.state)) continue;
        previous = raw;
        if (key === main) return { state: result.state, note: '' };
        skipRecent = key === older;
        // 깨진 원본을 백업으로 밀어 넣지 않는다.
        try { db.setItem(main, raw); }
        catch { return { state: result.state, note: '백업을 열었어요. ' + failed }; }
        return { state: result.state, note: '최근 저장을 읽지 못해 백업에서 이어갈게요.' };
      }
    } catch { found = true; }
    locked = found;
    return { state: null, note: locked ? blocked : '' };
  }

  function replace() {
    locked = false;
    replacing = true;
    skipRecent = false;
    previous = null;
  }

  function write(state: GameState): string {
    if (locked) return blocked;
    try {
      const raw = serialize(state);
      const db = storage();
      if (replacing) {
        db.removeItem(older);
        db.removeItem(recent);
      }
      // 용량이 모자라면 오래된 백업부터 비운다. 현재 기록은 절대 먼저 삭제하지 않는다.
      try { db.setItem(main, raw); }
      catch (error) {
        if (!(error instanceof Error) || error.name !== 'QuotaExceededError') throw error;
        db.removeItem(older);
        try { db.setItem(main, raw); }
        catch { db.removeItem(recent); db.setItem(main, raw); }
      }
      replacing = false;
      const snapshot = previous;
      previous = raw;
      if (snapshot && snapshot !== raw) {
        try {
          const first = skipRecent ? null : db.getItem(recent);
          if (first !== snapshot) {
            if (first) db.setItem(older, first);
            db.setItem(recent, snapshot);
            skipRecent = false;
          }
        } catch { return limited; }
      }
      return '';
    } catch { return failed; }
  }
  return { read, write, replace };
}

// ── 수동 슬롯(06). 자동 저장(메인 키 + 백업 2)과 키가 달라 서로 건드리지 않는다. ──
export const slotNewer = '더 새 판 게임이 쓴 슬롯이라 덮어쓰지 않았어요.';
export const slotBad = '슬롯 번호가 맞지 않아요.';
export type SlotInfo =
  | { index: number; status: 'empty' }
  | { index: number; status: 'ok'; meta: SaveMeta; edited: boolean }
  | { index: number; status: 'newer' | 'broken' };

export function slotStore(storage: () => Slots = () => localStorage) {
  const info = (index: number): SlotInfo => {
    const raw = storage().getItem(slotKey(index));
    if (raw === null) return { index, status: 'empty' };
    const r = decodeSlot(raw);
    return r.kind === 'ok' ? { index, status: 'ok', meta: r.meta, edited: r.edited } : { index, status: r.kind };
  };
  return {
    list(): SlotInfo[] {
      try { return Array.from({ length: slotCount() }, (_, i) => info(i + 1)); }
      catch { return Array.from({ length: slotCount() }, (_, i) => ({ index: i + 1, status: 'broken' as const })); }
    },
    /** 쓰기. 더 새 판이 쓴 슬롯은 덮지 않음. 빈 글 = 성공, 아니면 안내 글. */
    write(index: number, state: GameState): string {
      if (!validSlot(index)) return slotBad;
      try {
        const db = storage();
        const old = db.getItem(slotKey(index));
        if (old !== null && decodeSlot(old).kind === 'newer') return slotNewer;
        db.setItem(slotKey(index), JSON.stringify({...JSON.parse(encodeSlot(state)), savedAt: Date.now()}));
        return '';
      } catch { return failed; }
    },
    read(index: number): { state: GameState | null; note: string; savedAt?:number } {
      if (!validSlot(index)) return { state: null, note: slotBad };
      try {
        const raw = storage().getItem(slotKey(index));
        if (raw === null) return { state: null, note: '' };
        const r = decodeSlot(raw);
        return r.kind === 'ok' ? { state: r.state, note: '', savedAt:Number(JSON.parse(raw).savedAt)||undefined } : { state: null, note: r.kind === 'newer' ? slotNewer : blocked };
      } catch { return { state: null, note: blocked }; }
    },
    delete(index: number): string {
      if (!validSlot(index)) return slotBad;
      try {
        const db = storage();
        const old = db.getItem(slotKey(index));
        if (old !== null && decodeSlot(old).kind === 'newer') return slotNewer;
        db.removeItem(slotKey(index));
        return '';
      } catch { return failed; }
    },
  };
}
