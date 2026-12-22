import { REPORT_CATEGORIES, REPORT_PAGES, type Report } from './feedback';

export type SavedFeedback = Omit<Report, 'screenshot'> & { savedAt: number; image?: Blob };
export const BATCH_LIMIT = 8;
export const BATCH_IMAGE_LIMIT = 4 * 1024 * 1024;
const BATCH_STORE = 'drafts';
const DB_NAME = 'debut-feedback-local';

async function withDrafts<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore, complete: (value: T) => void) => void,
): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(BATCH_STORE, { keyPath: 'reportId' });
    request.onerror = request.onblocked = () => reject(request.error ?? new Error('Feedback storage unavailable'));
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(BATCH_STORE, mode);
      let result: T;
      tx.oncomplete = () => resolve(result);
      tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Feedback storage unavailable'));
      work(tx.objectStore(BATCH_STORE), value => { result = value; });
    });
  } finally { db.close(); }
}

export function readFeedbackBatch() {
  return withDrafts<SavedFeedback[]>('readonly', (store, complete) => {
    const request = store.getAll();
    request.onsuccess = () => complete((request.result as SavedFeedback[]).sort((a, b) => a.savedAt - b.savedAt));
  });
}

export function addFeedbackDraft(draft: SavedFeedback) {
  if (draft.image && (draft.image.type !== 'image/png' || draft.image.size > BATCH_IMAGE_LIMIT)) {
    return Promise.reject(new Error('Invalid attachment'));
  }
  return withDrafts<boolean>('readwrite', (store, complete) => {
    const request = store.count();
    request.onsuccess = () => {
      if (request.result >= BATCH_LIMIT) { complete(false); return; }
      store.add(draft);
      complete(true);
    };
  });
}

export function removeFeedbackDraft(id: string) {
  return withDrafts<void>('readwrite', (store, complete) => {
    store.delete(id);
    complete(undefined);
  });
}

export function capturePng(url: string): Blob {
  const prefix = 'data:image/png;base64,';
  if (!url.startsWith(prefix) || url.length > prefix.length + 4 * Math.ceil(BATCH_IMAGE_LIMIT / 3)) throw new Error('Invalid attachment');
  const bytes = Uint8Array.from(atob(url.slice(prefix.length)), char => char.charCodeAt(0));
  if (bytes.length > BATCH_IMAGE_LIMIT || bytes.length < 8 ||
      ![137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)) throw new Error('Invalid attachment');
  return new Blob([bytes], { type: 'image/png' });
}

export const feedbackImageName = (number: number) => 'DEBUT-' + String(number).padStart(2, '0') + '.png';

export function batchIssue(drafts: SavedFeedback[]) {
  const url = new URL('https://github.com/360-degree-parallax/debut-feedback/issues/new');
  url.searchParams.set('title', '[일괄 제보] ' + drafts.length + '건');
  const size = (v: Report['viewport']) => v.width + '×' + v.height;
  const copy = drafts.map((draft, index) => {
    const page = REPORT_PAGES[draft.page] ?? draft.page;
    const details = [
      '화면 · ' + [page, draft.scene].filter(Boolean).join(' · '),
      '분류 · ' + REPORT_CATEGORIES[draft.category],
      '크기 · 게임 ' + size(draft.gameViewport) + ' / 브라우저 ' + size(draft.viewport) + ' / 기기 ' + size(draft.screen),
      '방향 · ' + (draft.orientation === 'landscape' ? '가로' : '세로') + ' / DPR ' + draft.dpr,
      draft.build && '빌드 · ' + draft.build,
      draft.device.model && '기종 · ' + draft.device.model,
      draft.image && '화면 첨부 · ' + feedbackImageName(index + 1),
    ].filter(Boolean).map(line => '- ' + line).join('\n');
    return '## 제보 ' + (index + 1) + '\n\n' + details + '\n\n' + draft.message;
  }).join('\n\n');
  return { url: url.href, copy };
}

export async function batchPng(drafts: SavedFeedback[]): Promise<Blob> {
  const images: { bitmap: ImageBitmap; number: number }[] = [];
  const width = 960;
  const labelHeight = 34;
  try {
    for (const [index, draft] of drafts.entries()) {
      if (draft.image) images.push({ bitmap: await createImageBitmap(draft.image), number: index + 1 });
    }
    if (!images.length) throw new Error('No attachment');
    const rows = images.map(image => ({
      ...image,
      height: Math.max(1, Math.round(image.bitmap.height * Math.min(1, width / image.bitmap.width))),
    }));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = rows.reduce((total, row) => total + row.height + labelHeight, 0);
    if (canvas.height > 8192) throw new Error('Attachment too large');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.fillStyle = '#fff3fd';
    context.fillRect(0, 0, width, canvas.height);
    context.fillStyle = '#36235d';
    context.font = 'bold 19px sans-serif';
    let y = 0;
    rows.forEach(({ bitmap, number, height }) => {
      context.fillText('제보 ' + number + ' · ' + feedbackImageName(number), 12, y + 24);
      context.drawImage(bitmap, 0, y + labelHeight, Math.min(width, bitmap.width), height);
      y += height + labelHeight;
    });
    return await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')), 'image/png'));
  } finally { images.forEach(({ bitmap }) => bitmap.close()); }
}

export function saveFeedbackPng(image: Blob, name: string) {
  const url = URL.createObjectURL(image);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
