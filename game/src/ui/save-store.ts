// 브라우저 저장소와 게임 엔진 사이. 현재 기록을 먼저 확정하고 남는 공간만 백업에 쓴다.
import { importSave, serialize } from '../core/save';
import { SAVE_VERSION, type GameState } from '../core/model';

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
