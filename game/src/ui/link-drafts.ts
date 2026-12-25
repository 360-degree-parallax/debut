// LINK 방별 답장 초안(화면 상태, 저장하지 않음). 추천 답을 누르면 초안만 바뀌고, 「보내기」를 눌러야 한 번 처리됨.
// 고른 답의 효과는 그 답의 선택 id(키)에만 붙는다 — 초안 글이 달라지는 자유 입력에는 효과를 주지 않으므로 초안 글은 고칠 수 없다.
export interface Choice { key: string; label: string; /** 답 옆에 작게 붙는 드는 돈 */ note?: string; run: () => void }
interface Draft { key: string; text: string }

const drafts = new Map<string, Draft>();

export const getDraft = (room: string): Draft | undefined => drafts.get(room);
export function setDraft(room: string, c: Pick<Choice, 'key' | 'label'> | null): void {
  if (c) drafts.set(room, { key: c.key, text: c.label }); else drafts.delete(room);
}
export const clearDrafts = (): void => drafts.clear();

/** 지금 보이는 답 중 초안과 같은 것(없어진 답의 초안은 무시) */
export const currentChoice = (room: string, choices: readonly Choice[]): Choice | undefined => {
  const d = drafts.get(room);
  return d ? choices.find((c) => c.key === d.key && c.label === d.text) : undefined;
};

/** 보내기: 초안을 먼저 비운 뒤 그 답을 한 번만 실행(빠른 두 번 탭 · 한글 Enter 겹침 방지). 보낸 게 있으면 true. */
export function sendDraft(room: string, choices: readonly Choice[]): boolean {
  const c = currentChoice(room, choices);
  if (!c) { drafts.delete(room); return false; }
  drafts.delete(room);
  c.run();
  return true;
}

/** 한글 조합 중 Enter · 키코드 229 · 길게 눌러 반복된 Enter는 확정으로 보지 않음 */
export const isCommitEnter = (e: { key: string; isComposing?: boolean; keyCode?: number; repeat?: boolean }): boolean =>
  e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && !e.repeat;
