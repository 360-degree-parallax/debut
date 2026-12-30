import { workFee } from './six-stories';
import { queueFandom, publishFandom } from './project-fandom';
import rules from '../../config/rules.json';
import copy from '../../data/project-release.json';
import { ensureActivity, fansOf } from './activity';
import { RULES } from './config';
import { feedProject } from './feed';
import { newsLine } from './life';
import { clamp, type GameState } from './model';

const market = rules.notebook.personalSettlement.value.casting;
const release = market.release;
type Job = keyof typeof copy;

// 현장에서 판정한 성과를 고정한다. 공개일까지 바뀐 능력치로 재판정하지 않는다.
export function queueRelease(s: GameState, job: string, member: string, score: number) {
  if (!Object.hasOwn(copy, job)) return;
  const tier = score >= market.performanceAt ? 'hit' : score >= release.solidAt ? 'solid' : 'quiet';
  const due = s.day + release.delay[job as Job];
  s.processed.push(`personal:release:${due}:${job}:${member}:${tier}`);
}

export function publishDue(s: GameState) {
  publishFandom(s);
  const prefix = 'personal:release:' + s.day + ':';
  for (const key of s.processed.filter(k => k.startsWith(prefix))) {
    const [job, member, tier] = key.slice(prefix.length).split(':') as [Job, string, 'quiet'|'solid'|'hit'];
    const m = s.members.find(row => row.id === member);
    const done = 'published:' + key;
    if (!m || s.processed.includes(done)) continue;
    s.processed.push(done);
    workFee(s,RULES,key,job,member);
    const { gain, likes } = release[tier];
    const a = ensureActivity(s, RULES);
    const total = () => { if (!a) return 0; const f = fansOf(a, s, RULES); return f.core + f.light; };
    const before = total();
    if (a) {
      const weight = market.publicWeight[job];
      a.pub[member] = clamp((a.pub[member] ?? 0) + gain * weight);
      a.core[member] = clamp((a.core[member] ?? 0) + gain * (1 - weight));
    }
    // DEC-220 공개된 날 화면: 보이는 팬 수의 실제 차이만 남김(인지 · 코어 값은 숨김)
    s.processed.push(`releaseShow:${total() - before}:${key}`);
    if (tier === 'hit' && a) queueFandom(s, job, member);
    const row = copy[job][tier];
    const fill = (t: string) => t.replaceAll('{이름}', () => m.name);
    newsLine(s, key, fill(row.news));
    feedProject(s, RULES, job, member, { author: row.author, text: fill(row.text),
      lines: row.lines.map(fill), buzz: fill(row.buzz) }, tier === 'hit' ? '응원' : tier === 'solid' ? '분석' : '정보', likes);
  }
}
