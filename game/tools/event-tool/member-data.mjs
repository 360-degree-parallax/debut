// 멤버 화면의 고정 설정. 게임 자료(roster-profile · member-art)는 그대로, 바이블에만 있는 것은 정해진 제목의 표에서 읽는다.
// 여기서 값을 적어 두지 않는다. 못 찾으면 problems에 어느 값인지 남고 build --check가 실패한다. notes는 알림(실패 아님).
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { data, GAME, read } from './load.mjs';
import { IDS, NAME } from './names.mjs';

const CH = '00-bible/02-character.md', VO = '00-bible/06-voices.md', PF = 'data/roster-profile.json';
export const clean = (s) => s.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
/** 제목 아래, 같거나 높은 다음 제목까지 */
export function section(src, head) {
  const lines = src.split(/\r?\n/), at = lines.findIndex((l) => l === head || l.startsWith(head + ' '));
  if (at < 0) throw new Error(`제목 「${head}」이 없음`);
  const level = head.indexOf(' '), end = lines.findIndex((l, i) => i > at && /^#+ /.test(l) && l.indexOf(' ') <= level);
  return lines.slice(at, end < 0 ? undefined : end).join('\n');
}
/** 머리 칸 이름이 모두 있는 첫 표 → [{ 머리: 값 }] */
export function table(text, ...heads) {
  const blocks = [[]];
  for (const l of text.split('\n')) if (l.startsWith('|')) blocks.at(-1).push(l.slice(1, -1).split('|').map(clean)); else if (blocks.at(-1).length) blocks.push([]);
  const t = blocks.find((b) => b.length > 2 && heads.every((h) => b[0].includes(h)));
  if (!t) throw new Error(`「${heads.join(' · ')}」 표가 없음`);
  return t.slice(2).map((r) => Object.fromEntries(t[0].map((h, i) => [h, r[i]])));
}
const need = (v) => { if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) throw new Error('칸이 비었거나 줄이 없음'); return v; };
/** 작가에게 하는 말(「…를 구분한다」)은 인물 사실이 아니라 뺀다. 남는 문장은 원문 그대로 */
const AUTHOR = /(유지|구분|검수|확인)(한다|해야 한다)\.$|(쓰지|만들지) 않는다\.$/;
const facts = (p) => p.split(/(?<=[.?!]) /).filter((s) => !AUTHOR.test(s)).join(' ');

export function memberSettings(sources = {}) {
  const src = (f) => sources[f] ?? read('../' + f), json = (name) => sources[`data/${name}.json`] ?? data(name);
  const problems = [], notes = [], members = {};
  for (const id of IDS) {
    const name = NAME[id], short = name.slice(1), m = (members[id] = {});
    const get = (key, label, file, fn) => { try { m[key] = need(fn()); } catch (e) { problems.push(`${file}　${name} ${label}: ${e.message}`); } };
    const profile = () => need(json('roster-profile').members.find((x) => x.id === id));
    const mine = (rows, col) => need(rows.find((r) => r[col]?.startsWith(name)));
    for (const [key, label] of [['birthday', '생일'], ['hometown', '고향'], ['likes', '좋아함'], ['dislikes', '싫어함'], ['hobbies', '취미'], ['specialty', '특기'], ['concept', '짧은 표시']]) get(key, label, PF, () => profile()[key]);
    get('height', '키', CH, () => +need(/(\d+)cm/.exec(table(section(src(CH), '## 키와 체형'), `${name} · ${id}`)[0][`${name} · ${id}`])?.[1]));
    if (m.height && m.height !== profile().height) notes.push(`${PF}　${name} 키가 ${profile().height}cm인데 바이블 「키와 체형」은 ${m.height}cm. 툴은 바이블 값을 보여 줌`);
    const past = () => mine(table(section(src(CH), '## 가족, 학창 시절과 데뷔 전 이력'), '인물', '가족', '누적 연습 기간'), '인물');
    get('family', '가족', CH, () => past().가족);
    get('training', '연습 기간', CH, () => past()['누적 연습 기간']);
    get('path', '합류', CH, () => past()['현 소속사에 오기까지']);
    get('survival', '경연', CH, () => past()['아이돌 서바이벌']);
    get('dream', '첫 꿈과 지금', CH, () => facts(clean(need(/\*\*첫 꿈과 지금\*\*(.+)/.exec(section(section(src(CH), '## 가족, 학창 시절과 데뷔 전 이력'), `### ${name}`))?.[1]))));
    const card = () => section(src(CH), `### ${name} · 검수 카드`);
    get('one', '한 줄 소개', CH, () => clean(need(/^\*\*(.+)\*\*$/m.exec(card())?.[1])));
    get('traits', '성격', CH, () => { const t = table(card(), '구분', '설정과 확인할 행동'); return ['표면적 매력', '반전 매력', '핵심 욕망', '두려움', '결점'].map((k) => [k, need(t.find((r) => r.구분 === k)?.['설정과 확인할 행동'])]); });
    get('habit', '말투 버릇', VO, () => clean(need(/^- (.+)$/m.exec(section(src(VO), `### ${name}`))?.[1])));
    const link = () => mine(table(section(src(VO), '## LINK 네 사람'), '발신자', '사적인 문자', '칭찬을 받으면'), '발신자');
    get('link', 'LINK 말투', VO, () => link()['사적인 문자']);
    get('praise', '칭찬받을 때', VO, () => link()['칭찬을 받으면']);
    get('manager', '매니저 호칭', CH, () => { const r = mine(table(section(src(CH), '### 매니저를 부르는 네 사람'), '멤버', '익숙해지면'), '멤버'); return { first: need(r.익숙해지면), close: need(r['사적으로 가까워지면']), others: need(r['다른 사람에게 말할 때']) }; });
    get('calls', '멤버 호칭', CH, () => {
      const l = table(section(src(CH), '### 여섯 조합의 양방향 호칭'), '조합').filter((r) => r.조합.includes(short)).map((r) => {
        const [elder, younger] = r.조합.split(' ↔ '), up = elder === short, v = Object.values(r);
        return [up ? younger : elder, up ? v[1] : v[2]];
      });
      return l.length === IDS.length - 1 ? l : null;
    });
    get('pairs', '관계', CH, () => { const l = table(section(src(CH), '### 여섯 조합에 적용할 때'), '조합', '사소한 일상에서 보이는 관계').filter((r) => r.조합.includes(short)).map((r) => [need(r.조합.split(' · ').find((x) => x !== short)), r['사소한 일상에서 보이는 관계']]); return l.length === IDS.length - 1 ? l : null; });
  }
  // 그림: 처음 옷은 늘, 집 옷 · 첫 원화는 파일이 있는 것만. 표정 이름은 member-art.json
  const art = json('member-art'), has = (f) => existsSync(join(GAME, 'public', f));
  for (const id of IDS) {
    const m = members[id], file = (f) => (has(f) ? f : null);
    m.art = {
      base: file(`roster/pixel/member/${id}-base-A0.webp`), face: file(`roster/pixel/member/${id}-base-A0.face.webp`), first: file(`roster/pixel/vn-1221/${id}.png`),
      home: Object.entries(art.slots).map(([k, v]) => [v.per?.[id] ?? v.name, file(`roster/pixel/vn-wear/${id}-home-${k}.webp`)]).filter(([, f]) => f),
    };
    if (!m.art.base) problems.push(`public　${NAME[id]} 처음 옷 그림: roster/pixel/member/${id}-base-A0.webp가 없음`);
  }
  return { members, outfits: art.outfits, problems, notes };
}
