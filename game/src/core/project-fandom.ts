import rules from '../../config/rules.json';
import copy from '../../data/project-fandom.json';
import { RULES } from './config';
import { applyEvent } from './events';
import { feedProject } from './feed';
import { clamp, type GameState } from './model';

const config = rules.notebook.personalSettlement.value.casting.release.fandom;
type Job = keyof typeof copy;
type Route = keyof typeof copy[Job];

// 공개된 개인 활동만 비교한다. 사이에 다른 멤버의 공개작이 있으면 연속 기록이 끊긴다.
export function queueFandom(s: GameState, job: Job, member: string) {
  const a = s.activity;
  if (!a || s.members.length < 2) return;
  const reach = (id: string) => ((a.pub[id] ?? 0) + (a.core[id] ?? 0)) / 2;
  const others = s.members.filter(m => m.id !== member).map(m => reach(m.id));
  const leads = reach(member) - Math.max(...others) >= config.lead;
  const last = s.processed.filter(k => k.startsWith('published:personal:release:') &&
    Number(k.split(':')[3]) < s.day).at(-1)?.split(':');
  const repeated = last && last[5] === member && s.day - Number(last[3]) <= config.recentDays;
  const route: Route = !leads ? 'team' : repeated ? 'split' : 'solo';
  s.processed.push(`personal:fandom:${s.day + config.delay}:${job}:${member}:${route}`);
}

export function publishFandom(s: GameState) {
  const prefix = 'personal:fandom:' + s.day + ':';
  for (const key of s.processed.filter(k => k.startsWith(prefix))) {
    const [job, member, route] = key.slice(prefix.length).split(':') as [Job, string, Route];
    const m = s.members.find(row => row.id === member);
    if (!m || !s.activity) continue;
    const effect = config[route];
    const row = copy[job][route];
    const fill = (line: string) => line.replaceAll('{이름}', () => m.name);
    const result = applyEvent(s, {
      id: 'published:' + key, day: s.day, minute: s.minute, kind: 'personal_fandom',
      deltas: (['popularity','fandom','opinion'] as const).filter(k => effect[k] !== 0)
        .map(k => ({ kind: 'group', key: k, by: effect[k] })),
      contacts: [], memories: [], log: fill(row.buzz),
    }, RULES);
    if (!result.applied) continue;
    if (effect.core) s.activity.core[member] = clamp((s.activity.core[member] ?? 0) + effect.core);
    const author = { team: 'fan_all', solo: 'fan_light', split: 'fan_critic' }[route];
    feedProject(s, RULES, 'fandom_' + job, member, {
      author, text: fill(row.text), lines: row.lines.map(fill), buzz: fill(row.buzz),
    }, route === 'split' ? '비판' : route === 'team' ? '응원' : '정보', effect.likes);
  }
}
