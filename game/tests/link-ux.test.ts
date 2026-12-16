// LINK 개편(친구 · 대화 · 사진첩): 배지 숫자 · 미리보기 읽음 없음 · 광고 삭제 — 순수 함수 시험.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ensureChat } from '../src/core/chat';
import { act, newTestGame } from '../src/game';
import { linkLists, linkTabBadge, previewLines } from '../src/ui/link-rooms';
import { chatTabCount } from '../src/ui/LinkHome';
import type { GameState } from '../src/core/model';

type Kind = 'outsider' | 'junk' | 'member';
const thread = (room: string, kind: Kind, read: boolean, text = '안녕하세요') => ({
  id: `t-${room}`, kind, room, tpl: 'x', members: kind === 'member' ? [room] : [], at: 0, lines: [{ at: 0, from: room, text }],
  turn: -1, status: 'read' as const, read, chosen: [], vars: {},
});

/** 안 읽은 멤버 방 2개 + 새 연락 3개(바깥 둘 + 잡연락 하나) */
function world(): GameState {
  const st = newTestGame(31);
  const ch = ensureChat(st);
  const [a, b] = st.members;
  ch.threads.push(
    thread(a!.id, 'member', false, '오늘 연습 끝나고 봐요'), thread(b!.id, 'member', false, '잠깐 시간 돼요?'),
    thread('ceo', 'outsider', false, '대표예요'), thread('producer', 'outsider', false, '곡 얘기 좀'), thread('junk', 'junk', false, '(광고) 지금 바로'),
  );
  return st;
}

describe('LINK 대화 배지 = 대화 + 새 연락(중복 없이)', () => {
  it('미확인 2방 + 새 연락 3방 = 5 · 미리보기는 그대로 5 · 한 방을 실제로 열면 4', () => {
    const st = world();
    const L = linkLists(st);
    expect(L.counts.chats).toBe(2);
    expect(L.counts.fresh).toBe(3);
    expect(chatTabCount(st)).toBe(5);
    expect(linkTabBadge(st)).toEqual({ kind: 'action', n: 5 });
    const before = JSON.stringify(st);
    previewLines(st, 'ceo'); previewLines(st, 'junk'); linkLists(st);
    expect(JSON.stringify(st)).toBe(before);
    expect(chatTabCount(st)).toBe(5);
    act.chat.read(st, 'ceo'); // 「대화 열기」 뒤 방이 마운트될 때 도는 기존 읽음
    expect(chatTabCount(st)).toBe(4);
    expect(linkLists(st).friends.some((r) => r.id === 'ceo')).toBe(true); // 읽으면 친구 · 대화 쪽으로 옮겨 감
  });
  it('목록을 그리는 쪽 소스는 읽음 처리를 부르지 않는다(첫 방 자동 읽음 없음)', () => {
    for (const f of ['link-rooms.ts', 'LinkHome.tsx', 'LinkPreview.tsx']) {
      const src = readFileSync(new URL('../src/ui/' + f, import.meta.url), 'utf8');
      expect(src, f).not.toMatch(/chat\.read|readRoom|\.read\s*=\s*true/);
    }
  });
  it('미리보기는 안 읽은 말만 보여 줌 · 읽은 뒤에는 비어 있음', () => {
    const st = world();
    expect(previewLines(st, 'ceo').map((l) => l.text)).toEqual(['대표예요']);
    act.chat.read(st, 'ceo');
    expect(previewLines(st, 'ceo')).toEqual([]);
  });
});

describe('광고(잡연락) 삭제', () => {
  it('지우면 새 연락 · 친구 어디에도 없고, 저장 → 다시 불러와도 되살아나지 않음', () => {
    const st = world();
    expect(linkLists(st).fresh.map((r) => r.id)).toContain('junk');
    expect(linkLists(st).friends.some((r) => r.id === 'junk')).toBe(false);
    act.chat.dismissJunk(st);
    expect(linkLists(st).fresh.map((r) => r.id)).not.toContain('junk');
    expect(chatTabCount(st)).toBe(4);
    const back = JSON.parse(JSON.stringify(st)) as GameState;
    expect(linkLists(back).fresh.map((r) => r.id)).not.toContain('junk');
    expect(linkLists(back).friends.some((r) => r.id === 'junk')).toBe(false);
  });
});
