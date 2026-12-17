// 목소리 카드: 발화 때 계산하는 결과(DEC-060). 기질(DEC-061) · 화법(DEC-072) · 관계 · 상태 · 채널.
// 규칙은 08-spec/systems/con-05-voice-card-rules.md [제안]. 텍스트가 관계값을 바꾸지 않는다.
import type { Rules } from '../core/config';
import type { Channel, GameState, Member } from '../core/model';
import { band3, mgrType, stage, type Band3 } from '../core/relations';
import { addrPref, cardAddress, isFirstTeam, type Chan } from './link-voice';

export type Register = '합쇼' | '해요' | '반말';

export interface VoiceCard {
  address: string; // 호칭
  register: Register; // 말높이
  period: boolean; // 마침표 붙임
  laugh: boolean; // ㅋㅋ/ㅎㅎ 후보
  split: boolean; // 두 메시지로 나눔
  extra: 'none' | 'ask_reason' | 'suggest' | 'retry' | 'report'; // 덧붙일 말
  short: boolean; // 핵심 한 문장만
  bands: { talk: Band3; stubborn: Band3; grit: Band3; guard: Band3; stamina: Band3; mental: Band3; motivation: Band3 };
  speech: { formal: Band3; direct: Band3; express: Band3; play: Band3 };
  relType: string;
  stage: number;
}

export interface VoiceContext {
  channel: Channel;
  serious: boolean; // 갈등 · 계약 · 안전 · 긴급이면 농담 금지
  private: boolean; // 사적 맥락
}

export function voiceCard(st: GameState, m: Member, ctx: VoiceContext, R: Rules): VoiceCard {
  const rel = st.rel.mgr[m.id]!;
  const E = R.bandEdges;
  const b = (v: number) => band3(v, E);
  const bands = {
    talk: b(m.temper.talk), stubborn: b(m.temper.stubborn), grit: b(m.temper.grit),
    guard: band3(rel.guard, R.guardCrackBands),
    stamina: b(m.state.stamina), mental: b(m.state.mental), motivation: b(m.state.motivation),
  };
  const speech = { formal: b(m.speech.formal), direct: b(m.speech.direct), express: b(m.speech.express), play: b(m.speech.play) };
  const stg = stage(rel, R);
  const chemiHigh = rel.high?.chemi ?? false;

  // 말높이: 멤버마다 하나로 고정 — 관계 단계 · 경계심으로 바꾸지 않음(DEC-176). 반말은 플레이어가 따로 허용한 멤버만.
  // 첫 팀 네 명은 매니저에게 늘 해요체(화법편 §05). 그 밖의 멤버는 타고난 격식이 높으면 합쇼체.
  const register: Register = addrPref(st,m.id).banmal ? '반말' : !isFirstTeam(m.id, R) && speech.formal === '높음' ? '합쇼' : '해요';
  // 호칭: 사적 호칭은 플레이어가 허용한 멤버만(기본 '매니저님', 단톡 · 공식은 늘 '매니저님'). 비중으로 고르는 건 link-voice.pickAddress.
  const chan: Chan = ctx.channel === 'dm' ? 'dm' : 'group';
  const address = cardAddress(st, m.id, chan, R);
  const laugh = !(m.id === 'T03' && isFirstTeam(m.id, R)) // 도하는 ㅎㅎ를 쓰지 않음(V5.1)
    && ctx.private && !ctx.serious && chemiHigh && bands.guard === '낮음' && bands.mental !== '낮음'
    && (speech.play !== '낮음' || speech.express === '높음');
  const short = bands.talk === '낮음' || bands.stamina === '낮음';
  const split = bands.talk === '높음' && bands.stamina !== '낮음' && ctx.channel === 'dm';
  let extra: VoiceCard['extra'] = 'none';
  if (!short) {
    if (bands.stubborn === '높음') extra = 'ask_reason';
    else if (bands.grit === '높음' && bands.stamina !== '낮음') extra = 'retry';
    else if ((rel.high?.rapport ?? false) && bands.motivation === '높음') extra = 'report';
    else if (bands.motivation === '높음') extra = 'suggest';
  }
  // 마침표도 경계심으로 바꾸지 않음(DEC-176). 합쇼체이거나 진지한 상황일 때만.
  const period = register === '합쇼' || ctx.serious;
  return { address, register, period, laugh, split, extra, short, bands, speech, relType: mgrType(rel), stage: stg };
}
