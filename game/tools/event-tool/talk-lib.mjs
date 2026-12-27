// LINK · 관계 갈래가 함께 쓰는 도구: 사람 이름, 조건 → 한국어 + 선, 효과 → 한국어
import { core, data } from './load.mjs';
import { it, v, whoId } from './val.mjs';
import { seatOf } from './load.mjs';
import { NAME, SHORT, TASK, T, N, at, all, any, bag, clip, fill, jo, num } from './names.mjs';

export const { have, put } = bag(), R = core.config.RULES;
const { rooms } = data('chat'), { rewardOf, skillName } = core.talk;
export const who = (v) => ({ ...NAME, ...SHORT, M: '나', manager: '나', N: '', system: '' })[v] ?? rooms[v] ?? v;
/** {이름:은/는}과 %이름% 자리에 아는 말을 넣는다. 모르는 자리는 그대로 두고 맨 끝에 한꺼번에 채운다 */
export const txt = (s, vars = {}) => fill(String(s).replace(/%([^%]+)%/g, '{$1}'), vars).trim();
export const cut = (s, n = 34) => clip(fill(txt(s)), n);
export const strip = (s) => s.replace(/^(EP ?\d+|[A-Z]{1,2}\d*)\s*[·.]?\s+/, '');
export const task = (id) => TASK[id] ?? id;
/** 한 사람이 한 말. |나 줄바꿈이면 말풍선을 나눈다 */
export const say = (w, l) => [l].flat().flatMap((s) => String(s).split(/[|\n]/)).filter((x) => x.trim()).map((x) => [w, txt(x)]);
export const waitKo = (d) => !d ? undefined : Array.isArray(d) ? (d[0] === d[1] ? waitKo(d[0]) : `${d[0]}~${d[1]}일 뒤`) : d === 1 ? '하루 뒤' : d === 2 ? '이틀 뒤' : `${d}일 뒤`;
/** 날짜 구간(0부터, 끝은 다음 날) → 글 */
export const dayKo = (lo = 0, hi) => {
  if (hi === undefined) return lo ? `DAY ${lo + 1}부터` : '';
  if (lo % 7 === 0 && hi % 7 === 0) return hi - lo === 7 ? `${lo / 7 + 1}주차` : `${lo / 7 + 1}~${hi / 7}주차`;
  return hi - lo === 1 ? `DAY ${lo + 1}` : `DAY ${lo + 1}~${hi}`;
};

// ── 효과
const AXIS = { c: 'chemi', r: 'rapport', g: 'guard', me: 'mental', mo: 'motivation', st: 'stamina' };
const REL = { c: '호감도', r: '신뢰도', g: '경계심' }, EFF = { ...REL, me: '멘탈', mo: '의욕', st: '체력' }, some = (l) => (l.length ? l : ['그 멤버']);
/** 관계 점수 + 매니저 기술 경험. 여럿이면 한 점씩 나눈다(payTalk과 같은 규칙) */
/** 관계 점수를 고치는 자리. 답 데이터에 rel이 있으면 그 칸, 아니면 톡 보상 덮어쓰기 표. 한 사람이 축의 점수를 다 받을 때만 */
const seat = (meta, k, n) => {
  if (meta.rel[k] !== n) return undefined;
  const max = meta.trig && R.talk.shortTrig.includes(meta.trig) ? R.talk.shortReply : R.talk.pointsPerChoice;
  if (meta.inline) { const id = seatOf(meta.inline, k); return id ? { src: { id, was: n, max, rel: meta.rel, axis: k } } : undefined; }
  return meta.key ? { src: { id: `talk-rewards.json#overrides|${meta.key}|rel`, was: meta.rel, axis: k, max } } : undefined;
};
export const pay = (meta, targets) => {
  if (!meta) return [];
  const who = some(targets), got = {}, add = (m, k, v) => { (got[m] ??= {})[k] = (got[m][k] ?? 0) + v; };
  for (const k in REL) {
    const v = meta.rel?.[k]; if (!v) continue;
    if (k === 'g') add(who[0], k, v); else for (let i = 0; i < Math.abs(v); i++) add(who[i % who.length], k, Math.sign(v));
  }
  return [...Object.entries(got).flatMap(([m, o]) => Object.keys(REL).filter((k) => o[k]).map((k) => v(`${NAME[m] ?? m} ${REL[k]} ${num(o[k])}`, it(whoId(m), AXIS[k], o[k], seat(meta, k, o[k]))))),
    ...(meta.try ? [v(`${NAME[who[0]] ?? who[0]} ${skillName(meta.try)} +1`, it(whoId(who[0]), meta.try, 1))] : []),
    ...(!meta.noExp && meta.skill ? [v(`나 ${skillName(meta.skill)} 경험`, it('', meta.skill, R.talk.expPerTalk, { once: true }))] : [])];
};
/** 이 답이 주는 관계 점수(게임의 rewardOf에 그대로 묻는다) */
export const reward = (meta, targets) => pay({ ...rewardOf(meta, R), key: meta.key, trig: meta.trig, inline: meta.inline?.rel }, targets);
/** 톡 효과 열쇠. 관계 세 값은 pay가 따로 준다(rel이면 여기서 함께) */
export const eff = (e, targets, rel) => Object.entries(e ?? {}).flatMap(([k, n]) => {
  const who = some(targets).map((m) => NAME[m] ?? m), where = typeof n === 'number' && seatOf(e, k), more = where ? { src: { id: where, was: n } } : undefined;
  if (k === 'tag' || k === 'tag2') return [`${who.join(' · ')} 기억 「${String(n).replace(/_/g, ' ')}」`];
  if (k === 'trust') return [v(`대표 신임 ${num(n)}`, it('', 'boss', n, more))];
  if (k === 'combi' || k === 'crack') return [v(`둘의 ${{ combi: '콤비', crack: '크랙' }[k]} ${num(n)}`, it('two', k, n, more))];
  return EFF[k] && (rel || !REL[k]) ? who.map((m) => v(`${m} ${EFF[k]} ${num(n)}`, it(whoId(m), AXIS[k], n, REL[k] ? undefined : more))) : [];
});

// ── LINK 사건 조건
const STATES = { none: ['답하지 않고 지나감', '답함'], missed: ['전화를 못 받음', '전화를 받음'], cut: ['전화가 끊김', '전화가 안 끊김'], read: ['읽고 넘어감', '읽고 넘어가지 않음'], skip: ['그 장면이 지나가지 않고 건너뜀', '그 장면이 나옴'] };
const WORDS = {
  'feed:official': '공식 글을 올림', 'feed:rival': '라이벌이 나타남', 'song:arranged': '곡 편곡을 마침', 'song:take': '녹음한 테이크가 있음', 'songcast:T20': '공개된 곡에 안준희가 있음', 'rule:ceoPast': '설정 「대표의 과거」 켜짐',
  praise2: '두 멤버를 칭찬함', phonePractice: '통화 뒤 단체 연습을 함', changedVerse: '파트를 바꿔 녹음함', 'feedline:team_search_jaeha': '팀 글에 재하 댓글이 보임',
}, TWO = { has: '팀에 있음', joint: '합동 연습 결과 있음', vocals: '같은 주에 보컬 연습함' };
/** evs: id → { out(나가는 id), title, beats }. self = 지금 사건 */
export const linkCond = (raw, self, evs) => {
  const no = raw[0] === '!', c = no ? raw.slice(1) : raw, k = c.split(':')[0], arg = c.slice(k.length + 1), is = no ? N : T;
  if (k === 'pick') {
    const [p, vals] = arg.split('='), [a, b] = p.split('/'), ev = b ? evs[a] : self, beat = b ?? a, opts = ev.beats.find((x) => x.id === beat)?.opts ?? [], head = b ? `「${ev.title}」에서 ` : '';
    return (no ? all : any)(vals.split('|').map((v) => {
      const o = opts.find((x) => x.id === v);
      return o ? is(`${head}“${cut(o.label)}” ${no ? '안 고름' : '고름'}`, at(ev.out, v, beat)) : is(head + (STATES[v] ?? [v, v + ' 아님'])[+no], at(ev.out, null, beat));
    }));
  }
  if (k === 'done') return is(`「${evs[arg].title}」 ${no ? '아직 안 끝남' : '끝까지 봄'}`, at(evs[arg].out));
  if (k === 'seen') return is(`「${evs[arg].title}」 ${no ? '아직 시작 안 함' : '시작함'}`, at(evs[arg].out));
  if (k === 'sjrole') return is(no ? '승재에게 촬영과 편집을 안 맡김' : '승재에게 촬영과 편집을 맡김', at('SJ/seungjae_shoot_role', 'shoot'));
  if (k === 'openup') return is(`${NAME[arg]} 신뢰도와 경계심이 마음을 열 만큼 됨`);
  if (k === 'task' || k === 'tasks') { const [ids, n] = arg.split('>='); return is(`${ids.split('|').map(task).join(' · ')}${ids.includes('|') ? ' 중 하나' : ''} ${+n > 1 ? n + '번 이상 ' : ''}${no ? '안 해 봄' : '해 봄'}`); }
  const t = WORDS[c] ?? (TWO[k] && `${arg.split('+').map((m) => NAME[m]).join(' · ')} ${TWO[k]}`);
  if (!t) throw Error('조건을 못 읽음: ' + raw);
  return is(t);
};
