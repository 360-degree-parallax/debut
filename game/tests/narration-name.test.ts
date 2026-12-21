import { expect, test } from 'vitest';
import { narrationName } from '../src/text/narration-name';
import { buildRows } from '../src/ui/script-log';
import { dialogueCut } from '../src/ui/StoryArt';
import { weekTwoCut } from '../src/ui/WeekTwoArt';
import scenes from '../data/tutorial-scenes.json';
import week from '../data/week2-intros.json';

test('본명과 조사, 인용, 동음이의어', () => {
  for (const [raw, expected] of [
    ['태건이가 준희를 불렀다. “승재 형은요?”', '진태건이 안준희를 불렀다. “승재 형은요?”'],
    ['태건이는 승재한테 도하의 사진을 보냈다.', '진태건은 표승재한테 남도하의 사진을 보냈다.'],
    ['태건이를 불러 태건이한테 건넸다.', '진태건을 불러 진태건한테 건넸다.'],
    ['다시 시도하는 남도하가 웃었다. 단체_승재.', '다시 시도하는 남도하가 웃었다. 단체_승재.'],
    ['‘준희야’ 하고 도하가 불렀다.', '‘준희야’ 하고 남도하가 불렀다.'],
  ] as const) {
    expect(narrationName(raw)).toBe(expected);
    expect(narrationName(expected)).toBe(expected);
  }
});

test('같은 이름도 대사와 서술에서 다르게 표시한다', () => {
  const rows = buildRows([[{who:'',text:'승재가 왔다.'},{who:'manager',kind:'inner',text:'태건이도 왔네.'},
    {who:'T20',name:'준희',text:'승재 형 왔어요?'}]],0,{showResult:true,me:'manager',meName:'나'});
  expect(rows).toMatchObject([{text:'표승재가 왔다.'},{text:'진태건도 왔네.'},{name:'준희',text:'승재 형 왔어요?'}]);
});

test('교정된 첫 주와 둘째 주 지문이 해당 원화를 선택한다', () => {
  const line = scenes.scenes.find(s=>s.id==='d1.call-b')!.lines.find(l=>l.text.startsWith('진태건이 옆으로'))!;
  expect(dialogueCut('d1.call-b',line.text)).toBe('w1-01');
  const phone = week.field.lines.find(s=>s.startsWith('남도하가 전화번호'))!;
  expect(weekTwoCut('field',phone,['T01','T02','T03','T20'])).toBe('week2/field-2');
});
