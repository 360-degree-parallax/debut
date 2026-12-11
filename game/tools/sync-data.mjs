// 글 데이터 원본(07-ideation/data)을 game/data로 복사한다. --check면 다르면 1로 끝남.
import { readFileSync, writeFileSync } from 'node:fs';
const pairs = [['../07-ideation/data/con05-oneliners.json', 'data/oneliners.json']];
const check = process.argv.includes('--check');
let bad = 0;
for (const [src, dst] of pairs) {
  const a = readFileSync(new URL('../' + src, import.meta.url), 'utf8');
  let b = '';
  try { b = readFileSync(new URL('../' + dst, import.meta.url), 'utf8'); } catch {}
  if (a === b) continue;
  if (check) { console.error(`다름: ${dst} ← ${src} (npm run sync-data)`); bad++; }
  else { writeFileSync(new URL('../' + dst, import.meta.url), a); console.log(`복사: ${src} → ${dst}`); }
}
process.exit(bad ? 1 : 0);
