// DEC-212: 내 이름 → 첫 인사 → 팀 이름 → 첫 연습 → 연습 영상 → 첫 일정, 문 앞 건너뛰기 선택지 없음.
import { expect, it } from 'vitest';
import { act, newStoryGame, F, R, enterMain } from '../src/game';
import { beginTutorialB } from '../src/core/tutorial-b';
import { fixedIntroView } from '../src/core/fixed4';
import { serialize, deserialize } from '../src/core/save';
import { resumePoint } from '../src/core/save-slots';
import { cleanName } from '../src/core/naming';
import { checkStartName } from '../src/ui/start-form';
import src from '../src/ui/Opening.tsx?raw';

const reload = (s: ReturnType<typeof newStoryGame>) => enterMain(deserialize(serialize(s)));
function start() {
  const s = newStoryGame(12345);
  act.tut.gender(s, 'f');
  act.tut.choose(s, 'd1.pro-b', 'nerve');
  act.tut.finishPrologue(s);
  beginTutorialB(s, F);
  return s;
}

const setFlagSeen = (s: ReturnType<typeof newStoryGame>, id: string) => { s.opening!.t4!.flags![`s:${id}`] = '1'; };
it('첫 만남 뒤 바로 첫 주 일정(DEC-393). 이름 화면에서 멈춘 옛 저장은 중간에 다시 열어도 그 자리에서 이어진다', () => {
  let s = start();
  expect(act.tut.nameManager(s, '한결')).toBeNull(); // 내 이름만 지은 상태
  s = reload(s);
  expect(s.manager.name).toBe('한결');
  expect(fixedIntroView(s)?.step).toBe('door');
  act.t4.next(s);
  s = reload(s);
  expect(fixedIntroView(s)?.step).toBe('greet');
  act.tut.done(s, 'd1.meet'); // 첫 인사까지 본 상태
  expect(fixedIntroView(reload(structuredClone(s)))).toBeNull();
  expect(reload(structuredClone(s)).firstWeek08?.free).toBe(true);
  // DEC-393 전에 이름 화면에서 멈춘 저장
  s.opening!.t4!.intro = 'name'; delete s.opening!.t4!.flags!['w1.day'];
  s = reload(s);
  expect(fixedIntroView(s)?.step).toBe('name');
  expect(s.firstWeek08?.free).toBeFalsy();
  expect(act.t4.nameGroup(s, '온새미')).toBeNull();
  s = reload(s);
  expect(fixedIntroView(s)?.step).toBe('named');
  // DEC-391: 이름을 지으면 바로 첫 주 일정. 첫 연습은 월요일 연습 앞뒤에 나온다
  const next = reload(s);
  act.tut.done(next, 'd1.named');
  expect(fixedIntroView(reload(next))).toBeNull();
  expect(reload(next).firstWeek08?.free).toBe(true);
  // 그 전에 이름을 짓고 첫 연습을 읽던 저장은 옛 순서 그대로
  setFlagSeen(s, 'd1.named');
  s.opening!.t4!.intro = 'greet';
  s = reload(s);
  expect(fixedIntroView(s)?.step).toBe('greet');
  act.tut.choose(s, 'd1.first-practice', 'yes');
  s.opening!.t4!.reading = { scene: 'd1.first-practice', page: 3, furthest: 3 };
  s = reload(s);
  expect(resumePoint(s)).toEqual({ kind: 'reading', scene: 'd1.first-practice', page: 3 });
  act.tut.done(s, 'd1.first-practice');
  act.tut.done(s, 'd1.night');
  expect(fixedIntroView(s)).toBeNull();
});

it('문 앞에 「안내 건너뛰기」 선택지 코드가 없다', () => {
  const script = src.slice(src.indexOf('function ScriptIntro('), src.indexOf('7일째 대표 첫 주 보고'));
  expect(script).not.toMatch(/v\.skip|skipName|k-back|t4\.done\(x,true\)/);
});

it('이름 규칙: 빈칸 · 12글자 한글 · 이모지 · 금지 기호', () => {
  expect(checkStartName('   ', R).name).toBe('');
  expect(checkStartName('가나다라마바사아자차카타', R).name).toHaveLength(12);
  expect(checkStartName('가나다라마바사아자차카타파', R).error).toBeTruthy();
  expect(checkStartName('😀'.repeat(7), R).error).toBeTruthy(); // 저장 길이 14
  expect(cleanName('😀'.repeat(12), R).ok).toBe(true); // 팀 이름은 글자 수
  expect(cleanName('😀'.repeat(13), R).ok).toBe(false);
  for (const bad of ['<b>', 'a|b', '{x}', 'www.a.b']) {
    expect(cleanName(bad, R).ok).toBe(false);
    expect(checkStartName(bad, R).name).toBe('');
  }
});
