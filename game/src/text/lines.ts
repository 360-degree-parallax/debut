// 업무 결과 글. ① 결과 문장(data/tasks.json의 등급별 text) ② 멤버 톡(목소리 카드로 변형).
// 문장은 새로 쓴 시험용이며 인물 설정이 아님. 3급 틀 본작업은 후속.
import type { Rules } from '../core/config';
import { fillText } from '../core/incidents';
import { pairKey, type GameState, type Message } from '../core/model';
import { hashStr } from '../core/rng';
import type { TaskResult } from '../core/tasks';
import { voiceCard, type Register, type VoiceCard } from './voice';

type ByRegister = Record<Register, string[]>;
type Tone = 'good' | 'bad';

const DM: Record<string, Record<Tone, ByRegister>> = {
  일정: {
    good: { 합쇼: ['일정 확인했습니다. 감사합니다'], 해요: ['일정 확인했어요. 고마워요', '네, 알겠어요'] },
    bad: { 합쇼: ['일정표에 빠진 게 있는 것 같습니다'], 해요: ['매니저님, 일정 좀 이상한 것 같아요'] },
  },
  컨디션: {
    good: { 합쇼: ['챙겨 주셔서 감사합니다'], 해요: ['챙겨 줘서 고마워요', '덕분에 좀 나아졌어요'] },
    bad: { 합쇼: ['괜찮습니다'], 해요: ['괜찮아요', '그냥 좀 피곤하네요'] },
  },
  실력: {
    good: { 합쇼: ['오늘 연습 잘 끝났습니다'], 해요: ['오늘 연습 잘 끝났어요', '연습 끝났어요. 오늘은 잘 됐어요'] },
    bad: { 합쇼: ['연습 끝났습니다'], 해요: ['연습 끝났어요', '오늘은 잘 안 되네요'] },
  },
  관계: {
    good: { 합쇼: ['시간 내 주셔서 감사합니다'], 해요: ['오늘 고마웠어요', '얘기 들어 줘서 고마워요'] },
    bad: { 합쇼: ['알겠습니다'], 해요: ['네, 알겠어요'] },
  },
  현장: {
    good: { 합쇼: ['오늘 현장 고생 많으셨습니다'], 해요: ['오늘 고생 많았어요!', '현장 잘 끝났어요'] },
    bad: { 합쇼: ['오늘 좀 힘들었습니다'], 해요: ['오늘 진짜 힘들었어요'] },
  },
};

const EXTRA: Record<VoiceCard['extra'], ByRegister> = {
  none: { 합쇼: [], 해요: [] },
  ask_reason: { 합쇼: ['혹시 이렇게 정하신 이유가 있을까요?'], 해요: ['근데 이렇게 정한 이유가 있어요?'] },
  retry: { 합쇼: ['내일 한 번 더 해 보겠습니다'], 해요: ['내일 한 번 더 해 볼게요'] },
  report: { 합쇼: ['진행 상황은 따로 정리해서 말씀드리겠습니다'], 해요: ['진행 상황은 따로 정리해서 말할게요'] },
  suggest: { 합쇼: ['다음엔 시간을 조금 더 잡으면 좋겠습니다'], 해요: ['다음엔 시간을 조금 더 잡으면 좋겠어요'] },
};

function pick<T>(arr: T[], seed: string): T | undefined {
  return arr.length ? arr[hashStr(seed) % arr.length] : undefined;
}

export function resultText(st: GameState, r: TaskResult): string {
  return fillText(st, r.def.text[r.roll.grade] ?? '업무를 마쳤다.', r.order.members);
}

/** 화법(DEC-072)은 표현만 바꾼다: 의미 · 결과는 그대로. */
function styled(text: string, card: VoiceCard, seed: string): string {
  let s = text;
  if (card.speech.express === '높음' && !card.short) s = s.replace(/요$/, '요!').replace(/다$/, '다!');
  if (card.laugh) s += pick([' ㅎㅎ', ' ㅋㅋ'], seed) ?? '';
  else if (card.period && !/[.!?]$/.test(s)) s += '.';
  return s;
}

/** 업무 결과에 따른 멤버 톡. 멤버가 걸린 업무만, 당사자 각자 한 통(말수 높으면 두 통). */
export function memberMessages(st: GameState, r: TaskResult, R: Rules): Message[] {
  const out: Message[] = [];
  const table = DM[r.def.area];
  const good = r.roll.grade === 'great' || r.roll.grade === 'success';
  const tone: Tone = good ? 'good' : 'bad';
  if (table) for (const id of r.order.members) {
    const m = st.members.find((x) => x.id === id);
    if (!m) continue;
    const serious = r.def.area === '관계' || !good;
    const card = voiceCard(st, m, { channel: 'dm', serious, private: false }, R);
    const seed = `${r.event.id}|${id}`;
    const base = pick(table[tone][card.register], seed) ?? '확인했어요';
    const texts = [styled(base, card, seed)];
    // 덧붙일 말은 맥락이 맞을 때만: 이유 묻기는 매니저가 정한 일정이 틀어졌을 때, 관계 업무 뒤엔 덧붙이지 않음
    const kindOk = card.extra === 'ask_reason' ? r.def.area === '일정' && !good : r.def.area !== '관계';
    const extra = kindOk ? pick(EXTRA[card.extra][card.register], seed + 'x') : undefined;
    if (extra && !card.short) {
      if (card.split) texts.push(styled(extra, card, seed + 'y'));
      else texts[0] = `${/[.!?]$/.test(texts[0]!) || card.laugh ? texts[0] : texts[0] + '.'} ${styled(extra, card, seed + 'y')}`;
    }
    texts.forEach((text, i) =>
      out.push({
        id: `${r.event.id}#dm:${id}:${i}`, day: st.day, minute: st.minute + 5 + i, channel: 'dm',
        from: id, to: 'manager', text, read: false,
      }),
    );
  }
  // 합동 연습이 틀어지고 크랙이 보통 이상이면 단톡이 조용해짐(시스템 관찰 한 줄)
  if (r.def.id === 'train_joint' && !good) {
    const [a, b] = r.order.members as [string, string];
    const rel = st.rel.pairs[pairKey(a, b)];
    if (rel && rel.crack >= R.guardCrackBands.mid) {
      out.push({ id: `${r.event.id}#group`, day: st.day, minute: st.minute + 30, channel: 'group', from: 'system', to: 'group', text: '단톡방이 한동안 조용하다.', read: false });
    }
  }
  return out;
}
