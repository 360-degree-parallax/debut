import type { LkBeat, LkLine } from './link-events';

// 원본과 저장된 통화는 그대로 두고 새 발송에만 적용한다.
// 첨부 설명은 실제 미디어 없이도 읽을 수 있는 LINK 지문이다.
const previews: Record<string, [number, string] | null> = {
  'phone03:talk': [5, '영상 · 뒤쪽 회색 반소매'],
  'phone05:talk': [3, '리듬게임 · 두 사람의 기록'],
  'phone07:talk': [1, '청첩장'],
  'phone09:talk': [1, '입금 알림 · 레슨비'],
  'phone10:talk': null,
  'phone11:talk': null,
  'phone15:talk': null,
  'phone18:talk': [1, '학교 축제 · 출연 요청'],
  'phone19:talk': null,
  'a:a2': [1, '편집본 · 로고 끝 → 승재 얼굴'],
  'b:b2': [1, '인사 컷 · 도하 쪽을 보는 멤버들'],
};
export function delivery(id: string, beat: LkBeat): LkBeat {
  const preview = previews[id + ':' + beat.id];
  if (preview === undefined || beat.ch !== 'call') return beat;
  const lines: LkLine[] = beat.lines.slice();
  if (preview) lines.splice(preview[0], 0, ['N', preview[1]]);
  // 긴 발신 문장만 나눈다. 선택지와 매니저의 말은 원문을 유지한다.
  const bubbles = lines.flatMap((line): LkLine[] => {
    const [who,text,mood,attachment] = line;
    if (who !== beat.who || attachment || text.length < 22) return [line];
    return text.split(/(?<=[.?!]) +/).map(part => [who,part,mood]);
  });
  return {...beat, ch:'dm', room:beat.who, night:true, lines:bubbles};
}
