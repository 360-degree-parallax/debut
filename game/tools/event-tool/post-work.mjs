// 업무 갈래 둘째 묶음: 주간 활동 카드 · 주간 목표 · 업무 중 장면 · 몸이 안 좋은 날 · 요청 · 키우기 제안 · POST 제안 메일
import { also, vn, when } from './val.mjs';
import { data, core, rules, src as code } from './load.mjs';
import { NAME, IDS, SKILL, GROW, T, N, at, all, any, clip, effects, jo, num } from './names.mjs';

export default function work(c) {
  const { have, put, taskName, TK, tk, inc } = c;
  const task = Object.fromEntries(TK.map(([t]) => [t.id, t]));
  const apLabel = (t, a) => task[t].approaches.find((x) => x.id === a)?.label;
  const done = (t, a, verb = '함') => {
    if (!task[t]) throw Error('모르는 업무 ' + t);
    if (a && !apLabel(t, a)) throw Error(`모르는 방식 ${t} ${a}`);
    return T(`${jo(`「${taskName[t]}${a ? ` · ${apLabel(t, a)}` : ''}」`, '을/를')} ${verb}`, at('TASK/' + t, a));
  };
  const HAND = data('hand'), PU = data('post-ui'), DUO = data('duo-practice'), SUP = data('support'), MW = data('member-work');
  const say = (who, s) => s.split('|').flatMap((x) => x.split('\n')).filter(Boolean).map((x) => [who, x]);
  const deb = T('데뷔함');
  const pop = { mid: 40, high: 60, top: 80 };
  const popC = (g) => (g ? T(`인기 ${pop[g]} 이상`) : null);

  // ── POST 제안 메일 ─────────────────────────────────
  const OL = 'POST 제안 메일';
  const ms = Object.fromEntries(rules.weekBlocks.milestones.value.map((m) => [m.task, m.at]));
  const blockOffer = Object.values(rules.weekBlocks.offers.value.acts);
  const longDays = rules.hand.expireDays.value.chance;
  const offerId = (t) => 'OFFER/' + t;
  const offerOk = (t, verb = '수락함') => (T(`「${HAND.titles.chance[t]}」 ${verb}`, at(offerId(t), 'accept')));
  for (const c of HAND.chance) {
    const t = task[c.task], title = HAND.titles.chance[c.task], sender = PU.sender.area[t.area] ?? PU.sender.default;
    const re = (k) => ['나', PU.reply[k].replace('{제목}', title).replace('{일정}', '정한 날').replace('{날}', '기한')];
    put({ id: offerId(c.task), area: 'PULSE', lane: OL, title, kind: '메일', who: t.arity === 1 ? IDS : [],
      when: blockOffer.includes(c.task) ? '들어온 다음 주 금요일까지 답 · 40%는 한 주 더' : `들어온 날부터 ${longDays}일 안에 답`,
      cond: all(c.when?.includes('debuted') && deb, popC(c.tier), T('제안 카드로 뽑힌 날')),
      beats: [
        ...(ms[c.task] ? [{ id: 'sure', cond: T(`데뷔 전 인기가 처음 ${ms[c.task]}이 됨`), lines: [['', '이때는 이 제안이 한 번 꼭 들어온다.']] }] : []),
        { id: 'main', lines: c.reason.map((r) => [sender, r, c.reason.length > 1 ? '둘 가운데 하나' : undefined].filter((x) => x !== undefined)),
          ask: [
            { id: 'accept', label: PU.detail.accept, fx: [`「${t.name}」 일정이 잡힘`, ...(t.success?.['co.balance'] > 0 ? [also(effects({ 'co.balance': t.success['co.balance'] })[0], ' (잘되면)', 'ok')] : [])], lines: [re('accept'), [sender, PU.reply.confirm.replace('{제목}', title)]] },
            { id: 'hold', label: PU.detail.hold, fx: ['할 일에 답할 날이 적힘'], lines: [re('hold')] },
            { id: 'decline', label: PU.detail.decline, fx: ['제안이 끝남'], lines: [re('decline')] },
          ] },
        { id: 'late', kind: '알림', wait: '답할 날이 지나면', cond: N('수락도 거절도 안 함', at(offerId(c.task), 'accept')), lines: [['', HAND.lines.chanceLost.replace('{업무}', t.name)]] },
      ], src: 'game/data/hand.json' });
  }
  put({ id: 'POST/offer', area: 'PULSE', lane: OL, title: '제안 검토', kind: '메일', who: [], when: '제안 메일을 연 날',
    cond: any(HAND.chance.map((c) => (T(`「${HAND.titles.chance[c.task]}」 메일이 옴`, at(offerId(c.task)))))),
    beats: [
      { id: 'main', lines: [['메일', PU.fit.mail, '화보 촬영 메일'], ['', '일정과 돈을 보고 답한다.']],
        ask: [{ id: 'accept', label: PU.detail.accept, lines: [['', PU.confirm.sentAccept]] }, { id: 'hold', label: PU.detail.hold, lines: [['', PU.confirm.sentHold]] }, { id: 'decline', label: PU.detail.decline, lines: [['', PU.confirm.sentDecline]] }] },
      { id: 'overlap', cond: T('그날 다른 일정이 있음'), lines: [['', PU.adjust.title], ['', PU.adjust.none, '옮길 데가 없으면']], ask: [{ id: 'move', label: PU.adjust.go, lines: [['', PU.confirm.sentAccept]] }] },
      { id: 'fit', cond: T('화보 촬영 메일'), lines: [['', PU.fit.open], ['', PU.fit.noHold], ['', PU.fit.noTime, '이번 주가 꽉 차면']],
        ask: [{ id: 'empty', label: PU.fit.optEmpty, lines: [['', PU.fit.put.replace('{날}', '고른 날')]] }, { id: 'shift', label: PU.fit.optMove }, { id: 'back', label: PU.fit.back }] },
    ], src: 'game/src/core/post.ts' });

  // ── 주간 활동 카드 ────────────────────────────────
  const WB = rules.weekBlocks.text.value, CATS = core.week_blocks.BLOCK_CATS, AL = '주간 활동 카드';
  // 카드 → [업무, 방식]
  const MAP = { practice: [['train_solo', 'vocal'], ['train_solo', 'dance'], ['train_solo', 'rap'], ['train_solo', 'charm']], specialty: [['train_solo', 'vocal'], ['train_solo', 'dance'], ['train_solo', 'rap'], ['train_solo', 'charm']], lesson: [['lesson_ext']], mock: [['train_solo', 'weak']],
    joint: [['train_team4', 'free']], choreo: [['train_team4', 'order']], live: [['practice_group', 'routine']], rehearsal: [['song_rehearsal', 'order']], duo: [['train_joint']], duovideo: [['pr_fan', 'letter']], letter: [['pr_fan', 'letter']], camera: [['train_variety', 'camera']],
    photo: [['field_shoot']], studio: [['prod_session']], fanlive: [['pr_fan', 'live']], escort: [['field_escort']], adshoot: [['ad_small']], open: [['train_open', 'open']], talk: [['care_talk', 'listen']], clinic: [['care_clinic', 'together']], meal: [['rel_meal']], leave: [['care_leave', 'short']], mediate: [['rel_mediate']],
    dorm: [['rest_dorm', 'dorm']], free: [['sched_rest', 'half']], dinner: [['care_dinner', 'team']], trip: [['rest_out', 'out']] };
  const OFF = { photo: 'field_shoot', escort: 'field_escort', adshoot: 'ad_small' };
  const DESC = { duo: HAND.programNote.joint, talk: HAND.programNote.talk, clinic: SUP.programNote.clinic, meal: HAND.programNote.meal, leave: SUP.programNote.leave, mediate: DUO.ui.care.mediate, duovideo: '호흡이 가득 찬 둘이 듀엣 영상을 찍어요.', studio: '곡을 만드는 멤버는 작업실에서, 나머지는 정해 둔 연습을 해요.' };
  const LOCK = { lesson: [WB.money, WB.limit], mock: [WB.closed], rehearsal: [WB.song], duo: [DUO.lock.members, DUO.lock.sick, DUO.lock.fixed], duovideo: [DUO.lock.video], photo: [WB.offer, WB.offerUsed], escort: [WB.offer, WB.offerUsed], adshoot: [WB.offer, WB.offerUsed], studio: [MW.card.lockWeek, MW.card.lockDone], clinic: [WB.money], leave: [WB.money], dinner: [WB.money], trip: [WB.money] };
  const CONDS = { mock: T('나 지도 2단계'), rehearsal: T('데뷔곡 편곡에서 “수정안 선택” 고름', at('SONG/demo', 'revise')), duo: T('멤버 넷이 다 있음'), duovideo: T('둘이 호흡이 가득 찬 짝이 있음', at('DUET/full')), studio: any(IDS.map((m) => (T(`공백기에 ${NAME[m]} 곡을 녹음할 데가 정해짐`, at(`WORK/${m}/budget`))))), adshoot: all(deb, popC('mid')) };
  for (const a of core.week_blocks.ACTS) {
    if (a.id === 'busking') continue; // 목록에 나오지 않는 카드
    const act = 'ACT/' + a.id, off = OFF[a.id];
    put({ id: act, area: '업무', lane: AL, sub: CATS[a.cat], title: a.name, kind: '업무', who: [], when: a.id === 'open' ? 'DAY 29부터 평일' : '평일 일정 짜기', ...(a.id === 'open' ? { day: [28, null] } : {}),
      cond: all(CONDS[a.id], off && offerOk(off)),
      beats: [{ id: 'main', lines: [['', WB.desc[a.id] ?? DESC[a.id]]],
        ask: [{ id: 'put', label: '일정에 넣기', fx: [...new Set(MAP[a.id].map(([t]) => `${jo(`「${taskName[t]}」`, '을/를')} 함`)), ...(a.id === 'camera' ? [vn(`데뷔 전 성공하면 인기 ${num(rules.weekBlocks.shortformPopularity.value)}`, '', 'popularity', rules.weekBlocks.shortformPopularity.value, 'ok')] : [])] }] },
        ...(LOCK[a.id] ? [{ id: 'lock', kind: '알림', cond: N('지금 넣을 수 없음'), lines: LOCK[a.id].map((x) => ['', x]) }] : [])],
      src: 'game/src/core/week-blocks.ts' });
  }
  const placed = (id) => (T(`일정에 ${jo(`「${have.get('ACT/' + id).title}」`, '을/를')} 넣음`, at('ACT/' + id, 'put')));

  // ── 이번 주 요청 ──────────────────────────────────
  const AK = data('asks'), AR = rules.raising.asks.value, AN = { practice: '연습', vocal: '보컬 연습', dance: '댄스 연습', variety: '예능 업무', rest: '휴식', talk: '대화', meal: '같이 밥 먹기' };
  for (const side of ['ceo', 'member']) for (const k of AR.kinds.filter((x) => x.who.includes(side))) {
    const id = `ASK/${side}/${k.id}`, hit = k.tasks.flatMap((t) => (k.approaches ?? [null]).map((a) => done(t, a)));
    const n = k.need[0] === k.need[1] ? String(k.need[0]) : k.need.join('~');
    put({ id, area: '업무', lane: '이번 주 요청', title: side === 'ceo' ? `대표의 요청 · ${AN[k.id]}` : `멤버의 부탁 · ${AN[k.id]}`, kind: '알림', who: side === 'ceo' ? ['대표'] : IDS, when: '주마다 월요일 아침 하나나 둘', day: [AR.newSaveStartDay, null],
      cond: k.requires === 'debuted' ? deb : undefined,
      beats: [{ id: 'main', lines: [['', AK.labels[side][k.id].text.replace('{n}', n)]] },
        { id: 'reward', kind: '결과', wait: '다음 월요일 아침', cond: all(T(`한 주 안에 ${n}번 채움`), any(hit)), lines: [['', AK.outcome.reward[side].text], ['', `얻는 것: ${effects(AR.reward[side]).join(' · ')}`]] },
        { id: 'miss', kind: '결과', wait: '다음 월요일 아침', cond: N(`한 주 안에 ${n}번을 못 채움`), lines: [['', AK.outcome.miss[side].text], ['', `잃는 것: ${effects(AR.penalty[side]).join(' · ')}`]] }],
      src: 'game/data/asks.json' });
  }

  // ── 키우기 제안 ───────────────────────────────────
  const GR = HAND.grow, GV = rules.hand.grow.value, gDays = rules.hand.expireDays.value.grow;
  // 어느 실력이 덜 자랐는지는 게임이 정하고, 플레이어는 넣을지 말지만 고른다
  const byTask = {};
  for (const [k, [t, a]] of Object.entries(GR.taskBySkill)) (byTask[t] ??= []).push([GROW[k], a]);
  const putGrow = [{ id: 'put', label: '일정에 넣기', fx: ['그 실력에 맞는 업무를 함'] }];
  const growAfter = Object.entries(GR.taskBySkill).map(([k, [t, a]]) => ['', `${jo(`「${taskName[t]} · ${apLabel(t, a)}」`, '을/를')} 함`, `${GROW[k]} 제안일 때`]);
  const growEv = (k, cond, lines, ask, after) => put({ id: 'GROW/' + k, area: '업무', lane: '키우기 제안', title: HAND.titles.grow[k], kind: '업무', who: IDS, when: `제안 카드로 뽑힌 날부터 ${gDays}일`, cond, beats: [{ id: 'main', lines: lines.map((r) => ['', r, lines.length > 1 ? '둘 가운데 하나' : undefined].filter((x) => x !== undefined)), ask, after }], src: 'game/data/hand.json' });
  growEv('weak', T(`가장 낮은 실력이 그 실력의 팀 평균보다 ${rules.hand.when.value.weakBehind} 이상 낮음`), GR.weak, putGrow, growAfter);
  growEv('near', T(`새 유형이 되기까지 ${GV.nearGap} 이하로 남음`), GR.near, putGrow, growAfter);
  growEv('gap', T(`아직 덜 나온 실력이 ${GV.gapMin} 이상 남음`), GR.gap, putGrow, growAfter);
  growEv('pair', T(`둘의 콤비 ${GV.pairMin} 이상`), GR.pair.reason, [{ id: 'put', label: '일정에 넣기', fx: [`${jo(`「${taskName[GR.pair.task]} · ${apLabel(GR.pair.task, GR.pair.approach)}」`, '을/를')} 함`] }]);

  // ── 업무 중 장면(현장 열 장) ────────────────────────
  const sets = core.free_eight_copy.sets, SL = '업무 중 장면';
  const SETC = { F1: all(placed('duo'), T('둘이 댄스를 맞춤')), F2: done('train_team4', null, '네 명이 함'), F3: all(any(placed('letter'), done('pr_fan', 'letter')), T('승재와 준희가 같이 찍음')), F4: any(placed('fanlive'), done('pr_fan', 'live')), F5: done('song_rehearsal', null, '네 명이 함'),
    F6: done('ext_meeting', null, '네 명과 함'), F7: offerOk('field_escort'), F8: any(placed('dinner'), done('care_dinner')), F9: all(offerOk('field_shoot'), T('네 명이 다 찍음')), F10: any(placed('open'), done('train_open')) };
  const PICKC = { F31: T('촬영이 끝나기까지 10분 이상 남음'), F40: T('공식 글로 「단체 사진」을 올린 적 있음', at('PULSE/official', 'group', 'main')) };
  const NEXT = { F3: ['LINK', '표승재'], F6: ['LINK', '남도하'], F8: ['LINK', '진태건'] };
  for (const [c, p] of Object.entries(sets)) {
    const id = 'FIELD/' + c, who = IDS.filter((m) => { const s = NAME[m]; return JSON.stringify(p).includes(s); });
    put({ id, area: '업무', lane: SL, title: p.title, kind: '장면', who, when: `${p.week}주부터 8주까지 평일 · 그 일을 할 때 30% 확률`, day: [Math.max(7, (p.week - 1) * 7), 55],
      cond: all(SETC[c], T('이번 주에 이런 장면이 아직 없음')),
      beats: [{ id: 'main', lines: p.scene.split('\n').map((x) => ['', x]),
        ask: [...p.picks.map(([label, res], i) => ({ id: String(i), label, lines: res.split('\n').map((x) => ['', x]), ...(PICKC[c + i] ? { cond: PICKC[c + i] } : {}) })), { id: 'hold', label: '이번에는 보류한다.', lines: [['', '오늘은 원래 하기로 한 데까지만 했다.']] }] },
        ...p.picks.map(([label, , fol], i) => {
          if (!fol) return null;
          const dm = NEXT[c] && !(c === 'F6' && i === 0), late = dm || c === 'F6';
          return { id: 'next' + i, ...(dm ? { kind: 'LINK' } : {}), wait: late ? '다음 날부터 7일 안' : '7일 안에 같은 일을 또 하면', cond: T(`“${clip(label, 30)}” 고름`, at(id, i, 'main')), lines: dm ? say(NEXT[c][1], fol) : fol.split('\n').map((x) => ['', x]) };
        }).filter(Boolean)],
      src: 'game/src/core/free-eight-copy.ts' });
  }

  // ── 몸이 안 좋은 날 ────────────────────────────────
  const sick = data('incidents'), sd = (Array.isArray(sick) ? sick : sick.incidents).find((x) => x.id === 'sick'), op = Object.fromEntries(sd.options.map((o) => [o.id, o]));
  const TRAIN = ['train_solo', 'train_joint', 'train_team4', 'train_open', 'practice_group', 'song_rehearsal', 'lesson_ext'];
  const VAR = { T01: [['after', '오늘 찍으시는 거 저한테도 주세요|발 디디는 데서 또 걸려요', '지난번에 버텨 보자고 했을 때']], T02: [['first', '오늘 처음에 순서 정하는 거 승재한테 좀 부탁해 주세요|제가 말을 하면 자꾸 기침이 나서요', '승재도 같이 연습하고 승재는 안 아플 때']],
    T03: [['first', '오늘 거요?|저 아직 물만 마시고 있어요|아까부터 소리가 잘 안 나서요', undefined], ['after', '지난번처럼 조그맣게요?|저 오늘은 그것도 잘 안 돼요', '지난번에 버텨 보자고 했을 때'], ['again', '지난번에도 제 차례 그냥 넘어갔잖아요|오늘은 맨 뒤로 빼 주시면 안 돼요?|나오면 제가 할게요 목소리요', '지난번에 쉬거나 병원에 갔을 때']], T20: [['after', '저 오늘은 진짜 병원부터 다녀올게요|자리 바뀌면 알려 주세요', '지난번에 버텨 보자고 했을 때']] };
  const only = (ls, o) => ls.map(([w, t]) => (o ? [w, t, o] : [w, t]));
  for (const m of IDS) {
    const p = core.free_eight_copy.carePages[m], id = 'CARE/' + m, n = NAME[m], v = VAR[m] ?? [];
    const alt = (k) => v.filter(([x]) => x === k).flatMap(([, t, o]) => only(say(n, t), o));
    const ask = () => [['rest', p.rest], ['clinic', p.clinic], ['endure', p.stay]].map(([k, t]) => ({ id: k, label: op[k].label, lines: say(n, t),
      fx: k === 'clinic' ? ['둘이 병원에 감 · 남은 멤버끼리 연습', ...effects(op[k].success).map((x) => when('잘되면 ', 'ok', x))] : [...(k === 'rest' ? ['그 멤버 없이 연습'] : []), ...effects(op[k].effects)], ...(k === 'clinic' ? { cond: T(`병원비 ${(rules.support.clinic.value.cost / 10000).toLocaleString('ko-KR')}만 원과 3시간이 있음`) } : {}) }));
    const plain = (t) => t.split('\n').map((x) => ['', x]);
    const T3 = m === 'T03';
    put({ id, area: '업무', lane: '몸이 안 좋은 날', title: clip((T3 ? VAR.T03[0][1] : p.first).split('|')[0]), kind: 'LINK', who: [m], when: '2~8주 평일 · 연습을 시작할 때', day: [7, 55],
      cond: all(T(`${n.slice(1)} 체력 ${sd.t.hard} 이하`), any(TRAIN.map((t) => done(t, null, '시작함')))),
      beats: [
        { id: 'first', cond: T('처음 아픈 날'), lines: T3 ? alt('first') : [...only(say(n, p.first), alt('first').length ? '보통' : undefined), ...alt('first')], ask: ask() },
        { id: 'again', cond: T('두 번째로 아픈 날 · 14일 지난 뒤', at(id)), lines: T3 ? [...alt('again'), ...alt('after')] : [...only(say(n, p.again), '지난번에 쉬거나 병원에 갔을 때'), ...alt('after')], ask: ask() },
        { id: 'short', cond: any(T('7일 안에 다른 멤버가 아팠음'), T('14일 안에 같은 멤버가 아팠음', at(id, null, 'first')), T('같은 멤버가 벌써 두 번 말함', at(id, null, 'again')), T('이번 주에 업무 중 장면이나 아픈 날이 벌써 두 번 있었거나 그날 다른 일이 있었음')), lines: say(n, p.short), ask: ask() },
        { id: 'visit', kind: '장면', wait: '바로', cond: T(`“${op.clinic.label}” 고름`, at(id, 'clinic')), lines: [...plain(p.visit), ...plain(p.question)], ask: p.answers.map((a, i) => ({ id: 'v' + i, label: a, lines: plain(p.endings[i]) })) },
        { id: 'back', kind: '장면', wait: '7일 안 다음 연습', cond: any(['rest', 'clinic'].map((k) => (T(`처음 아픈 날 “${op[k].label}” 고름`, at(id, k, 'first'))))), lines: plain(p.back) },
        { id: 'later', kind: '장면', wait: '7일 안 다음 연습', cond: any(['rest', 'clinic'].map((k) => (T(`두 번째 날 “${op[k].label}” 고름`, at(id, k, 'again'))))), lines: plain(p.later) },
      ], src: 'game/src/core/free-eight-copy.ts' });
  }

  // ── 주간 목표 ─────────────────────────────────────
  const G = { shoot: [offerOk('field_shoot', '메일이 옴')], escort: [offerOk('field_escort', '메일이 옴')], meeting: [offerOk('ext_meeting', '메일이 옴')], 'solo-show': [deb, popC('high'), offerOk('variety_solo', '메일이 옴')], 'fan-talk': [any(offerOk('pr_fan', '메일이 옴'), T('라이브 방송을 넣을 수 있음'))], 'fan-stage': [deb, popC('mid'), offerOk('fan_meeting', '메일이 옴')],
    'big-ad': [deb, popC('high'), offerOk('ad_big', '메일이 옴')], overseas: [deb, popC('top'), offerOk('overseas_offer', '메일이 옴')], fee: [deb, offerOk('ext_fee', '메일이 옴')], ad: [deb, popC('mid'), offerOk('ad_small', '메일이 옴')],
    song: [T('데뷔 전')], rehearsal: [T('데뷔 전'), T('데뷔곡 편곡에서 “수정안 선택” 고름', at('SONG/demo', 'revise'))], concept: [T('데뷔 전'), T('나 지도 3단계')], practice: [T('데뷔 전'), T('다른 이틀을 비울 수 있음')], mediate: [T('다툰 둘이 있음')], 'group-video': [T('네 명이 다 촬영할 수 있음')], field: [T('현장이나 대외 업무가 잡힘')], rest: [T('다른 이틀을 비울 수 있음')], listen: [T('두 명과 면담할 두 칸이 있음')], meal: [T('두 명과 밥 먹을 칸이 있음')], monitor: [T('밖에 나온 활동이 있음')] };
  const conceptNeed = task.train_variety.approaches.find((a) => a.id === 'concept')?.need?.coach;
  if (conceptNeed) G.concept[1].t = `나 지도 ${conceptNeed}단계`;
  G['fan-talk'][0] = any(T(`「${HAND.titles.chance.pr_fan}」 메일이 옴`, at(offerId('pr_fan'))), T('라이브 방송을 넣을 수 있음', at('ACT/fanlive')));
  for (const k of Object.keys(G)) G[k] = G[k].filter(Boolean).map((c) => (c.from?.ans === 'accept' ? T(c.t, at(c.from.ev)) : c));
  const out = TK.filter(([t]) => ['현장', '대외'].includes(t.area)).map(([t]) => t.id);
  const END = { 'group-video': [any(done('field_shoot', null, '네 명이 마침'), T('네 명이 끝까지 나온 영상을 찍음'))], field: [any(out.map((t) => done(t, null, '마침')))], rest: [any(placed('trip'), T('옛 방식이면 숙소 휴식을 다른 이틀에 함', at('ACT/dorm', 'put')))],
    song: [any(all(done('train_solo', 'vocal', '두 명이 따로 함'), any(done('practice_group'), done('train_team4'))), done('song_rehearsal'))] };
  const ST = data('studio').weekly, WM = core.weekly_missions.missions;
  for (const m of WM) {
    const line = m.legacy != null ? ST.complete[m.legacy] : null;
    const cat = { 'group-video': 0, field: 1, rest: 2, song: 3 };
    put({ id: 'WEEK/' + m.id, area: '업무', lane: '주간 목표', sub: m.category, title: m.name, kind: '업무', who: [], when: m.legacy != null ? '2주는 꼭 · 그 뒤는 월요일에 뽑힌 주' : '월요일에 뽑힌 주', day: [m.legacy != null ? 7 : m.category === '데뷔 준비' ? 14 : 0, null],
      cond: all(G[m.id]),
      beats: [{ id: 'main', lines: [['', m.condition]], ask: [{ id: 'pick', label: '이번 주 목표로 고르기' }] },
        { id: 'done', kind: '결과', wait: '그 주 안', cond: all(END[m.id] ?? (m.id === 'joint' ? any(done('train_joint', 'order'), placed('duo')) : done(m.task, m.approach, m.distinct === 'days' ? '다른 이틀에 함' : m.distinct === 'members' ? '다른 두 명과 함' : '마침'))),
          lines: [...(line ? [['', line]] : []), ['', `목표 ${ST.finished} · ${m.gains.join(' · ')}`]] },
        { id: 'miss', kind: '결과', wait: '일요일이 지나면', cond: N('그 주 안에 못 마침'), lines: [['', `목표 ${ST.missed}`]] }],
      src: 'game/data/weekly-missions.json' });
  }

  // ── 업무가 열리는 길: 카드 · 제안 · 급한 톡 · 후속 카드에서 온 선 ───────────
  const open = {};
  const add = (t, c) => (open[t] ??= []).push(c);
  for (const [a, xs] of Object.entries(MAP)) for (const t of new Set(xs.map(([t]) => t))) add(t, placed(a));
  for (const c of HAND.chance) if (!blockOffer.includes(c.task)) add(c.task, offerOk(c.task));
  for (const [t, xs] of Object.entries(byTask)) for (const w of ['weak', 'near', 'gap']) add(t, T(`「${HAND.titles.grow[w]}」 제안을 넣음 · ${xs.map(([n]) => n).join(' · ')}일 때`, at('GROW/' + w, 'put')));
  add('train_joint', T(`「${HAND.titles.grow.pair}」 제안을 넣음`, at('GROW/pair', 'put')));
  const NEED = { stamina: '쉬게 해 달라는 톡', mental: '얘기하고 싶다는 톡', motivation: '연습이 안 된다는 톡', guard: '일정을 묻는 톡', crack: '둘 사이가 틀어졌다는 톡', opinion: '댓글을 봤냐는 대표 톡', settle: '정산을 묻는 톡' };
  for (const u of HAND.urgent) for (const w of u.id === 'opinion' ? ['ceo'] : IDS) add(u.task, T(`${w === 'ceo' ? '' : NAME[w].slice(1) + ' · '}${NEED[u.id]}을 들어줌`, at(`URGENT/${u.id}:${w}`, 'yes', 'main')));
  const FO = rules.followup.cards.value;
  for (const [k, xs] of Object.entries(FO)) for (const [ans, c] of Object.entries(xs)) if (c.task !== 'same' && ans !== 'none') add(c.task, T(`${{ public_botch: '크게 틀어진 공개 활동', joint_friction: '안 맞은 둘의 연습' }[k]} 뒤 답을 고름`, at('FOLLOW/' + k, ans)));
  add('pr_monitor', N('크게 틀어진 공개 활동 뒤 답하지 않음', at('FOLLOW/public_botch')));
  for (const [t, xs] of Object.entries(open)) { const e = have.get('TASK/' + t); if (!e) throw Error(t); e.cond = all(e.cond, any(xs)); }
  // 앨범 준비 → 쇼케이스 → 활동 무대, 평가 뒤 보충 연습, 우리가 여는 팬 행사
  const more = (t, c) => { const e = have.get('TASK/' + t); if (!e) throw Error(t); e.cond = all(e.cond, c); };
  for (const [t] of TK) if (/^act_(prep|card)/.test(t.id)) more(t.id, T('이번 컴백 제작안을 정함', at('SHOW/meeting')));
  for (const t of ['act_showcase_rehearsal', 'act_showcase']) more(t, T(`「${taskName.act_prep_shoot}」을 마침`, at('TASK/act_prep_shoot')));
  for (const t of ['act_prerec', 'act_live', 'act_fansign', 'act_variety']) more(t, T('쇼케이스를 하고 활동을 시작함', at('TASK/act_showcase')));
  have.get('TASK/train_drill').cond = any(['첫', '둘째'].map((x, i) => (T(`${x} 월말 평가가 미달 · 그날부터 ${rules.opening?.drill?.value?.days ?? 7}일`, at('EVAL/month' + (i + 1))))));
  more('fan_host', deb);
  const FANT = data('dorm').fan, WHY = data('dorm').reason, FE = rules.fanEvent, big = ['host_event', 'host_big'], FH = 'TASK/fan_host', lab = (a) => have.get(FH).beats[0].ask.find((o) => o.id === a).label, pick = (ids, w = '') => any(ids.map((a) => (T(`「${lab(a)}」 고름${w}`, at(FH, a, 'main')))));
  const CEO = { 실리: '돈을 따지는 대표', 인정: '믿음을 보는 대표', 명분: '체면을 보는 대표' }, says = (k) => Object.entries(FANT.ceo[k]).map(([w, t]) => [...t.split(/: (.*)/s).slice(0, 2), CEO[w]]), whys = Object.values(WHY).map((x) => ['', x, '까닭 셋 가운데 하나']);
  const M = FE.mood.value, tr = FE.result.value, grades = [['good', `체력과 의욕 평균 ${M.good} 이상`], ['normal', `체력과 의욕 평균 ${M.bad}~${M.good}`], ['bad', `체력과 의욕 평균 ${M.bad} 미만`]];
  const trust = { good: tr.trustGood, bad: tr.trustBad };
  have.get(FH).beats.splice(1, 9,
    { id: 'direct', cond: pick(['host_small']), lines: [['', FANT.direct]] },
    ...['approve', 'hold', 'reject'].map((k) => ({ id: k, cond: all(pick(big), T({ approve: '대표가 결재함', hold: '대표가 보류함', reject: '대표가 반려함' }[k])), lines: [...says(k), ...(k === 'approve' ? [] : whys)] })),
    { id: 'late', kind: '알림', cond: N('아직 열 수 없음'), lines: [['', FANT.gateLocked, '인기가 모자랄 때'], ['', FANT.cooling, '연 지 얼마 안 됐을 때'], ['', FANT.held, `보류된 지 ${rules.dorm.holdDays.value}일 안`], ['', FANT.noMoney, '잔고가 모자랄 때']] },
    ...grades.map(([k, t]) => ({ id: k, kind: '결과', cond: { t }, lines: [['', FANT.done[k]], ['', `팬덤 · 인기 · 의욕 ${M.mult[k]}배`], ...(trust[k] ? big.map((b) => ['', `대표 신임 ${num(trust[k][b])}`, lab(b)]) : [])] })));
  for (const o of have.get('TASK/fan_host').beats[0].ask) {
    const x = rules.fanEvent.events.value.find((y) => y.id === o.id);
    o.fx = [...effects({ 'co.balance': -x.cost, 'group.fandom': x.fandom, ...(x.popularity ? { 'group.popularity': x.popularity } : {}), 'all.motivation': x.motivation, 'all.stamina': x.stamina }), `${x.cooldown}일 뒤 다시 열 수 있음`];
    if (pop[x.gate]) o.cond = popC(x.gate);
    o.lines = [['', FANT.events[o.id].what]];
  }
  return {};
}
