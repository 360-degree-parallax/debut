// 대사 줄의 표정(mood) 검사: data/*.json 안에서 who · text가 있는 줄에 mood가 있으면 허용 목록 안인지 본다. 시험(tests/line-mood.test.ts)도 같이 씀.
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../data/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));

/** 허용 표정 이름: 공통 이름표(people의 키) · moodMap 키(얼굴 기분 · 도트 표정 이름) · vn-art 별칭 키 · dialogue-art 표정 이름 */
export function allowedMoods() {
  const alias = read('expression-alias.json');
  const set = new Set(['neutral']);
  for (const p of Object.values(alias.people)) for (const k of Object.keys(p)) set.add(k);
  for (const k of Object.keys(alias.moodMap)) set.add(k);
  for (const k of Object.keys(read('vn-art.json').moodAlias ?? {})) set.add(k);
  for (const s of Object.values(read('dialogue-art.json').standing)) for (const k of Object.keys(s.expressions)) set.add(k);
  return set;
}

/** 값 하나(JSON) 안의 줄(who · text가 글인 객체)마다 mood 검사. 줄 객체가 아닌 곳의 mood(컨셉 분위기 등)는 보지 않음. */
export function moodErrors(root, file, allowed = allowedMoods()) {
  const errs = [];
  const walk = (o, path) => {
    if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${path}[${i}]`)); return; }
    if (!o || typeof o !== 'object') return;
    if (typeof o.who === 'string' && typeof o.text === 'string' && 'mood' in o) {
      if (typeof o.mood !== 'string' || !allowed.has(o.mood)) errs.push(`${file} ${path}.mood: 알 수 없는 표정 「${o.mood}」`);
    }
    for (const [k, v] of Object.entries(o)) walk(v, path ? `${path}.${k}` : k);
  };
  walk(root, '');
  return errs;
}
/** data/*.json 전부. 틀린 곳 목록. */
export function badMoods(allowed = allowedMoods()) {
  return readdirSync(dir).filter((n) => n.endsWith('.json')).flatMap((f) => moodErrors(read(f), f, allowed));
}
