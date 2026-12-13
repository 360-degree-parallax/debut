// playtime-measure.mjs 결과(json)를 분으로 바꿈. 가정은 아래 상수(추정): 읽는 속도 · 누르는 시간 · 읽는 비율.
// 쓰는 법: MS_PER_HOUR=3000|60000 node tools/playtime-estimate.mjs 최소플레이.json [LINK읽는플레이.json]
import { readFileSync } from 'node:fs';
const A = JSON.parse(readFileSync(process.argv[2], 'utf8')).days;
const B = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')).days : null;
// 게임 1시간이 실제 몇 ms인가. 지금 빌드(src/game.ts → fixtures/test-start.json prototype) = 3000, 제품 기준(config/rules.json time.realMsPerGameHour) = 60000. 환경변수 MS_PER_HOUR로 바꿈.
const REAL_MS_PER_GAME_HOUR = Number(process.env.MS_PER_HOUR ?? 3000);
const S = { // low = 빠른 사람 · mid · high = 느린 사람
  low: { cpm: 500, frac: 0.6, dec: 2, next: 0.3, screen: 1 },
  mid: { cpm: 400, frac: 0.85, dec: 3, next: 0.5, screen: 2 },
  high: { cpm: 300, frac: 1.0, dec: 4, next: 0.8, screen: 3 },
};
const sec = (d, p) => (d.chars - (d.chatChars ?? 0)) * p.frac / p.cpm * 60 + (d.taps - d.nextTaps) * p.dec + d.nextTaps * p.next + d.screens * p.screen;
const waitSec = (d) => d.runMin * (REAL_MS_PER_GAME_HOUR / 60) / 1000;
const rows = [];
for (const a of A.filter((x) => x.day <= 14)) {
  const b = B?.find((x) => x.day === a.day);
  const r = { day: a.day, wait: +(waitSec(a) / 60).toFixed(1) };
  for (const k of Object.keys(S)) {
    const p = S[k];
    const act = sec(a, p);
    const link = b ? (b.chatChars ?? 0) * 1 / p.cpm * 60 + Math.max(0, b.taps - a.taps) * p.dec + b.linkRooms * 2 : 0; // LINK 읽기 + 방 여닫기 + 입력 중 기다림 약 2초
    r[k] = { active: +(act / 60).toFixed(1), link: +(link / 60).toFixed(1), seq: +((act + waitSec(a)) / 60).toFixed(1), overlap: +((act + Math.max(waitSec(a), link)) / 60).toFixed(1), noWait: +((act + link) / 60).toFixed(1) };
  }
  rows.push(r);
}
console.log(JSON.stringify(rows, null, 1));
const avg = (f, from, to) => { const xs = rows.filter((r) => r.day >= from && r.day <= to); return +(xs.reduce((s, r) => s + f(r), 0) / xs.length).toFixed(1); };
for (const k of Object.keys(S)) for (const key of ['active', 'link', 'seq', 'overlap', 'noWait'])
  console.log(k, key, 'D1-7 평균', avg((r) => r[k][key], 1, 7), '합', +rows.filter((r) => r.day <= 7).reduce((s, r) => s + r[k][key], 0).toFixed(1), '| D8-14 평균', avg((r) => r[k][key], 8, 14));
console.log('wait D1-7 평균', avg((r) => r.wait, 1, 7), 'D8-14 평균', avg((r) => r.wait, 8, 14));
