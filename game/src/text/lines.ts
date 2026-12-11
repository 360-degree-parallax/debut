// 시험용 업무 결과 글. ① 결과 줄(시스템 · 사실) ② 멤버 톡(목소리 카드로 변형).
// 문장은 새로 쓴 시험용이며 인물 설정이 아님. 3급 틀 본작업은 후속.
import type { Rules } from '../core/config';
import { pairKey, type GameState, type Message } from '../core/model';
import { hashStr } from '../core/rng';
import type { TaskResult } from '../core/tasks';
import { render } from './josa';
import { voiceCard, type Register, type VoiceCard } from './voice';

type ByRegister = Record<Register, string[]>;

const RESULT: Record<string, Record<string, string>> = {
  schedule: {
    success: '{이름:과/와} 일정 겹침을 미리 정리했다. 이동 시간도 여유 있게 잡았다.',
    partial: '{이름:의} 일정을 맞췄지만 저녁 동선이 빠듯하다.',
    fail: '{이름:의} 일정 하나가 빠진 채 전달됐다.',
  },
  jointPractice: {
    success: '{이름A:과/와} {이름B}의 합동 연습. 둘의 동선이 처음으로 딱 맞았다.',
    partial: '{이름A:과/와} {이름B}의 합동 연습. 각자 파트는 늘었지만 맞추는 데는 시간이 더 필요하다.',
    fail: '{이름A:과/와} {이름B}의 합동 연습. 파트 순서를 두고 말이 길어졌다.',
  },
  mediation: {
    success: '{이름A:과/와} {이름B:을/를} 따로, 또 같이 만났다. 쌓인 얘기가 정리됐다.',
    partial: '{이름A:과/와} {이름B}의 얘기를 들었다. 급한 불은 껐다.',
    fail: '{이름A:과/와} {이름B} 사이에 들어갔지만 서로 말을 아꼈다.',
  },
};

const DM: Record<string, Record<string, ByRegister>> = {
  schedule: {
    success: { 합쇼: ['확인했습니다. 감사합니다'], 해요: ['확인했어요. 고마워요', '네, 알겠어요'] },
    partial: { 합쇼: ['네, 확인했습니다'], 해요: ['네, 알겠어요. 저녁은 좀 바쁘겠네요'] },
    fail: { 합쇼: ['일정표에 빠진 게 있는 것 같습니다'], 해요: ['매니저님, 일정표에 하나 빠진 것 같아요'] },
  },
  jointPractice: {
    success: { 합쇼: ['오늘 연습 잘 끝났습니다'], 해요: ['오늘 연습 잘 끝났어요', '연습 끝났어요. 오늘은 잘 맞았어요'] },
    partial: { 합쇼: ['연습 끝났습니다'], 해요: ['연습 끝났어요. 내일 한 번 더 맞춰야 할 것 같아요'] },
    fail: { 합쇼: ['연습 끝났습니다'], 해요: ['연습 끝났어요'] },
  },
  mediation: {
    success: { 합쇼: ['시간 내 주셔서 감사합니다'], 해요: ['얘기 들어 줘서 고마워요'] },
    partial: { 합쇼: ['알겠습니다'], 해요: ['네, 알겠어요'] },
    fail: { 합쇼: ['괜찮습니다'], 해요: ['괜찮아요'] },
  },
};

const EXTRA: Record<VoiceCard['extra'], ByRegister> = {
  none: { 합쇼: [], 해요: [] },
  ask_reason: { 합쇼: ['혹시 이렇게 정하신 이유가 있을까요?'], 해요: ['근데 이렇게 정한 이유가 있어요?'] },
  retry: { 합쇼: ['내일 한 번 더 맞춰 보겠습니다'], 해요: ['내일 한 번 더 맞춰 볼게요'] },
  report: { 합쇼: ['진행 상황은 따로 정리해서 말씀드리겠습니다'], 해요: ['진행 상황은 따로 정리해서 말할게요'] },
  suggest: { 합쇼: ['다음엔 시간을 조금 더 잡으면 좋겠습니다'], 해요: ['다음엔 시간을 조금 더 잡으면 좋겠어요'] },
};

function pick<T>(arr: T[], seed: string): T | undefined {
  return arr.length ? arr[hashStr(seed) % arr.length] : undefined;
}

function nameOf(st: GameState, id: string) {
  return st.members.find((m) => m.id === id)?.name ?? id;
}

export function resultLine(st: GameState, r: TaskResult): string {
  const [a, b] = r.order.members;
  const t = RESULT[r.order.kind]?.[r.outcome] ?? '업무를 마쳤다.';
  const vars: Record<string, string> = { 이름: nameOf(st, a!), 이름A: nameOf(st, a!), 이름B: b ? nameOf(st, b) : '' };
  return render(t, vars) ?? '업무를 마쳤다.';
}

/** 화법(DEC-072)은 표현만 바꾼다: 의미 · 결과는 그대로. */
function styled(text: string, card: VoiceCard, seed: string): string {
  let s = text;
  if (card.speech.express === '높음' && !card.short) s = s.replace(/요$/, '요!').replace(/다$/, '다!');
  if (card.laugh) s += pick([' ㅎㅎ', ' ㅋㅋ'], seed) ?? '';
  else if (card.period && !/[.!?]$/.test(s)) s += '.';
  return s;
}

/** 업무 결과에 따른 멤버 톡. 시험용: 업무 당사자 각자 한 통(말수 높으면 두 통). */
export function memberMessages(st: GameState, r: TaskResult, R: Rules): Message[] {
  const out: Message[] = [];
  for (const id of r.order.members) {
    const m = st.members.find((x) => x.id === id);
    if (!m) continue;
    const serious = r.order.kind === 'mediation' || r.outcome === 'fail';
    const card = voiceCard(st, m, { channel: 'dm', serious, private: false }, R);
    const seed = `${r.event.id}|${id}`;
    const base = pick(DM[r.order.kind]?.[r.outcome]?.[card.register] ?? [], seed) ?? '확인했어요';
    const texts = [styled(base, card, seed)];
    // 덧붙일 말은 맥락이 맞을 때만: 이유 묻기는 매니저 결정(일정)이 부분 · 실패일 때, 중재 뒤엔 덧붙이지 않음
    const kindOk = card.extra === 'ask_reason'
      ? r.order.kind === 'schedule' && r.outcome !== 'success'
      : r.order.kind !== 'mediation';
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
  // 합동 연습 실패 + 크랙 보통 이상이면 단톡이 조용해짐(시스템 관찰 한 줄)
  if (r.order.kind === 'jointPractice' && r.outcome === 'fail') {
    const [a, b] = r.order.members as [string, string];
    const rel = st.rel.pairs[pairKey(a, b)];
    if (rel && rel.crack >= R.guardCrackBands.mid) {
      out.push({ id: `${r.event.id}#group`, day: st.day, minute: st.minute + 30, channel: 'group', from: 'system', to: 'group', text: '단톡방이 한동안 조용하다.', read: false });
    }
  }
  return out;
}
