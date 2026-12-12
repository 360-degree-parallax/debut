// 멤버 프로필 사실 값(DEC-092). 손으로 넣는 값은 여기와 roster-seeds.json(이름 · 나이 · 포지션)뿐.
// 숨김 값(기질 · 화법 · 포텐 숫자 · 관계 숫자)은 여기 두지 않는다. 이 파일 값은 화면에 보여도 된다.
import profileJson from '../../data/roster-profile.json';

/** 등장 경로 — 처음 만난 길. 셀렉 면접 · 첫 대화 재료(con-05-character-schema §2-6). */
export const ORIGINS = ['오디션', '길거리', 'SNS', '추천', '이적', '재도전'] as const;
export type Origin = (typeof ORIGINS)[number];

/** 수첩 카드 한 줄 「출신 · 특기」용 사람이 읽는 말. */
export const ORIGIN_LINE: Record<Origin, string> = {
  오디션: '오디션 출신', 길거리: '길거리 캐스팅', SNS: 'SNS 발굴', 추천: '추천 입소', 이적: '이적생', 재도전: '재도전 출신',
};
export const CONCEPT_MAX = 10;

/** 데뷔 뒤 정하는 팀 안 역할(포지션 세분). 데뷔 전엔 비어 있음. */
export type PartRank = '메인' | '리드' | '서브';
export interface TeamRole {
  leader: boolean;
  center: boolean;
  parts: Partial<Record<'vocal' | 'dance' | 'rap', PartRank>>;
  visual: boolean;
}

export interface MemberProfile {
  id: string;
  stageName: string | null; // 활동명. null = 본명으로 활동
  birthday: string | null; // 'MM-DD'. 생일 사건 · 팬 생카 재료
  hometown: string | null; // 고향(시 · 도). 명절 · 귀성 · 사투리 재료
  nationality: string; // ISO 2글자. 기본 'KR'
  languages: string[] | null; // 할 줄 아는 말. 외국인 멤버 · 해외 활동 재료
  height: number | null; // cm. 무대 동선 · 의상 재료(판정에 안 씀)
  hobbies: string[]; // 취미. 단톡 잡담 · 사진 조각 · 휴일 카드 재료
  concept: [string, string]; // 컨셉 칩 2개: [방송 이미지, 회사 포지션]. 짧은 낱말(8자 안팎), 화면에 그대로 보임
  specialty: string | null; // 특기(무대 실력 말고). 예능 카드 · 개인기 재료
  origin: Origin | null; // 등장 경로
  likes: string[]; // 좋아하는 것. 선물 · 위로 카드가 맞으면 효과 ↑(가안)
  dislikes: string[]; // 싫어하는 것. 잘못 고르면 효과 ↓(가안)
  portrait: string | null; // 도트 그림 키. 그림이 없으면 이름 첫 글자
}

const DATA = profileJson as unknown as { members: MemberProfile[]; giftTags: string[] };
const RAW = DATA.members;
/** 선물 · 좋아함 · 싫어함이 쓰는 낱말 목록. 선물 카드가 같은 낱말을 씀. */
export const GIFT_TAGS: readonly string[] = DATA.giftTags;
const BY_ID = new Map(RAW.map((p) => [p.id, p]));
export const PROFILES: readonly MemberProfile[] = RAW;

export function profileOf(id: string): MemberProfile | undefined {
  return BY_ID.get(id);
}

/** 오늘(월 · 일)이 생일인 멤버 id. 달력 엔진이 생일 사건을 띄울 때 씀. */
export function birthdaysOn(month: number, day: number, ids: readonly string[]): string[] {
  const key = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return ids.filter((id) => BY_ID.get(id)?.birthday === key);
}

/** 개인 SNS 핸들(데뷔 뒤 PULSE 계정). 활동명이 있으면 활동명, 없으면 id. */
export function snsHandle(p: MemberProfile, group: string): string {
  const base = (p.stageName ?? p.id).toLowerCase().replace(/\s+/g, '');
  return `@${group.toLowerCase().replace(/\s+/g, '')}_${base}`;
}

/** 형식 검사: 빈 값은 통과, 넣은 값만 형식을 본다. 오류 문장 목록을 돌려준다. */
export function checkProfile(p: MemberProfile): string[] {
  const err: string[] = [];
  if (p.birthday !== null) {
    const m = /^(\d{2})-(\d{2})$/.exec(p.birthday);
    const mo = Number(m?.[1] ?? 0), d = Number(m?.[2] ?? 0);
    if (!m || mo < 1 || mo > 12 || d < 1 || d > 31) err.push(`${p.id} 생일 형식 MM-DD`);
  }
  if (!/^[A-Z]{2}$/.test(p.nationality)) err.push(`${p.id} 국적은 대문자 2글자`);
  if (p.height !== null && (p.height < 150 || p.height > 200)) err.push(`${p.id} 키 150~200`);
  if (p.origin !== null && !ORIGINS.includes(p.origin)) err.push(`${p.id} 등장 경로 값`);
  if (!Array.isArray(p.concept) || p.concept.length !== 2) err.push(`${p.id} 컨셉 낱말은 2개`);
  else for (const w of p.concept) {
    if (!w || !w.trim()) err.push(`${p.id} 컨셉 낱말이 빔`);
    else if ([...w].length > CONCEPT_MAX) err.push(`${p.id} 컨셉 낱말 ${CONCEPT_MAX}자 이내: ${w}`);
  }
  for (const t of [...p.likes, ...p.dislikes]) if (!GIFT_TAGS.includes(t)) err.push(`${p.id} 선물 낱말 밖: ${t}`);
  const overlap = p.likes.filter((x) => p.dislikes.includes(x));
  if (overlap.length) err.push(`${p.id} 좋아함 · 싫어함 겹침`);
  return err;
}

/** 선물 반응(가안): 좋아함 +1 · 싫어함 -1 · 나머지 0. 숫자 효과는 rules에서 곱한다. */
export function giftReaction(p: MemberProfile, tag: string): -1 | 0 | 1 {
  if (p.likes.includes(tag)) return 1;
  if (p.dislikes.includes(tag)) return -1;
  return 0;
}
