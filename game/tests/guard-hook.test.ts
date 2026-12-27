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
    expect(edit('/x/debut/play/events.html')).toBeTruthy();
    expect(edit('/x/debut/game/src/ui/a.css', '@media (orientation:portrait) {}')).toBeTruthy();
    expect(edit('/x/debut/game/src/ui/a.css', '@media (orientation:portrait) {a{}}', '@media (orientation:portrait) {}')).toBeNull();
    expect(edit('/x/debut/game/src/ui/a.css', '@media (orientation:landscape) {}')).toBeNull();
    expect(edit('/x/debut/a.md', 'sk-ant-' + 'a'.repeat(24))).toBeTruthy();
  });
  it('잠근 이벤트 파일은 Edit · Write로 못 고치고 툴 길을 알림', () => {
    for (const f of ['event-days', 'event-db', 'event-copy', 'tutorial-scenes']) expect(edit(`/x/debut/game/data/${f}.json`)).toMatch(/events\.html[\s\S]*event-inbox/);
    expect(check('Write', { file_path: '/x/wt/game/tools/../data/chat.json', content: '{}' })).toBeTruthy();
    expect(edit('/x/debut/game/data/sfx.json')).toBeNull();
    expect(edit('/x/debut/game/src/core/event-run.ts')).toBeNull();
    expect(edit('/x/debut/04-scenario/event-inbox/a.json', '{}')).toBeNull();
  });
  it('셸에서 잠근 파일에 쓰는 꼴을 막음', () => {
    for (const c of [
      'echo {} > game/data/event-db.json', 'cat a.json >> "game/data/chat.json"', 'jq . a | tee game/data/event-days.json',
      "sed -i 's/a;b/c/' game/data/tutorial-scenes.json", 'perl -pi -e s/a/b/ data/chat.json', 'cp /tmp/a.json game/data/event-copy.json',
      'mv game/data/chat.json /tmp/', 'cd game && rm -f data/event-db.json', 'cd game/data && rm chat.json', 'rm -rf game/data',
      'sed -i s/a/b/ game/data/*.json', 'git rm game/data/incidents.json', 'ls; truncate -s 0 game/data/duo.json',
      `node -e "require('fs').writeFileSync('game/data/chat.json','')"`, "python3 - <<'EOF'\nopen('game/data/chat.json','w').write('')\nEOF",
    ]) expect(bash(c), c).toBeTruthy();
  });
  it('읽기 · git add · 툴의 적용은 지나감', () => {
    for (const c of [
      'cat game/data/chat.json | head', 'grep -n x game/data/event-db.json > /tmp/out.txt', 'cp game/data/event-db.json /tmp/a.json',
      "sed -n '1,5p' game/data/chat.json", 'git add game/data/event-db.json 04-scenario/event-inbox', 'git diff game/data/chat.json 2>&1',
      'node game/tools/event-apply.mjs', 'node tools/event-apply.mjs --check', 'git commit -m "rm game/data/chat.json > 정리"',
      `python3 -c "import json;json.load(open('game/data/chat.json'))"`, "cat > /tmp/note.md <<'EOF'\nrm game/data/chat.json\nEOF", 'rm game/data/sfx.json',
    ]) expect(bash(c), c).toBeNull();
  });
});
