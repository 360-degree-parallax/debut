// 꼬리표를 켠 채 이벤트를 한 번 더 뽑아 { 이벤트 id: [[글, 거쳐 온 자리들], …] }를 적는다. seat-lines.mjs가 따로 띄운다
import { writeFileSync } from 'node:fs';
import { peelTrace, seats } from './trace.mjs';
import { linesOf } from './lines-of.mjs';
const all = (await Promise.all(['main', 'talk', 'after', 'post'].map((f) => import(`./${f}.mjs`)))).flatMap((m) => m.default);
const events = Object.fromEntries(all.map((e) => [e.id, linesOf(e).map((t) => { const { text, at } = peelTrace(String(t)); return [text, at]; })]));
writeFileSync(process.argv[2], JSON.stringify({ events, seats }));
