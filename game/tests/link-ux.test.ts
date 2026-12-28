// LINK 개편(친구 · 대화 · 사진첩): 배지 숫자 · 미리보기 읽음 없음 · 광고 삭제 — 순수 함수 시험.
import { describe, expect, it } from 'vitest';
import { ensureChat } from '../src/core/chat';
import { act, newTestGame } from '../src/game';
import { rooms, searchLinkRooms, linkLists, linkTabBadge, previewLines, unreadLinkMessages } from '../src/ui/link-rooms';
import { chatTabCount } from '../src/ui/LinkHome';
import { clearDrafts, currentChoice, getDraft, isCommitEnter, sendDraft, setDraft, type Choice } from '../src/ui/link-drafts';
import { GALLERY, galleryDef, galleryItems, photoId, syncGallery } from '../src/ui/gallery-defs';
import { toggleHeart } from '../src/core/gallery';
import { attachment } from '../src/ui/link-frames';
import { deserialize, serialize } from '../src/core/save';
import { SAVE_VERSION } from '../src/core/model';
import type { GameState } from '../src/core/model';
import rooms_src from '../src/ui/link-rooms.ts?raw';
import home_src from '../src/ui/LinkHome.tsx?raw';
import faces_src from '../src/ui/LinkFaces.tsx?raw';
import side_src from '../src/ui/LinkSide.tsx?raw';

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
  it('A-2 목록은 방/스레드가 아닌 도착한 미열람 수신 메시지 수를 표시한다',()=>{
    const st=world(), member=st.members[0]!.id, ch=ensureChat(st);
    st.phase='morning';
    const at=st.day*1440+st.minute;
    const first=ch.threads.find(t=>t.room===member)!;
    first.lines.push(
      {at,from:member,text:'두 번째 받은 말'},
      {at,from:'manager',text:'내가 한 말'},
      {at,from:'system',text:'시스템 메시지'},
      {at,from:member,text:'알림',kind:'note'},
      {at,from:member,text:'결과',kind:'result'},
      {at:at+1,from:member,text:'아직 미래인 줄'},
    );
    ch.threads.push(
      {...thread(member,'member',true),id:'already-read'},
      {...thread(member,'member',false),id:'phone-record',kind:'call'},
      {...thread(member,'member',false),id:'future-thread',at:at+1},
    );
    const inbox={day:st.day,minute:st.minute,from:member,to:'manager',text:'받은편지함 연락',read:false};
    st.inbox=[
      {...inbox,id:'direct',channel:'dm'},
      {...inbox,id:'group',channel:'group'},
      {...inbox,id:'read',channel:'dm',read:true},
      {...inbox,id:'future',channel:'dm',minute:st.minute+1},
    ];
    const before=JSON.stringify(st);
    const count=unreadLinkMessages(st);
    expect(count.get(member)).toBe(3);
    expect(count.get('group')).toBe(1);
    expect(count.get('producer')).toBe(1);
    expect(JSON.stringify(st)).toBe(before);
  });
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
    for (const src of [rooms_src, home_src, faces_src, side_src]) expect(src).not.toMatch(/chat\.read|readRoom|\.read\s*=\s*true/);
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

describe('답장 초안 · 보내기', () => {
  const mk = (n: { v: number }): Choice[] => [
    { key: 'r:a', label: '네, 갈게요', run: () => { n.v++; } },
    { key: 'r:b', label: '오늘은 어려워요', run: () => { n.v += 10; } },
  ];
  it('방마다 초안이 따로 남음 · 방을 바꿔도 다른 방 초안이 섞이지 않음', () => {
    clearDrafts();
    const choices = mk({ v: 0 });
    setDraft('T01', choices[0]!);
    setDraft('T02', choices[1]!);
    expect(getDraft('T01')?.key).toBe('r:a');
    expect(getDraft('T02')?.key).toBe('r:b');
    expect(getDraft('T03')).toBeUndefined();
    setDraft('T01', null);
    expect(getDraft('T01')).toBeUndefined();
    expect(getDraft('T02')?.key).toBe('r:b');
  });
  it('추천을 눌러도 보내지지 않음 · 보내기는 한 번만 처리(두 번 눌러도 1회)', () => {
    clearDrafts();
    const n = { v: 0 };
    const choices = mk(n);
    setDraft('T01', choices[0]!);
    expect(n.v).toBe(0);
    expect(sendDraft('T01', choices)).toBe(true);
    expect(sendDraft('T01', choices)).toBe(false);
    expect(n.v).toBe(1);
  });
  it('초안이 없거나 없어진 답이면 아무것도 보내지 않음 · 취소하면 비움', () => {
    clearDrafts();
    const n = { v: 0 };
    const choices = mk(n);
    expect(sendDraft('T01', choices)).toBe(false);
    setDraft('T01', { key: 'r:zzz', label: '없는 답' });
    expect(currentChoice('T01', choices)).toBeUndefined();
    expect(sendDraft('T01', choices)).toBe(false);
    setDraft('T01', choices[1]!);
    setDraft('T01', null);
    expect(sendDraft('T01', choices)).toBe(false);
    expect(n.v).toBe(0);
  });
  it('한글 조합 중 Enter · 229 · 길게 눌러 반복된 Enter는 확정 아님', () => {
    expect(isCommitEnter({ key: 'Enter' })).toBe(true);
    expect(isCommitEnter({ key: 'Enter', isComposing: true })).toBe(false);
    expect(isCommitEnter({ key: 'Enter', keyCode: 229 })).toBe(false);
    expect(isCommitEnter({ key: 'Enter', repeat: true })).toBe(false);
    expect(isCommitEnter({ key: 'a' })).toBe(false);
  });
});

describe('사진첩', () => {
  const photoThread = (room: string, tpl: string, at: number, vars: Record<string, string> = {}) => ({
    id: `p-${tpl}-${room}`, kind: 'member' as const, room, tpl, members: [room], at,
    lines: [{ at, from: room, text: '사진', kind: 'photo' as const, meta: '' }], turn: -1, status: 'read' as const, read: true, chosen: [], vars,
  });
  const world2 = () => {
    const st = newTestGame(41);
    const ch = ensureChat(st);
    const [a] = st.members;
    return { st, ch, id: a!.id };
  };
  it('받은 것만 목록에 있고 미획득은 보이지 않음 · 얻은 순', () => {
    const { st, ch } = world2();
    expect(galleryItems(st)).toEqual([]);
    ch.threads.push(photoThread('T01', 'lf_cat', 100), photoThread('T02', 'mem_rest', 50));
    syncGallery(st);
    expect(galleryItems(st).map((x) => x.id)).toEqual(['live:tea:T02', 'live:cat:T01']);
    expect(GALLERY.length).toBeGreaterThan(galleryItems(st).length); // 정의가 더 많아도 안 얻은 것은 안 나옴
    expect(galleryItems(st).every((x) => st.gallery?.[x.id])).toBe(true);
  });
  it('최초 획득 시점은 다시 동기화해도 덮이지 않음', () => {
    const { st, ch } = world2();
    ch.threads.push(photoThread('T01', 'lf_cat', 100));
    syncGallery(st);
    const first = st.gallery!['live:cat:T01']!.at;
    ch.threads[0]!.lines[0]!.at = 90;
    syncGallery(st); syncGallery(st);
    expect(st.gallery!['live:cat:T01']!.at).toBe(first);
    expect(first).toBe(100);
  });
  it('하트: 켜고 끄기 · 하트 필터 · 얻지 않은 장면은 하트 불가 · 인물/그룹 필터', () => {
    const { st, ch } = world2();
    ch.threads.push(photoThread('T01', 'lf_cat', 100), photoThread('T02', 'mem_rest', 120));
    syncGallery(st);
    expect(toggleHeart(st, 'live:cat:T03')).toBe(false);
    expect(st.gallery!['live:cat:T03']).toBeUndefined();
    expect(toggleHeart(st, 'live:cat:T01')).toBe(true);
    expect(galleryItems(st, { kind: 'heart' }).map((x) => x.id)).toEqual(['live:cat:T01']);
    expect(galleryItems(st, { kind: 'who', who: 'T02' }).map((x) => x.id)).toEqual(['live:tea:T02']);
    expect(galleryItems(st, { kind: 'group' })).toEqual([]);
    expect(toggleHeart(st, 'live:cat:T01')).toBe(false); // 마지막 하트 해제 → 하트 필터는 빈 목록
    expect(galleryItems(st, { kind: 'heart' })).toEqual([]);
  });
  it('저장 슬롯이 달라도 하트가 새지 않음 · 저장 → 복원하면 그대로', () => {
    const a = world2(); const b = world2();
    a.ch.threads.push(photoThread('T01', 'lf_cat', 100));
    syncGallery(a.st); toggleHeart(a.st, 'live:cat:T01');
    expect(b.st.gallery).toBeUndefined();
    const back = deserialize(serialize(a.st));
    expect(back.gallery).toEqual(a.st.gallery);
    expect(back.version).toBe(SAVE_VERSION);
  });
  it('원화 모음은 만나지 않은 인물이면 열리지 않음(DAY 8 이후여도)', () => {
    const { st } = world2();
    st.day = 20;
    syncGallery(st);
    expect(galleryItems(st).some((x) => x.id.startsWith('cast:'))).toBe(false);
  });
  it('받은 사진 연결은 기존 첨부 규칙(attachment)과 같은 그림을 가리킴', () => {
    for (const [tpl, from] of [['lf_cat', 'T01'], ['lf_window', 'T02'], ['mem_rest', 'T03'], ['sl_great_photo', 'T20']] as const) {
      const id = photoId(tpl, from)!;
      expect(galleryDef(id)?.image).toBe('art/link-live/' + attachment(tpl, from) + '.webp');
    }
  });
});

it('아직 안 온 첫 줄과 예약 DM은 목록·검색·미열람 수에 먼저 보이지 않는다', () => {
  const s = world();
  s.phase = 'morning';
  const id = s.members[0]!.id;
  const now = s.day * 1440 + s.minute;
  const next = thread(id, 'member', false, '비공개첫줄');
  next.at = now;
  next.lines[0]!.at = now + 1;
  ensureChat(s).threads = [next];
  s.inbox = [{id:'later', day:s.day, minute:s.minute + 2, from:id, to:'manager',
    text:'예약내용', read:false, channel:'dm'}];
  const preview = () => rooms(s).find(r => r.id === id)!.preview;
  expect(preview()).toBe('');
  expect(searchLinkRooms(s, linkLists(s), '비공개첫줄').chats).toHaveLength(0);
  expect(unreadLinkMessages(s).has(id)).toBe(false);
  s.minute++;
  expect(preview()).toBe('비공개첫줄');
  expect(unreadLinkMessages(s).get(id)).toBe(1);
  s.minute++;
  expect(preview()).toBe('예약내용');
  expect(unreadLinkMessages(s).get(id)).toBe(2);
});
