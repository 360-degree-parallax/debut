import {reclassify} from '../src/core/relations';
// PR #33 첫 팀 화법 V5.1: 호칭 · 말높이 방향 · 숨김 값 낱말 · 글 점검(link-voice.ts, data/link-voice.json).
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { voice, groupSpeech, CHAT } from '../src/core/chat';
import { deserialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import chatJson from '../data/chat.json';
import eventsJson from '../data/link-events.json';
import personaJson from '../data/link-voice.json';
import rulesJson from '../config/rules.json';
import tutorialJson from '../data/tutorial-scenes.json';
import {
  addrPref, addressOptions, addressViolations, aiGuide, callMember, direction, groupBanmalOk, levelTo, pickAddress, setAddrPref,
  type AddressCtx, type CastAge,
} from '../src/text/link-voice';
import { voiceCard } from '../src/text/voice';

const start = () => newGame(123, ['T02', 'T01', 'T03', 'T20', 'T04'], R, F);
const CAST: CastAge[] = [{ id: 'T02', name: '진태건', age: 25 }, { id: 'T01', name: '표승재', age: 22 }, { id: 'T03', name: '남도하', age: 21 }, { id: 'T20', name: '안준희', age: 20 }];
const base: AddressCtx = { channel: 'dm', form: 'direct', permit: 'allowed', outside: false, managerFemale: true, managerName: '서연', tone: 'plain', need: true };
const opts = (id: string, o: Partial<AddressCtx> = {}) => Object.fromEntries(addressOptions(id, { ...base, ...o }, R).map((x) => [x.text, Math.round(x.p * 100)]));
const pick = (id: string, o: Partial<AddressCtx> = {}, roll = 0) => pickAddress(id, { ...base, ...o }, R, roll);

describe('규칙값', () => {
  it('linkVoice 값마다 status · source가 있음', () => {
    const lv = rulesJson.linkVoice as Record<string, { status?: string; source?: string }>;
    for (const [k, x] of Object.entries(lv)) {
      if (k.startsWith('_')) continue;
      expect(x.status, k).toMatch(/^(확정|가안)$/);
      expect((x.source ?? '').length, k).toBeGreaterThan(5);
    }
  });
  it('비중표 합이 100', () => {
    for (const [id, list] of Object.entries(R.linkVoice.addressWeights)) expect(list.reduce((a, o) => a + o.w, 0), id).toBe(100);
  });
});

describe('매니저 호칭 · 멤버별', () => {
  it('허용 전에는 네 명 모두 매니저님 — 관계 단계로는 바뀌지 않음(DEC-176)', () => {
    for (const id of R.linkVoice.firstTeam) {
      for (const r of [0, 0.5, 0.99]) expect(pick(id, { permit: 'none' }, r)).toBe('매니저님');
      expect(pick(id, { permit: 'none', form: 'third' })).toBe('매니저님');
    }
  });
  it('태건: 이름 누나 · 누나 · 매니저님, 이름이 없으면 이름 칸 후보를 뺌', () => {
    expect(opts('T02')).toEqual({ 매니저님: 20, '서연 누나': 55, 누나: 25 });
    expect(opts('T02', { managerName: null })).toEqual({ 매니저님: 44, 누나: 56 }); // 20 · 25를 다시 맞춤(반올림)
    expect(pick('T02', {}, 0.1)).toBe('매니저님');
    expect(pick('T02', {}, 0.5)).toBe('서연 누나');
    expect(pick('T02', {}, 0.95)).toBe('누나');
  });
  it('태건: 「이름 씨」는 앞선 장난에 답할 때만', () => {
    expect(pick('T02', { teased: true })).toBe('서연 씨');
    expect(pick('T02', { teased: false })).not.toBe('서연 씨');
    expect(pick('T02', { teased: true, tone: 'serious' })).not.toBe('서연 씨');
    expect(pick('T02', { teased: true, channel: 'group' })).toBe('매니저님');
    for (const id of ['T01', 'T03', 'T20']) expect(pick(id, { teased: true })).not.toMatch(/씨$/);
  });
  it('승재: 누나가 없고 허용돼도 직함 유지, 우리 매니저님은 남에게 말할 때만', () => {
    expect(opts('T01')).toEqual({ 매니저님: 100 });
    expect(opts('T01', { form: 'third' })).toEqual({ 매니저님: 70, '우리 매니저님': 30 });
    expect(pick('T01', { form: 'third' })).toBe('우리 매니저님');
    for (const r of [0, 0.3, 0.99]) expect(pick('T01', {}, r)).not.toMatch(/누나|누님|맨님/);
  });
  it('도하: LINK에서는 매니저님, 대면에서는 허용된 누나 호칭도 쓴다', () => {
    expect(opts('T03')).toEqual({ 매니저님: 100 });
    expect(Object.keys(opts('T03', { channel: 'face' })).sort()).toEqual(['누나', '매니저님', '서연 누나']);
    expect(pick('T03', { channel: 'face' }, 0.5)).toBe('누나');
    expect(pick('T03', {}, 0.5)).toBe('매니저님');
    expect(pick('T03', { need: false })).toBe('');
  });
  it('이전 대사의 호칭을 한 번만 바꾸며 플레이어 문장은 그대로 둔다', () => {
    const st = start();
    expect(voice(st,'T03','매니저님, 맨님 여기 봐요.',{},'address',R)).toEqual(['매니저님 여기 봐요.']);
    expect(voice(st,'T03','여기 봐요.',{},'address',R)).toEqual(['여기 봐요.']);
    st.inbox.push(
      { id:'older',day:0,minute:480,channel:'dm',from:'T03',to:'manager',text:'저희 맨님 어디 가셨어요?',read:true },
      { id:'mine',day:0,minute:480,channel:'dm',from:'manager',to:'group',text:'맨님이라고 썼어.',read:true },
    );
    const loaded = deserialize(JSON.stringify({...st,version:20}));
    expect(loaded.inbox.map(m=>m.text)).toEqual(['매니저님 어디 가셨어요?','맨님이라고 썼어.']);
  });
  it('준희: 누님은 부탁 · 기쁨 · 감사 말맛에서만, 사과 · 진지한 장면에선 빠짐', () => {
    expect(opts('T20')).toEqual({ 매니저님: 12, '서연 누나': 6, 누나: 82 }); // 누님 빠진 85를 다시 맞춤
    for (const tone of ['plea', 'joy', 'thanks'] as const) expect(opts('T20', { tone })['누님']).toBe(15);
    for (const tone of ['apology', 'serious'] as const) expect(opts('T20', { tone })['누님']).toBeUndefined();
  });
  it('초기 비중표 그대로(조건이 다 맞을 때)', () => {
    expect(opts('T03', { channel: 'face', tone: 'plain' }).누나).toBe(75);
    const all = (id: string) => Object.fromEntries(R.linkVoice.addressWeights[id]!.map((o) => [o.text, o.w]));
    expect(all('T02')).toEqual({ 매니저님: 20, '{이름} 누나': 55, 누나: 25 });
    expect(all('T01')).toEqual({ 매니저님: 70, '우리 매니저님': 30 });
    expect(all('T03')).toEqual({ 매니저님: 17, '{이름} 누나': 8, 누나: 75 });
    expect(all('T20')).toEqual({ 매니저님: 10, '{이름} 누나': 5, 누나: 70, 누님: 15 });
  });
  it('단톡 · 공식 업무 · 회사 밖만 허용 · 철회 · 여성이 아닌 매니저 · 호칭 불필요 턴', () => {
    for (const id of R.linkVoice.firstTeam) {
      expect(pick(id, { channel: 'group' })).toBe('매니저님');
      expect(pick(id, { channel: 'official' })).toBe('매니저님');
      expect(pick(id, { permit: 'outside', outside: false })).toBe('매니저님'); // 연습실
      expect(pick(id, { managerFemale: false }, 0.5)).toBe('매니저님');
      expect(pick(id, { need: false })).toBe(''); // 생략
    }
    expect(pick('T20', { permit: 'outside', outside: true }, 0.5)).toBe('누나');
  });
  it('이름을 정하지 않았으면 이름이 들어가는 말이 안 나옴', () => {
    for (const id of R.linkVoice.firstTeam) for (const r of [0, 0.2, 0.5, 0.8, 0.99]) expect(pick(id, { managerName: null }, r)).not.toMatch(/undefined|\{|^ /);
  });
  it('제삼자 지칭: 도하는 매니저님, 태건과 준희는 허용된 표현을 쓴다', () => {
    expect(pick('T02', { form: 'third' })).toBe('우리 매니저');
    expect(pick('T03', { form: 'third' })).toBe('매니저님');
    expect(pick('T20', { form: 'third' })).toBe('우리 누나');
    expect(pick('T20', { form: 'third', permit: 'none' })).toBe('매니저님');
    expect(pick('T20', { form: 'third', channel: 'official' })).toBe('매니저님');
    // DEC-176: 「우리 매니저(님)」도 관계 단계가 아니라 호칭 허용으로만 엶
    expect(pick('T01', { form: 'third', permit: 'none' })).toBe('매니저님');
    expect(pick('T02', { form: 'third', permit: 'none' })).toBe('매니저님');
    expect(pick('T20', { form: 'third', permit: 'outside', outside: false })).toBe('매니저님'); // 사적 호칭(kin)은 허용 범위까지
  });
  it('음성 카드: 기본은 매니저님, 허용을 기억하면 바뀌고 다른 멤버는 그대로', () => {
    const st = start();
    const m = st.members.find((x) => x.id === 'T20')!;
    const card = () => voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R).address;
    expect(card()).toBe('매니저님');
    st.manager.gender = 'f';
    st.rel.mgr['T20']!.chemi = 100; st.rel.mgr['T20']!.rapport = 100; st.rel.mgr['T20']!.guard = 0;
    setAddrPref(st, 'T20', { call: 'allowed' });
    expect(addrPref(st, 'T20')).toEqual({ call: 'allowed', banmal: false });
    expect(addrPref(st, 'T02')).toEqual({ call: 'none', banmal: false });
    setAddrPref(st, 'T20', { call: 'none' }); // 철회
    expect(card()).toBe('매니저님');
  });
  it('도하도 편한 개인톡에서만 웃음 후보 허용', () => {
    const st = start();
    const m = st.members.find((x) => x.id === 'T03')!;
    st.rel.mgr['T03']!.chemi = 100; st.rel.mgr['T03']!.guard = 0; m.state.mental = 80; m.speech.play = 90;
    reclassify(st,R);
    expect(voiceCard(st, m, { channel: 'dm', serious: false, private: true }, R).laugh).toBe(true);
    expect(voiceCard(st,m,{channel:'dm',serious:true,private:true},R).laugh).toBe(false);
  });
});

describe('멤버끼리 · 나이로 정한 방향', () => {
  const age = (id: string) => CAST.find((c) => c.id === id)!.age;
  it('위면 형 · 아래면 이름(야/아), 여섯 쌍 12방향', () => {
    const pairs: [string, string][] = [['T02', 'T01'], ['T02', 'T03'], ['T02', 'T20'], ['T01', 'T03'], ['T01', 'T20'], ['T03', 'T20']]; // [위, 아래]
    const nm = (id: string) => CAST.find((c) => c.id === id)!.name;
    for (const [hi, lo] of pairs) {
      expect(direction(age(lo), age(hi))).toBe('older');
      expect(direction(age(hi), age(lo))).toBe('younger');
      expect(callMember(nm(hi), 'older', 'call', false)).toBe('형');
      expect(callMember(nm(hi), 'older', 'call', true)).toBe(`${nm(hi).slice(-2)} 형`);
      expect(callMember(nm(hi), 'older', 'refer', false)).toBe(`${nm(hi).slice(-2)} 형`);
      expect(callMember(nm(lo), 'younger', 'refer', false)).toBe(nm(lo).slice(-2));
    }
    expect(['승재', '도하', '준희'].map((n) => callMember(n, 'younger', 'call', false))).toEqual(['승재야', '도하야', '준희야']);
    expect(callMember('진태건', 'younger', 'call', false)).toBe('태건아');
  });
  it('나이를 모르면 방향을 단정하지 않고 같은 나이는 위아래가 없음', () => {
    expect(direction(null, 20)).toBe('same');
    expect(direction(21, 21)).toBe('same');
  });
  it('말높이: 아래에게는 반말만, 위에게는 모두 존대', () => {
    for (const [a, b] of [['T02', 'T01'], ['T02', 'T03'], ['T02', 'T20'], ['T01', 'T03'], ['T01', 'T20'], ['T03', 'T20']] as const) {
      expect(levelTo(a, b, 'younger', R)).toEqual({ base: '반말', allowed: ['반말'] });
      expect(levelTo(b, a, 'older', R).allowed).toEqual(['해요']);
    }
    expect(levelTo('T03', 'T02', 'older', R).base).toBe('해요');
    expect(levelTo('T20', 'T01', 'older', R).base).toBe('해요');
  });
  it('단톡 진행과 무관하게 동생은 존대하고 형은 반말한다', () => {
    for (const seen of [undefined,false,true]) {
      for (const day of [0,3,10]) {
        expect(groupBanmalOk('T03','T01',day,'night',R,seen)).toBe(false);
        expect(groupBanmalOk('T01','T03',day,'night',R,seen)).toBe(true);
      }
    }
    const st = start();
    const guide = (listener:string) => aiGuide(st,'T03',{...base,listener,day:3,slot:'morning',channel:'group'},R)[0];
    expect(guide('T01')).toContain('승재 형');
    expect(guide('T01')).toContain('해요체만');
    expect(guide('T20')).toContain('반말만');
  });
  it('나이는 설정 데이터와 같음(확정 나이)', () => {
    const st = start();
    for (const c of CAST) expect(st.members.find((m) => m.id === c.id)!.age).toBe(c.age);
    expect(R.managerAge).toBe(28);
  });
});

describe('글 점검기', () => {
  it('위 멤버를 이름 + 야/아 · 씨로 부르거나 아래에 형이라고 하면 걸림', () => {
    expect(addressViolations('T03', '승재야 너 오늘 뭐해', CAST)).toHaveLength(1);
    expect(addressViolations('T03', '승재 씨 혹시 그 파일', CAST)).toHaveLength(1);
    expect(addressViolations('T02', '준희 형 이거 봐요', CAST)).toHaveLength(1);
    expect(addressViolations('T03', '승재 형 이거 봐요', CAST)).toEqual([]);
    expect(addressViolations('T02', '준희야 이거 좀 들어', CAST)).toEqual([]);
    expect(addressViolations('T03', '아 그래요 ㅎㅎ', CAST)).toEqual([]);
    expect(addressViolations('T20', '아 그래요 ㅎㅎ', CAST)).toEqual([]);
  });
  it('LINK 사건 · 멤버 상태 글 · DAY 4 이후 대본에 호칭 위반이 없음', () => {
    const hits: string[] = [];
    const scan = (o: unknown, path: string): void => {
      if (Array.isArray(o)) {
        if (o.length >= 2 && typeof o[0] === 'string' && typeof o[1] === 'string' && CAST.some((c) => c.id === o[0])) for (const v of addressViolations(o[0], o[1], CAST)) hits.push(`${path} ${o[0]} "${o[1]}" ${v}`);
        o.forEach((x, i) => scan(x, `${path}[${i}]`));
      } else if (o && typeof o === 'object') {
        const r = o as Record<string, unknown>;
        if (typeof r.who === 'string' && typeof r.text === 'string') for (const v of addressViolations(r.who, r.text, CAST)) hits.push(`${path} ${r.who} "${r.text}" ${v}`);
        for (const [k, x] of Object.entries(r)) scan(x, `${path}.${k}`);
      }
    };
    scan(eventsJson, 'link-events');
    // 도하 · 승재 줄만(chat.json의 멤버 풀은 화자 id 칸이 달라 아래 별도 검사)
    const days = (tutorialJson as { scenes: { id: string }[] }).scenes.filter((s) => /^d[4-9]\./.test(s.id));
    scan(days, 'tutorial-d4+');
    expect(hits).toEqual([]);
  });
  it('멤버 풀(chat.json memberPools · memberArcs)의 호칭 위반 없음', () => {
    const hits: string[] = [];
    const walk = (o: unknown, who: string | null, path: string): void => {
      if (typeof o === 'string') { if (who) for (const v of addressViolations(who, o, CAST)) hits.push(`${path} ${who} "${o}" ${v}`); return; }
      if (Array.isArray(o)) { o.forEach((x, i) => walk(x, who, `${path}[${i}]`)); return; }
      if (o && typeof o === 'object') {
        const r = o as Record<string, unknown>;
        for (const [k, x] of Object.entries(r)) {
          if (k.startsWith('_')) continue;
          const next = CAST.some((c) => c.id === k) ? k : k === 'from' ? null : who;
          walk(x, next, `${path}.${k}`);
        }
        if (typeof r.from === 'string' && CAST.some((c) => c.id === r.from) && r.text) walk(r.text, r.from, `${path}.text`);
      }
    };
    walk((chatJson as { profiles: { memberPools: unknown } }).profiles.memberPools, null, 'memberPools');
    expect(hits).toEqual([]);
  });
});

describe('AI 대화 지시문', () => {
  const GUIDE_HIDDEN = /라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|말수|근성|기복|멘탈|의욕|체력|숨김|신임|확률/;
  it('지시문 데이터와 만든 줄에 숨김 값 낱말 · 키 · 계정 낱말이 없음', () => {
    const st = start();
    st.manager.gender = 'f';
    const raw = JSON.stringify(personaJson, (k, v) => (k.startsWith('_') ? undefined : v));
    expect(raw).not.toMatch(GUIDE_HIDDEN);
    expect(raw).not.toMatch(/api[-_ ]?key|sk-|token|비밀번호|결제 정보를 알려/i);
    for (const id of R.linkVoice.firstTeam) {
      const text = aiGuide(st, id, { ...base, day: 8, slot: 'night' }, R).join('\n');
      expect(text, id).not.toMatch(GUIDE_HIDDEN);
      expect(text, id).not.toMatch(/\{|undefined|[0-9]{3,}%|비중/);
      expect(text, id).toContain('28세');
      expect(text, id).toContain('다른 방의 대화');
    }
  });
  it('멤버마다 다른 줄이 붙고 호칭은 허용된 것만 담김', () => {
    const st = start();
    const g = (id: string, o: Partial<AddressCtx> = {}) => aiGuide(st, id, { ...base, ...o, day: 8, slot: 'night' }, R).join('\n');
    expect(new Set(R.linkVoice.firstTeam.map((id) => g(id))).size).toBe(4);
    expect(g('T03')).toContain('웃음은 편한 개인톡에만');
    const allowed = (t: string) => t.split('\n').find((l) => l.startsWith('매니저를 직접 부를 때'))!;
    expect(allowed(g('T03'))).toBe('매니저를 직접 부를 때 허용된 말: 매니저님. 호칭이 필요 없는 말은 생략한다.');
    expect(g('T03')).not.toContain('맨님');
    expect(g('T01')).toContain('매니저님을 유지');
    expect(g('T20', { permit: 'none' })).toContain('허용된 말: 매니저님');
    expect(allowed(g('T20', { permit: 'none' }))).not.toContain('누나');
    expect(allowed(g('T02', { permit: 'none' }))).not.toContain('누나');
    expect(g('T04')).not.toContain('맡은 멤버'); // 다른 멤버는 공통 줄만
    expect(g('T02')).toContain('해요체'); // 말 놓기 허용을 안 받았으면 해요체
  });
  it('승재도 별도 합의 뒤에는 반말만 쓴다', () => {
    const st = start();
    setAddrPref(st, 'T01', { banmal: true });
    const text = aiGuide(st, 'T01', { ...base, day: 8, slot: 'night' }, R).join('\n');
    expect(text).toContain('반말만 쓴다');
  });
});

describe('말풍선 줄이기 · 웃음', () => {
  const tired = (id: string) => {
    const st = start();
    const m = st.members.find((x) => x.id === id)!;
    m.state.stamina = 5; // 피로 → 한 줄만
    return { st, m };
  };
  it('첫 팀이 피곤해도 묻는 말(용건)은 남고, 다른 멤버는 예전처럼 첫 줄만', () => {
    const v = { d: '아 그렇구나|저 끝에 한 발 더 가도 돼요?' };
    const { st } = tired('T02');
    expect(voice(st, 'T02', v, {}, 's', R)).toEqual(['저 끝에 한 발 더 가도 돼요?']);
    expect(voice(st, 'T04', v, {}, 's', R)).toEqual(['아 그렇구나']);
    expect(voice(st, 'T02', { d: '네|그럼 내일 뵐게요' }, {}, 's', R)).toEqual(['네']);
  });
  it('도하를 포함해 직접 쓴 웃음은 보존', () => {
    const st = start();
    expect(voice(st, 'T03', { d: '아 그래요 ㅎㅎ' }, {}, 's', R)).toEqual(['아 그래요 ㅎㅎ']);
    expect(voice(st, 'T20', { d: '아 그래요 ㅎㅎ' }, {}, 's', R)).toEqual(['아 그래요 ㅎㅎ']);
  });
});

describe('가짜 답 · 저장 호환', () => {
  it('addr가 없는 옛 판은 기본값(매니저님 · 해요체)', () => {
    const st = start();
    delete (st as { addr?: unknown }).addr;
    expect(addrPref(st, 'T01')).toEqual({ call: 'none', banmal: false });
  });
});

it('랜덤 단톡 전편에 두 말높이와 청자가 있고 배역을 바꾸면 대사도 달라진다',()=>{
  const st=start();
  st.day=8;
  for(const g of CHAT.group) for(const row of g.lines){
    const [role,casual,polite,to]=row;
    expect(casual,g.id).toBeTruthy();
    expect(politeness(casual),g.id).toBe(false);
    expect(politeness(polite),g.id).toBe(true);
    expect(to,g.id).toMatch(/^[ABCD*]$/);
    expect(to).not.toBe(role);
    const idx='ABCD'.indexOf(role);
    const cast=Array<string>(g.cast).fill('T02');
    cast[idx]='T20';
    expect(groupSpeech(st,row,cast,R)).toBe(polite);
    cast.fill('T03');cast[idx]='T02';
    expect(groupSpeech(st,row,cast,R)).toBe(casual);
  }
  function politeness(value:string){return /[요죠][?!. ㅋ]*$/.test(value);}
});
