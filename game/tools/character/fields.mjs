// 인물 편집기가 고칠 수 있는 칸과 값의 규칙. 편집 화면(event-tool/app/people*.mjs)과 반영기(character-apply.mjs)가 이 파일 하나를 같이 쓴다.
// 브라우저에서도 부르므로 node 전용 모듈을 쓰지 않는다. 파일과 칸은 여기 적힌 것만 열리고, 변경 묶음이 경로를 정하지 못한다.
export const PROFILE = 'roster-profile.json';
export const TEXT_MAX = 40, LIST_MAX = 12;

const day = (v) => { const m = /^(\d{2})-(\d{2})$/.exec(v), max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; return !!m && +m[2] >= 1 && +m[2] <= (max[+m[1] - 1] ?? 0); };
const text = (v) => (typeof v !== 'string' ? '글로 적어 주세요.' : !v.trim() ? '비워 둘 수 없어요.' : v !== v.trim() ? '앞뒤의 빈칸을 지워 주세요.' : /\p{Cc}/u.test(v) ? '한 줄로 적어 주세요.' : [...v].length > TEXT_MAX ? `${TEXT_MAX}자까지 적을 수 있어요.` : null);
/** 순서가 있는 낱말 목록. words가 있으면 그 안에서만 고른다 */
const list = (v, words) => {
  if (!Array.isArray(v)) return '목록으로 적어 주세요.';
  if (!v.length) return '하나는 있어야 해요.';
  if (v.length > LIST_MAX) return `${LIST_MAX}개까지 적을 수 있어요.`;
  for (const x of v) { const bad = text(x); if (bad) return bad; if (words && !words.includes(x)) return `낱말 목록에 없는 말이에요: ${x}`; }
  return new Set(v).size < v.length ? '같은 말이 두 번 있어요.' : null;
};

/** 칸 이름 → { 이름, 종류, 원본 파일, 규칙 }. used = 게임에서 쓰이는 곳. rule(값, 원본 파일 내용) = 문제 한 줄 또는 null */
export const MEMBER = {
  birthday: { label: '생일', used: '프로필 화면 · 생일 이벤트가 열리는 날', type: 'day', file: PROFILE, rule: (v) => (typeof v === 'string' && day(v) ? null : '달력에 있는 날짜를 MM-DD로 적어 주세요.') },
  hometown: { label: '고향', used: '프로필 화면 · LINK 글의 {고향} 자리', type: 'text', file: PROFILE, rule: text },
  stageName: { label: '활동명', used: '아직 게임 화면에 나오지 않아요. 값만 보관해요', type: 'name', file: PROFILE, rule: (v) => (v === null ? null : text(v)) },
  specialty: { label: '특기', used: '프로필 화면 · 멤버 카드 · LINK 글의 {특기} 자리', type: 'text', file: PROFILE, rule: text },
  hobbies: { label: '취미', used: '프로필 화면 · LINK 글의 {취미} 자리', type: 'list', file: PROFILE, rule: (v) => list(v) },
  likes: { label: '좋아함', used: '프로필 화면(알아낸 것만) · LINK 글의 취향 힌트', type: 'words', file: PROFILE, rule: (v, src) => list(v, src.giftTags) },
  dislikes: { label: '싫어함', used: '프로필 화면(알아낸 것만) · LINK 글의 취향 힌트', type: 'words', file: PROFILE, rule: (v, src) => list(v, src.giftTags) },
};
export const ENTITY = { member: { label: '멤버', fields: MEMBER } };
export const fieldOf = (entity, field) => (Object.hasOwn(ENTITY, entity) && Object.hasOwn(ENTITY[entity].fields, field) ? ENTITY[entity].fields[field] : undefined);

/** 다른 칸 · 다른 사람과 맞아야 하는 것. row = 고친 뒤의 원본 한 줄, rows = 고친 뒤의 모두 */
export function pairRule(entity, row, rows) {
  if (entity !== 'member') return [];
  const out = [], both = (row.likes ?? []).filter((x) => (row.dislikes ?? []).includes(x)), twin = row.birthday && rows.find((r) => r.id !== row.id && r.birthday === row.birthday);
  if (both.length) out.push({ fields: ['likes', 'dislikes'], text: `좋아함과 싫어함에 같은 말이 있어요: ${both.join(', ')}` });
  if (twin) out.push({ fields: ['birthday'], text: `${twin.id}와 생일이 같아요. 생일은 한 사람씩 달라야 해요.` }); // 같은 날 생일 사건은 한 사람만 열린다
  return out;
}
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** 화면과 알림에 적는 값 */
export const show = (v) => (v === null ? '없음' : v === undefined ? '칸 없음' : Array.isArray(v) ? v.join(' · ') : String(v));
