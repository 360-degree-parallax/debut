// 시험과 테스트 플레이가 같이 쓰는 저장: 첫 주 월요일, 데뷔한 뒤.
import { act, enterMain, F, newStoryGame, R } from '../game';
import { ensureActivity } from '../core/activity';
import { ensureFeed } from '../core/feed';
import { beginWeek08 } from '../core/first-week08';
import { ensureHand } from '../core/hand';
import type { GameState } from '../core/model';
import { draft } from '../core/studio';
import { beginTutorialB } from '../core/tutorial-b';

/** 프롤로그를 마치고 회사 문 앞에 선 새 판 */
export function arrived(seed = 12345): GameState {
  const s = newStoryGame(seed);
  act.tut.nameManager(s, '한결'); act.tut.gender(s, 'm'); act.tut.choose(s, 'd1.pro-b', 'nerve'); act.tut.finishPrologue(s);
  beginTutorialB(s, F);
  return s;
}
/** 네 사람을 만난 새 판. 팀 이름은 아직 없다 */
export function met(seed = 12345): GameState {
  const s = arrived(seed);
  act.t4.next(s);
  for (const id of ['d1.door', 'd1.call', 'd1.call-b', 'd1.meet']) act.tut.done(s, id);
  return s;
}
/** 첫날 소개를 마치고 월요일 편성 앞에 선 새 판 */
export function monday(seed = 12345): GameState {
  const s = met(seed);
  act.t4.nameGroup(s, '여름');
  act.tut.done(s, 'd1.name'); act.tut.done(s, 'd1.named');
  return enterMain(s);
}
/** 데뷔 뒤 첫 팀 네 명, DAY 225(32주차 월요일) 아침 */
export function debuted(seed = 12345): GameState {
  const s = newStoryGame(seed);
  act.tut.gender(s, 'f'); act.tut.choose(s, 'd1.pro-b', 'nerve'); act.tut.finishPrologue(s);
  beginWeek08(s, F);
  act.t4.next(s); act.tut.nameManager(s, '한결'); act.t4.done(s, false); act.t4.nameGroup(s, '온새미');
  act.tut.done(s, 'd1.named'); act.tut.choose(s, 'd1.greet', 'B'); act.t4.done(s, false);
  s.company.debutDay = 15; s.day = 224; s.minute = R.dayStartMinute; s.phase = 'morning'; s.firstWeek08!.free = true;
  s.company.balance = 30_000_000;
  ensureHand(s, R); ensureFeed(s, R); ensureActivity(s, R);
  s.studio = draft(s, R);
  return s;
}
