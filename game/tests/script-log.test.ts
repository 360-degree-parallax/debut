// 이야기 화면 「대본 로그」(DEC-150): 줄 종류 · 이름 합치기 · 결과 줄(공개 값만) · 자동 기본 꺼짐 · 선택지까지 건너뛰기.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import { REL_LABEL } from '../src/core/labels';
import { parseRel } from '../src/core/tutscene';
import { RESULT_KEY, readResultLines, saveResultLines } from '../src/ui/result-pref';
import { EMOTES, autoDelay, buildRows, camZoom, emoteOf, groupSteps, lineKind, resultText, sceneMarker, skipTarget } from '../src/ui/script-log';
import vnSrc from '../src/ui/VnStage.tsx?raw';
import type { VnLine } from '../src/ui/vn-logic';

const O = { showResult: true, me: 'manager', meName: '나' };
const S = (who: string, text: string, name = who): VnLine => ({ who, name, text });
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };

describe('줄 종류', () => {
  it('kind 없으면 who 빈 글 = 지문 · 있으면 대사(옛 대본 그대로), kind가 있으면 그대로', () => {
    expect(lineKind({ who: '' })).toBe('note');
    expect(lineKind({ who: 'T02' })).toBe('say');
    expect(lineKind({ who: 'manager' })).toBe('say');
    expect(lineKind({ who: 'manager', kind: 'inner' })).toBe('inner');
    expect(lineKind({ who: 'T02', kind: 'note' })).toBe('note');
  });
  it('모양: 지문 · 서술 · 대사(이름 줄) · 장면 표지가 따로 나옴', () => {
    const steps = groupSteps([{ who: '', text: '서랍이 열려 있다.' }, { who: 'manager', text: '또 거짓말이다.', kind: 'inner' }, S('T02', '보셨어요?', '진태건'), S('manager', '응.', '나')]);
    const rows = buildRows(steps, 3, { ...O, marker: 'DAY 2 · 사무실' });
    expect(rows.map((r) => r.t)).toEqual(['marker', 'note', 'inner', 'say', 'say']);
    const say = rows[3]!;
    expect(say.t === 'say' && say.name).toBe('진태건');
    const me = rows[4]!;
    expect(me.t === 'say' && me.me && me.name).toBe('나'); // 매니저는 이름 「나」, 같은 왼쪽 줄
  });
  it('감정 아이콘은 8종만', () => {
    expect(EMOTES).toHaveLength(8);
    expect(emoteOf({ emote: 'sweat' })).toBe('sweat');
    expect(emoteOf({ emote: 'lightning' })).toBeNull();
    expect(emoteOf({})).toBeNull();
  });
});

describe('이름 줄 합치기', () => {
  it('같은 사람이 이어 말하면 이름 줄은 처음 한 번만', () => {
    const rows = buildRows(groupSteps([S('T02', 'a'), S('T02', 'b'), S('T01', 'c'), S('T02', 'd')]), 3, O);
    expect(rows.map((r) => (r.t === 'say' ? r.showName : null))).toEqual([true, false, true, true]);
  });
  it('지문이 끼면 같은 사람이라도 이름을 다시 씀', () => {
    const rows = buildRows(groupSteps([S('T02', 'a'), { who: '', text: '—' }, S('T02', 'b')]), 2, O);
    expect(rows.filter((r) => r.t === 'say').map((r) => (r.t === 'say' ? r.showName : null))).toEqual([true, true]);
  });
  it('보인 데까지만 쌓고, 마지막 줄만 진함(나머지는 흐림)', () => {
    const rows = buildRows(groupSteps([S('T02', 'a'), S('T02', 'b'), S('T02', 'c')]), 1, O);
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => ('cur' in r ? r.cur : null))).toEqual([false, true]);
  });
});

describe('결과 줄', () => {
  const picked: VnLine[] = [S('T02', '말해 줘'), { who: 'manager', name: '나', text: '나중에 물어볼게' }, { who: '', text: '', kind: 'result', rel: [{ name: '태건', r: 2 }, { name: '도하', g: -1 }] }, S('T02', '네.')];
  it('고른 줄에 붙어 같이 나옴(탭 한 번 더 필요 없음) · 공개 세 값 이름만 · 부호 붙음', () => {
    const steps = groupSteps(picked);
    expect(steps).toHaveLength(3);
    expect(steps[1]).toHaveLength(2);
    const rows = buildRows(steps, 1, O);
    expect(rows.filter((r) => r.t === 'result').map((r) => r.text)).toEqual([`태건 · ${REL_LABEL.rapport} +2`, `도하 · ${REL_LABEL.guard} -1`]);
  });
  it('숨김 값 이름(케미 · 라포 · 가드)은 어디에도 안 나옴 — 글 · 화면 코드 모두', () => {
    const t = resultText({ name: '태건', c: 1, r: 1, g: 1 });
    expect(t).toBe(`태건 · ${REL_LABEL.chemi} +1 · ${REL_LABEL.rapport} +1 · ${REL_LABEL.guard} +1`);
    expect(t).not.toMatch(/케미|라포|가드/);
    expect(vnSrc).not.toMatch(/케미|라포|가드|chemi|rapport|guard/);
    expect(resultText({ name: '태건' })).toBe('');
  });
  it('설정에서 끄면 결과 줄이 안 나옴 · 앞 줄 없는 결과 줄은 버림', () => {
    expect(buildRows(groupSteps(picked), 2, { ...O, showResult: false }).some((r) => r.t === 'result')).toBe(false);
    expect(groupSteps([{ who: '', text: '', kind: 'result', rel: [{ name: 'x', c: 1 }] }, S('a', 'b')])).toHaveLength(1);
  });
  it('칸에 남긴 글 → 변화 목록(공개 c r g만, 모양이 틀리면 건너뜀)', () => {
    expect(parseRel('T02:c1,r2;T03:g-1')).toEqual([{ who: 'T02', c: 1, r: 2 }, { who: 'T03', g: -1 }]);
    expect(parseRel('T02:x5,hidden3')).toEqual([]);
    expect(parseRel(undefined)).toEqual([]);
  });
  it('설정: 기본 켬, 끄면 저장 · 다시 켜면 칸이 지워짐', () => {
    expect(RULES.scriptLog.resultLineDefault).toBe(true);
    const st = mem();
    expect(readResultLines(st)).toBe(true);
    saveResultLines(false, st);
    expect(st.getItem(RESULT_KEY)).toBe('off');
    expect(readResultLines(st)).toBe(false);
    saveResultLines(true, st);
    expect(st.getItem(RESULT_KEY)).toBeNull();
  });
});

describe('자동 · 건너뛰기 · 장면 표지', () => {
  it('자동 넘김은 기본 꺼짐(화면 코드), 대기 = 글자 수 × 60ms + 0.8초', () => {
    expect(vnSrc).toMatch(/useState\(false\); \/\/ 자동 넘김은 기본 꺼짐/);
    expect(RULES.scriptLog.autoCharMs).toBe(60);
    expect(RULES.scriptLog.autoBaseMs).toBe(800);
    expect(autoDelay('가나다라마', RULES.scriptLog.autoCharMs, RULES.scriptLog.autoBaseMs)).toBe(5 * 60 + 800);
  });
  it('▶▶는 선택지(= 마지막 묶음)로, 빈 장면은 0', () => {
    expect(skipTarget(groupSteps([S('a', '1'), S('a', '2'), S('b', '3')]))).toBe(2);
    expect(skipTarget([])).toBe(0);
  });
  it('카메라 확대는 1.2배 안', () => {
    expect(camZoom(false, 1.2)).toBe(1);
    expect(camZoom(true, 1.2)).toBe(1.2);
    expect(camZoom(true, 2)).toBe(1.2);
    expect(camZoom(true, 1)).toBe(1);
  });
  it('장면 표지: 시계 + 제목, 제목에 DAY가 이미 있으면 제목만', () => {
    expect(sceneMarker('DAY 2 · 09:05', '사무실')).toBe('DAY 2 · 09:05 · 사무실');
    expect(sceneMarker('DAY 1 · 09:00', 'DAY 1 · 연습실')).toBe('DAY 1 · 연습실');
    expect(sceneMarker(undefined, '일신기획')).toBe('일신기획');
    expect(sceneMarker('DAY 3 · 10:00', '')).toBe('DAY 3 · 10:00');
  });
});

import { readingBlocks, sceneHeader } from '../src/ui/script-log';
describe('고정 대사와 수첩', () => {
  it('중복 DAY를 지우고 일차 · 장소 · 시각을 같은 헤더에 표시', () => {
    expect(sceneHeader('DAY 2 · 08:10', 'DAY 2 · 사무실')).toEqual(['DAY 02','사무실','08:10']);
    expect(sceneHeader(undefined,'대표실')).toEqual(['대표실']);
  });
  it('독백을 괄호로 한 줄씩 쌓고 다음 지문은 화자 없이 분리', () => {
    const steps = groupSteps([{who:'',kind:'inner',text:'아'}, {who:'',kind:'inner',text:'그건 그렇네...'},S('','준희가 들어왔다.')]);
    expect(readingBlocks(buildRows(steps,2,O))).toMatchObject([
      {name:'나',text:'(아)\n(그건 그렇네...)'}, {name:'',note:true,text:'안준희가 들어왔다.'}
    ]);
  });
});
