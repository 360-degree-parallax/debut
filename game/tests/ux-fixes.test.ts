// DEC-416 깨진 화면 일곱 가지 가운데 코드로 확인할 수 있는 것
import { describe, expect, it } from 'vitest';
import personal from '../data/personal-pulse.json';
import book from '../data/pulse-stories.json';
import post from '../data/post-ui.json';
import { F, R } from '../src/game';
import { newGame } from '../src/core/setup';
import { accountAt } from '../src/core/fan-archive';
import { ensureFeed, pulseView } from '../src/core/feed';
import type { PostRow } from '../src/core/post';
import { mailArt } from '../src/ui/Post';
import { postHandle } from '../src/ui/pulse/ids';

function game() {
  const s = newGame(8, ['T01', 'T02', 'T03', 'T20'], R, F);
  s.day = 10; s.minute = 490;
  ensureFeed(s, R);
  return s;
}
const mail = (x: Partial<PostRow>) => ({ id: 'x', kind: 'mail', title: '제목', senderKind: 'system', senderName: '알림', face: null, ...x }) as PostRow;

describe('PULSE 팬 아이디는 글 목록과 계정 화면이 같음', () => {
  const shown = (author: string, byline?: { name: string; handle: string }) => {
    const s = game(), at = s.day * 1440 + s.minute;
    s.feed!.posts = [{ id: 'q', kind: 'fan', author, ...(byline ? { byline } : {}), text: '글', at, likes: 1, comments: 0, photo: null, signal: null, lines: [] } as never];
    const v = pulseView(s, R)[0]!;
    return { s, v, at, handle: postHandle('우리팀', v) };
  };
  it('개인 반응에 적힌 옛 아이디', () => {
    let n = 0;
    for (const [name, handle] of Object.entries(personal.handles)) {
      const { s, v, at, handle: got } = shown('personal:' + handle, { name, handle });
      const a = v.authorId ? accountAt(s, v.authorId, at) : undefined;
      if (!a) continue;
      n++;
      expect(got, name).toBe(a.handle);
      expect(v.author, name).toBe(a.nick);
    }
    expect(n).toBeGreaterThan(5);
  });
  it('이름표 없이 저장된 글도 같음', () => {
    for (const f of book.fans.slice(0, 8)) {
      const { s, v, at, handle } = shown(f.id);
      expect(handle, f.id).toBe(accountAt(s, f.id, at)!.handle);
      expect(v.tag, f.id).toBe('@' + handle);
    }
  });
});

describe('POST 그림은 보낸 사람과 맞음', () => {
  const s = game();
  it('트레이너는 트레이너, 멤버는 그 멤버', () => {
    expect(mailArt(s, mail({ senderKind: 'company', senderName: '트레이너' }))).toContain('contacts/trainer');
    for (const m of s.members) {
      const card = (post.art.byMember.pr_fan as Record<string, string>)[m.id]!;
      expect(mailArt(s, mail({ senderKind: 'member', senderName: m.name, face: m.id }))).toContain(card);
      expect(mailArt(s, mail({ senderKind: 'member', senderName: m.name }))).toContain(card);
    }
  });
  it('사람이 없는 알림 · 빈 칸에는 얼굴을 세우지 않음', () => {
    for (const row of [mail({}), undefined]) expect(mailArt(s, row)).toContain('ilshin-office');
  });
});
