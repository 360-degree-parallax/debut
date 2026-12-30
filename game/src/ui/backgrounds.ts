import registry from '../../data/backgrounds.json';

type Cut = keyof typeof registry.cuts;
type Period = 'am' | 'pm' | 'eve';
const routes: Readonly<Record<string,string>> = registry.routes;
export const background = (id: Cut) => 'backgrounds/' + id + '.webp';

// A scheduled evening begins in the eve slot even if the default clock still says 16:00.
export function light(id: string, minute: number, slot?: Period): string {
  const m = ((minute % 1440) + 1440) % 1440;
  const period = slot ?? (m < 360 || m >= 1020 ? 'eve' : m < 720 ? 'am' : 'pm');
  const dark = slot ? slot === 'eve' : m < 360 || m >= 1080;
  let cut = id;
  switch (id) {
    case 'BG03': case 'BG07': cut += period === 'am' ? '-01' : period === 'pm' ? '-02' : '-03'; break;
    case 'BG10': cut += m < 360 || m >= 1200 ? '-03' : m >= 1020 || slot === 'eve' ? '-02' : '-01'; break;
    case 'BG02': cut += period === 'eve' ? '-02' : '-01'; break;
    case 'BG08': case 'BG11': case 'BG20': case 'BG22': case 'BG23': cut += dark ? '-02' : '-01'; break;
  }
  if (!Object.hasOwn(registry.cuts, cut)) throw new Error('Unknown background ' + cut);
  return background(cut as Cut);
}

export function routed(key: string, minute: number, slot?: Period) {
  const id = routes[key];
  return id ? light(id, minute, slot) : undefined;
}

export function activityBg(task: string, approach: string | null | undefined, minute: number, slot?: Period) {
  return routed('TASK/' + task + ':' + approach, minute, slot) ?? routed('TASK/' + task, minute, slot);
}

const old: Record<string,string> = {
  'practice-room':'BG07', 'ilshin-office':'BG03', 'ilshin-office-night':'BG03-03',
  'ceo-office':'BG05-01', 'ilshin-stairs':'BG02-01', 'ilshin-stairs-dusk':'BG02-02',
  'practice-small':'BG08-01', 'practice-small-night':'BG08-02', 'recording-booth':'BG09-01',
  'dorm-rooftop':'BG11-01', backstage:'BG37-01','monthly-stage':'BG12-02',
  'dorm-am':'BG10-01','dorm-pm':'BG10-02','dorm-night':'BG10-03','dorm-lounge':'BG10',
};
export function locationArt(path: string, minute = 840) {
  const match = /^(?:scene\/portrait|art\/story|scene)\/([\w-]+)\.webp$/.exec(path);
  const id = match && old[match[1]!];
  return id ? light(id, minute) : path;
}

export function storyBackground(scene: string | undefined, art: string | undefined, minute: number, line?: number) {
  if (line !== undefined) {
    if (scene === 'd1.pro-a' && line >= 13) return background('BG02A');
    if (scene === 'd1.pro-b' && line >= 7 && line <= 10) return background('BG03A');
    if (scene === 'd1.door' && line > 0) return background('BG06A');
  }
  if (scene) return routed('TUT/' + scene, minute);
  if (art?.startsWith('exit/')) return background(art.endsWith('-night') ? 'BG11-02' : 'BG08-01');
  if (art?.startsWith('bond/')) return routed('BOND/' + art.slice(5), minute);
  if (art?.startsWith('prologue/')) return background('BG03-01');
  return art ? routed(art, minute) : undefined;
}
