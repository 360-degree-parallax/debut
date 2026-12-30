import { expect, test } from 'vitest';
import db from '../data/backgrounds.json';
import { activityBg, light, locationArt, routed, storyBackground } from '../src/ui/backgrounds';

test('every route and variant resolves to a shipped background', () => {
  const files = Object.keys(import.meta.glob('../public/backgrounds/*.webp')).map(path=>path.split('/').pop()!).sort();
  expect(files).toEqual(Object.keys(db.cuts).map(k=>k+'.webp').sort());
  for (const key of Object.keys(db.routes)) for (const m of [0,480,720,1020,1080,1200])
    expect(files).toContain(routed(key,m)?.split('/')[1]);
});
test('slot, clock, dorm and fixed art', () => {
  expect([359,360,719,720,1019,1020].map(m=>light('BG07',m))).toEqual(
    [3,1,1,2,2,3].map(n=>'backgrounds/BG07-0'+n+'.webp'));
  expect(light('BG03',960,'eve')).toContain('BG03-03');
  expect(activityBg('sched_rest', null, 1199)).toContain('BG10-02');
  expect(activityBg('sched_rest', null, 1200)).toContain('BG10-03');
  expect(locationArt('scene/portrait/practice-room.webp',480)).toContain('BG07-01');
  for (const [name,code] of [['ilshin-stairs','BG02'],['practice-small','BG08'],['dorm-rooftop','BG11']] as const) {
    expect(locationArt('scene/portrait/'+name+'.webp',480)).toContain(code+'-01');
    expect(locationArt('scene/portrait/'+name+'.webp',1140)).toContain(code+'-02');
  }
  expect(locationArt('art/other.webp')).toBe('art/other.webp');
});
test('day one inserts end at their scene boundaries', () => {
  expect(storyBackground('d1.pro-a',undefined,480,16)).toContain('BG02A');
  expect(storyBackground('d1.pro-b',undefined,480,7)).toContain('BG03A');
  expect(storyBackground('d1.pro-b',undefined,480,11)).toContain('BG03-01');
});
