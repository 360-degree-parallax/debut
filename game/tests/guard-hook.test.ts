import { describe, expect, it } from 'vitest';
// @ts-ignore 시험에서만 쓰는 훅 스크립트
import { check } from '../tools/hooks/guard.mjs';
const bash = (command: string) => check('Bash', { command });
const edit = (file_path: string, new_string = '', old_string = '') => check('Edit', { file_path, new_string, old_string });
describe('작업 전 막기', () => {
  it('main 강제 push와 play 커밋만 막고 보통 push는 지나감', () => {
    expect(bash('git push --force origin main')).toBeTruthy();
    expect(bash('git push origin +HEAD:main')).toBeTruthy();
    expect(bash('git add play/index.html')).toBeTruthy();
    expect(bash('git push -q origin HEAD:main')).toBeNull();
    expect(bash('git push --force-with-lease origin claude/some-branch')).toBeNull();
    expect(bash('git add game/src/ui/play-screen.ts')).toBeNull();
  });
  it('만들어진 파일 · 새 세로 CSS · 키 값을 막음', () => {
    expect(edit('/x/debut/04-scenario/event-map.json')).toBeTruthy();
    expect(edit('/x/debut/game/src/ui/a.css', '@media (orientation:portrait) {}')).toBeTruthy();
    expect(edit('/x/debut/game/src/ui/a.css', '@media (orientation:portrait) {a{}}', '@media (orientation:portrait) {}')).toBeNull();
    expect(edit('/x/debut/game/src/ui/a.css', '@media (orientation:landscape) {}')).toBeNull();
    expect(edit('/x/debut/a.md', 'sk-ant-' + 'a'.repeat(24))).toBeTruthy();
  });
});
