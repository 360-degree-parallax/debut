// 이 편집기만으로는 고치면 안 되는 칸. 다른 원본과 함께 바꿔야 하는 값이라, 화면은 까닭을 보여 주고 반영기는 막는다.
//  · 이름: 대사 · 코드 · 바이블에 글로 적혀 있으면 그쪽에 예전 이름이 남는다
//  · 첫 팀의 키 · 나이: 캐릭터 바이블에 확정된 값이 먼저다. 둘이 다르면 바이블 값으로 맞추는 것만 받는다
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BIBLE = '00-bible/02-character.md', PLACES = ['game/src', 'game/data', 'game/config', '00-bible'], TEXT = /\.(ts|tsx|json|md)$/;
const walk = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : TEXT.test(e.name) ? [join(dir, e.name)] : [])) : []);

/** 바이블이 정한 첫 팀의 키와 나이 { T01: { height, age } } */
export function settled(text) {
  const out = {}, lines = text.split('\n'), cells = (l) => l.split('|').slice(1, -1).map((c) => c.replaceAll('*', '').trim());
  const at = lines.findIndex((l) => /^\| \S+ · T\d\d \|/.test(l) && /cm/.test(lines[lines.indexOf(l) + 2] ?? ''));
  if (at < 0) return out;
  const cm = cells(lines[at + 2]);
  cells(lines[at]).forEach((c, i) => {
    const [name, id] = c.split(' · '), old = new RegExp(`^\\| ${name} · (\\d+)세 \\|`, 'm').exec(text);
    out[id] = { height: +/^\d+/.exec(cm[i])?.[0] || undefined, age: old ? +old[1] : undefined };
  });
  return out;
}
/** 글에 이 이름이 적혔는가. 성을 뺀 이름은 낱말로 쓰인 것만(「원석이」는 세고 「보석원석함」은 세지 않음) */
const named = (name) => new RegExp(`${name}|(?<![가-힣])${name.slice(1)}(?=[^가-힣]|[이가은는을를의와과도야아에]|$)`);

/** 저장소 → (id) => { 칸: { text, only? } }. only = 이 값으로 바꾸는 것만 받음 */
export function lockReader(root) {
  let texts, fixed, names;
  const load = () => {
    texts = PLACES.flatMap((p) => walk(join(root, p))).filter((f) => !f.endsWith('data/roster-seeds.json')).map((f) => readFileSync(f, 'utf8'));
    const bible = join(root, BIBLE), seeds = join(root, 'game/data/roster-seeds.json');
    fixed = existsSync(bible) ? settled(readFileSync(bible, 'utf8')) : {};
    names = new Map(existsSync(seeds) ? JSON.parse(readFileSync(seeds, 'utf8')).members.map((m) => [m.id, m.name]) : []);
  };
  return (id) => {
    if (!texts) load();
    const out = {}, name = names.get(id), re = name && named(name), n = re ? texts.filter((t) => re.test(t)).length : 0;
    if (n) out.name = { text: `게임 글과 코드, 바이블의 파일 ${n}개에 이 이름이 적혀 있어요. 함께 바꿔야 해서 여기서는 고칠 수 없어요.` };
    for (const [k, label, unit] of [['height', '키', 'cm'], ['age', '나이', '세']]) if (fixed[id]?.[k]) out[k] = { only: fixed[id][k], text: `캐릭터 바이블에 ${label} ${fixed[id][k]}${unit}로 확정돼 있어요. 바이블을 먼저 고쳐야 바꿀 수 있어요.` };
    return out;
  };
}
