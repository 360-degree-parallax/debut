// 인물 편집기가 고칠 수 있는 칸과 값의 규칙. 편집 화면(event-tool/app/people*.mjs)과 반영기(character-apply.mjs)가 이 파일 하나를 같이 쓴다.
// 브라우저에서도 부르므로 node 전용 모듈을 쓰지 않는다. 파일과 칸은 여기 적힌 것만 열리고, 변경 묶음이 경로를 정하지 못한다.
export const PROFILE = 'roster-profile.json', SEEDS = 'roster-seeds.json', PEOPLE = 'people.json';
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

// 게임의 프로필 규칙(src/core/profile.ts)과 언어 이름표(data/bonds.json)와 같아야 한다. 어긋나면 character-edit 시험이 멈춘다
export const ORIGINS = ['오디션', '길거리', 'SNS', '추천', '이적', '재도전'], CONCEPT_MAX = 10, HEIGHT = [150, 200];
export const LANGUAGES = { ko: '한국어', ja: '일본어', en: '영어', zh: '중국어', th: '태국어' };
export const AGE = [14, 45], NAME_MAX = 10, SEEDS_OF = { vocal: '보컬', dance: '댄스', rap: '랩', charm: '매력' };
const whole = (v, [lo, hi], unit) => (v === null || (Number.isInteger(v) && v >= lo && v <= hi) ? null : `${lo}~${hi}${unit} 사이의 숫자로 적어 주세요.`);
const pair = (v) => {
  if (!Array.isArray(v) || v.length !== 2) return '낱말 두 개를 적어 주세요.';
  for (const x of v) { const bad = text(x); if (bad) return bad; if ([...x].length > CONCEPT_MAX) return `낱말마다 ${CONCEPT_MAX}자까지 적을 수 있어요.`; }
  return null;
};
const ability = (v) => { const k = Object.keys(SEEDS_OF); return !!v && typeof v === 'object' && Object.keys(v).join() === k.join() && k.every((x) => Number.isInteger(v[x]) && v[x] >= 1 && v[x] <= 5) ? null : '보컬 · 댄스 · 랩 · 매력을 1~5로 골라 주세요.'; };

// 제작용 분류. 게임의 규칙이나 출연을 바꾸지 않는다
export const ROLES = ['연습생', '아티스트', '매니저', '회사 관계자', '제작진', '업계 관계자', '가족·지인', '팬', '기타'];
export const WEIGHTS = ['중심인물', '주요 인물', '단역', '미분류'], TIMES = ['고정', '반복', '일회', '미정'];
const roles = (v) => (Array.isArray(v) && !v.length ? null : list(v, ROLES));
const casts = (v) => {
  if (!Array.isArray(v) || v.length > 60) return '배역은 60개까지 적을 수 있어요.';
  for (const c of v) { if (!c || Object.keys(c).join() !== 'work,weight,time') return '배역의 모양이 맞지 않아요.'; const bad = text(c.work); if (bad) return `작품: ${bad}`; if (!WEIGHTS.includes(c.weight) || !TIMES.includes(c.time)) return '서사 비중과 출연 빈도를 골라 주세요.'; }
  return new Set(v.map((c) => c.work)).size < v.length ? '작품마다 비중은 하나예요. 같은 작품이 두 번 있어요.' : null;
};
const maybe = (v) => (v === null ? null : text(v));
export const ART = /^roster\/people\/(P\d{3,4})-([0-9a-f]{12})\.(webp|png)$/;

/** 칸 이름 → { 이름, 종류, 원본 파일, 규칙 }. used = 게임에서 쓰이는 곳. rule(값, 원본 파일 내용) = 문제 한 줄 또는 null */
export const MEMBER = {
  birthday: { label: '생일', used: '프로필 화면 · 생일 이벤트가 열리는 날', type: 'day', file: PROFILE, rule: (v) => (typeof v === 'string' && day(v) ? null : '달력에 있는 날짜를 MM-DD로 적어 주세요.') },
  hometown: { label: '고향', used: '프로필 화면 · LINK 글의 {고향} 자리', type: 'text', file: PROFILE, rule: text },
  stageName: { label: '활동명', used: '아직 게임 화면에 나오지 않아요. 값만 보관해요', type: 'name', file: PROFILE, rule: (v) => (v === null ? null : text(v)) },
  specialty: { label: '특기', used: '프로필 화면 · 멤버 카드 · LINK 글의 {특기} 자리', type: 'text', file: PROFILE, rule: text },
  hobbies: { label: '취미', used: '프로필 화면 · LINK 글의 {취미} 자리', type: 'list', file: PROFILE, rule: (v) => list(v) },
  likes: { label: '좋아함', used: '프로필 화면(알아낸 것만) · LINK 글의 취향 힌트', type: 'words', file: PROFILE, rule: (v, src) => list(v, src.giftTags) },
  dislikes: { label: '싫어함', used: '프로필 화면(알아낸 것만) · LINK 글의 취향 힌트', type: 'words', file: PROFILE, rule: (v, src) => list(v, src.giftTags) },
  height: { label: '키', used: '프로필 화면 · 카드 그림에서 서는 높이', type: 'number', unit: 'cm', file: PROFILE, rule: (v) => whole(v, HEIGHT, 'cm') },
  nationality: { label: '국적', used: '아직 게임 화면에 나오지 않아요. 값만 보관해요', type: 'code', file: PROFILE, rule: (v) => (typeof v === 'string' && /^[A-Z]{2}$/.test(v) ? null : 'KR처럼 영어 대문자 두 글자로 적어 주세요.') },
  languages: { label: '할 줄 아는 말', used: '프로필 화면', type: 'langs', file: PROFILE, rule: (v) => (v === null ? null : list(v, Object.keys(LANGUAGES))) },
  origin: { label: '처음 만난 길', used: '프로필 화면 · 멤버 카드 한 줄', type: 'pick', words: ORIGINS, file: PROFILE, rule: (v) => (ORIGINS.includes(v) ? null : '정해진 길에서 골라 주세요.') },
  concept: { label: '콘셉트', used: '프로필 화면 · LINK 카드의 두 낱말(방송 이미지 · 회사 포지션)', type: 'pair', file: PROFILE, rule: pair },
  name: { label: '이름', used: '게임 전체. 이미 저장한 게임의 멤버 이름은 그대로예요', type: 'text', file: SEEDS, rule: (v) => text(v) ?? ([...v].length > NAME_MAX ? `${NAME_MAX}자까지 적을 수 있어요.` : null) },
  age: { label: '나이', used: '멤버 정보. 이미 저장한 게임에는 나이가 비어 있을 때만 채워져요', type: 'number', unit: '세', file: SEEDS, rule: (v) => whole(v, AGE, '세') },
  position: { label: '포지션', used: '멤버 정보. 새로 만나는 멤버부터 나와요', type: 'none', file: SEEDS, rule: (v) => (v === null ? null : text(v) ?? ([...v].length > CONCEPT_MAX ? `${CONCEPT_MAX}자까지 적을 수 있어요.` : null)) },
  seed: { label: '잠재력', used: '새로 만나는 멤버의 능력 한계. 이미 저장한 게임의 능력은 그대로예요', type: 'seed', file: SEEDS, rule: ability },
  roles: { label: '인물 역할', used: '제작용 분류. 게임은 바뀌지 않아요. 고르지 않으면 미정이에요', type: 'roles', file: PEOPLE, rule: roles },
  casts: { label: '배역', used: '제작용 분류. 작품이나 회차마다 비중과 빈도를 적어요', type: 'casts', file: PEOPLE, rule: casts },
};
/** 멤버 외 인물. 새 명부(people.json)에만 있고, 등록해도 영입 명단이나 게임에 나오지 않는다 */
export const PERSON = {
  name: { label: '이름', used: '제작용 명부. 게임 속 표시 이름은 그대로예요', type: 'text', rule: text },
  org: { label: '소속', used: '제작용 명부', type: 'none', rule: maybe },
  period: { label: '활동 시기', used: '제작용 명부', type: 'none', rule: maybe },
  roles: MEMBER.roles, casts: MEMBER.casts,
  portrait: { label: '기본 초상화', used: '이벤트 맵의 인물 명부. 게임 화면에는 저절로 나오지 않아요', type: 'art', rule: (v) => (v === null || (typeof v === 'string' && ART.test(v)) ? null : '초상화 파일의 자리가 맞지 않아요.') },
  active: { label: '쓰는 중', used: '쉬는 인물은 새 배역에 고르지 않아요. ID는 다시 쓰지 않아요', type: 'flag', rule: (v) => (typeof v === 'boolean' ? null : '쓰는지 골라 주세요.') },
};
for (const f of new Set(Object.values(PERSON))) if (f !== MEMBER.roles && f !== MEMBER.casts) f.file = PEOPLE;
/** 등록: 빈 ID에 한 줄을 넣는다(before = null). 되돌리기는 거꾸로 */
export const NEW = 'new', newPerson = (id) => ({ id, name: '', org: null, period: null, roles: [], casts: [], portrait: null, active: true });
const whole1 = (v, id) => {
  if (v === null) return null;
  if (typeof v !== 'object' || Object.keys(v).join() !== Object.keys(newPerson(id)).join() || v.id !== id) return '등록할 인물의 모양이 맞지 않아요.';
  for (const [k, f] of Object.entries(PERSON)) { const bad = f.rule(v[k]); if (bad) return `${f.label}: ${bad}`; }
  return v.portrait && ART.exec(v.portrait)[1] !== id ? '다른 인물의 초상화예요.' : null;
};
export const ENTITY = { member: { label: '멤버', box: 'members', id: /^T\d{2}$/, fields: MEMBER }, person: { label: '멤버 외 인물', box: 'people', id: /^P\d{3,4}$/, fields: { ...PERSON, [NEW]: { label: '등록', file: PEOPLE, rule: (v, src, id) => whole1(v, id) } } } };
export const fieldOf = (entity, field) => (Object.hasOwn(ENTITY, entity) && Object.hasOwn(ENTITY[entity].fields, field) ? ENTITY[entity].fields[field] : undefined);

/** 다른 칸 · 다른 사람과 맞아야 하는 것. row = 고친 뒤의 원본 한 줄, rows = 고친 뒤의 모두 */
export function pairRule(entity, row, rows) {
  if (entity !== 'member') return row?.portrait && ART.exec(row.portrait)?.[1] !== row.id ? [{ fields: ['portrait'], text: '다른 인물의 초상화예요.' }] : [];
  const out = [], both = (row.likes ?? []).filter((x) => (row.dislikes ?? []).includes(x)), twin = row.birthday && rows.find((r) => r.id !== row.id && r.birthday === row.birthday);
  if (both.length) out.push({ fields: ['likes', 'dislikes'], text: `좋아함과 싫어함에 같은 말이 있어요: ${both.join(', ')}` });
  if (twin) out.push({ fields: ['birthday'], text: `${twin.id}와 생일이 같아요. 생일은 한 사람씩 달라야 해요.` }); // 같은 날 생일 사건은 한 사람만 열린다
  const other = row.name && rows.find((r) => r.id !== row.id && r.name === row.name); if (other) out.push({ fields: ['name'], text: `${other.id}와 이름이 같아요.` });
  return out;
}
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cast = (c) => `${c.work}(${c.weight}, ${c.time})`;
/** 화면과 알림에 적는 값 */
export const show = (v) => (v === null ? '없음' : v === true ? '예' : v === false ? '아니요' : Array.isArray(v) && !v.length ? '미정' : Array.isArray(v) && v[0].work ? v.map(cast).join(' · ') : v?.id ? `${v.id} ${v.name}` : v === undefined ? '칸 없음' : Array.isArray(v) ? v.map((x) => LANGUAGES[x] ?? x).join(' · ') : typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${SEEDS_OF[k] ?? k} ${x}`).join(' · ') : String(v));
