// 화면 이름표(제목 · 알림 · 값 이름)에 쓰는 짧은 이름. 세 글자 이름은 성을 뺌(월말 평가 화면과 같은 규칙). 원고 글은 바꾸지 않음.
export const shortName = (full: string) => full.length === 3 ? full.slice(1) : full;
/** 값 · 트렌드 이름 속의 멤버 이름만 짧게. */
export const shortIn = (text: string, members: { name: string }[]) => members.reduce((t, m) => t.split(m.name).join(shortName(m.name)), text);
