// PULSE 나머지: 사진 글 · 글 검수 · 악플 · 공식 글 · 연습 영상 · 팬 이야기 · BUZZ · 기사와 소문
import { vn } from './val.mjs';
import { core, data, src as code } from './load.mjs';
import { NAME, IDS, NTH, SHORT, GROW, T, N, at, all, any, clip, effects, jo, num } from './names.mjs';

export default function feed(c) {
  const { F, have, put, line, fan, ppTitle, taskName } = c;
  const J = data('feed'), TH = data('buzz-threads'), V = F.review, TROLL = F.troll, O = F.official, SRC = 'game/data/feed.json';
  const PHASE = { p1: '첫 월말 평가 전(DAY 8부터)', p2: '첫 월말 평가 뒤 · 둘째 평가 전', p3: '둘째 평가 뒤 · 데뷔 전' };
  const tk = (id, t) => (T(t ?? `「${taskName[id]}」을 함`, at('TASK/' + id)));
  const inc = (id, t, ans) => (T(`「${t}」${ans ? '' : ' 일어남'}`, at('INC/' + id, ans)));
  /** 코드 안에만 있는 글을 원본에서 그대로 뽑는다 */
  const FT0 = code('core/feed.ts'), ST0 = code('core/first-team-stories.ts');
  const pull = (re, t = FT0) => { const m = t.match(re); if (!m) throw Error('원본에 없는 글 ' + re); return m.slice(1).map((x) => x.replace(/\\n/g, '\n')); };
  const listOf = (x) => [...x.matchAll(/'([^']*)'/g)].map((m) => m[1]);
  const TODAY = `저녁 · ${V.draftEveryDays}일마다 한 편`;

  // ── 게시 전 검수 ─────────────────────────────
  const SR = data('review-sources'), src = Object.fromEntries(SR.map((s) => [s.id, s]));
  const REV = '글 검수', memo = (id) => [['확인할 메모', `${src[id].title} · ${src[id].from} · ${src[id].memo}`]];
  const okFx = [vn(`글쓴이 신뢰도 ${num(V.okRapport)}`, 'each', 'rapport', V.okRapport), vn(`글쓴이 호감도 ${num(V.okChemi)}`, 'each', 'chemi', V.okChemi)];
  const riskFx = [...okFx, vn(`그룹 여론 ${num(V.riskyOpinion)}`, '', 'opinion', V.riskyOpinion), vn(`글쓴이 멘탈 ${num(V.riskyMental)}`, 'each', 'mental', V.riskyMental)];
  const blockFx = [vn(`글쓴이 경계심 ${num(V.blockGuard)}(최근 ${V.censorWindow}일 안에 막은 글마다 ${num(V.blockGuardPerRecent)} 더)`, 'each', 'guard', V.blockGuard), vn(`글쓴이 의욕 ${num(V.blockMotivation)}`, 'each', 'motivation', V.blockMotivation), vn(`${V.censorWindow}일 안 ${V.censorBlocks}번째면 그룹 여론 ${num(V.censorOpinion)}`, '', 'opinion', V.censorOpinion, 'if')];
  const UI = data('pulse-ui'), RV = UI.review, TR = UI.troll, OK = { id: 'ok', label: RV.asIs, fx: okFx }, BLOCK = { id: 'block', label: RV.block, fx: blockFx }, STOP = { ...BLOCK, lines: [['', '글이 올라가지 않는다.']] };
  const fixFx = (e) => [vn(`${src[e]?.member ? NAME[src[e].member] : '글쓴이'} 신뢰도 ${num(V.fixRapport)}`, src[e]?.member ?? 'each', 'rapport', V.fixRapport), vn(`그룹 인기 ${num(V.fixPopularity)}`, '', 'popularity', V.fixPopularity)];
  put({ id: 'POST/check', area: 'PULSE', lane: REV, sub: '검수 방법', title: '게시 전 검수', kind: '메일', when: `${TODAY} · 멤버 글이 메일로 옴`, who: IDS,
    beats: [{ id: 'main', lines: [['', '멤버가 PULSE에 올릴 글을 먼저 보내 온다.'], ['', RV.hint], ...SR.flatMap((s) => [['메모', `${s.title} · ${s.from} · ${s.memo}`], ...s.quote.map((q) => [s.from, q, `「${s.title}」 메모의 원문`])])],
      ask: [{ ...OK, fx: [...okFx, '문제가 있는 글이면 여론과 멘탈이 떨어짐'] }, { id: 'fix', label: RV.post, fx: [vn(`부탁한 멤버나 글쓴이 신뢰도 ${num(V.fixRapport)}`, 'each', 'rapport', V.fixRapport), vn(`그룹 인기 ${num(V.fixPopularity)}`, '', 'popularity', V.fixPopularity)] }, BLOCK] },
      { id: 'said-ok', kind: '결과', cond: any(T('문제없는 글을 그대로 올림', at('POST/check', 'ok', 'main')), T('고쳐서 올림', at('POST/check', 'fix', 'main'))), lines: J.comments.member.flatMap((p, i) => p.map((x) => ['댓글', x, `여섯 묶음 가운데 ${i + 1}번째`])) },
      { id: 'said-risky', kind: '결과', cond: any(T('문제가 있는 글을 그대로 올림', at('POST/check', 'ok', 'main')), N('답하지 않아 원문이 그대로 올라감', at('POST/check', null, 'late'))), lines: J.comments.risky.flatMap((p, i) => p.map((x) => ['댓글', x, `세 묶음 가운데 ${i + 1}번째`])) },
      { id: 'streak', cond: T(`${V.streakPhotos}번 이어서 잘 처리함`), lines: [['', UI.result.streak], ['', '새 사진을 받는다.']] },
      { id: 'late', cond: T('그날 밤까지 답하지 않음'), lines: [['', RV.late], ['', `문제가 있는 글이면 그룹 여론 ${num(V.riskyOpinion * V.autoOpinionMult)} · 글쓴이 멘탈 ${num(V.riskyMental)}`]] }], src: 'game/src/core/wordReview.ts' });
  const picked = T('오늘 검수할 글로 뽑힘', at('POST/check'));
  const lunch = Object.fromEntries(IDS.map((m) => [m, core.first_team_stories.$lunch[m]]));
  J.drafts.forEach((d, i) => {
    const secret = d.topic === 'word:2', risky = d.risky;
    const cond = all(picked, PHASE[d.phase] && T(PHASE[d.phase]), d.partner && T(`${jo(NAME[d.partner], '이/가')} 팀에 있음`), d.evidence === 'sleep' && T('안준희가 팀에 있음'));
    const beats = [{ id: 'main', lines: [['멤버', `PULSE에 올려도 될까요? 「${d.text}」`], ...(d.evidence ? memo(d.evidence) : []), ...(d.why ? [['', `문제가 되는 까닭 · ${d.why}`]] : []), ...(secret ? [['', RV.privatePhoto]] : [])],
      ask: [...(secret ? [] : [{ ...OK, fx: risky ? riskFx : okFx, lines: [['멤버', d.text]] }]),
        ...(d.risky ? [{ id: 'fix', label: RV.post, fx: fixFx(d.evidence), lines: [['멤버', d.fixed], ...(secret ? [['', '사진 · ' + RV.publicPhoto]] : [])] }] : []),
        STOP], after: secret ? [['', RV.latePrivate]] : undefined }];
    if (i === 1) for (const m of IDS) beats.push({ id: 'lunch-' + m, cond: T(`첫 두 달 · ${NAME[m]}의 점심 글`), lines: [[NAME[m], lunch[m].text]], ask: [{ ...OK, lines: [[NAME[m], lunch[m].text], ['댓글', lunch[m].comment]] }, STOP] });
    if (d.member) for (const b of beats) { b.lines = b.lines.map((l) => (l[0] === '멤버' ? [NAME[d.member], ...l.slice(1)] : l)); for (const a of b.ask ?? []) a.lines = a.lines?.map((l) => (l[0] === '멤버' ? [NAME[d.member], ...l.slice(1)] : l)); }
    put({ id: `DRAFT/${i}`, area: 'PULSE', lane: REV, sub: d.member ? `${NAME[d.member]} 글` : '누구나 쓰는 글', title: clip(d.text), kind: '메일', when: d.phase && d.phase !== 'any' ? PHASE[d.phase] : TODAY, who: d.member ? [d.member] : IDS, cond, beats, src: SRC });
  });
  // 사진 글: 검수 차례 가운데 열 번에 한 번, 정해 둔 사진으로 올라옴
  const cuts = data('pulse-photos').cuts;
  const bible = Object.fromEntries(J.bible.map((b) => [b.id.slice(9), b]));
  const CUT = { S02: 'S02', T03: 'T03', J01: 'J01' };
  for (const [k, id] of Object.entries(CUT)) {
    const b = bible[k], cut = cuts.find((x) => x.id.endsWith(k)); if (!cut) throw Error('사진이 없음 ' + k);
    if (have.has('PP/' + id)) continue;
    put({ id: 'PP/' + id, area: 'PULSE', lane: REV, sub: '사진 글', title: clip(b.text), kind: '메일', when: `멤버 글 ${F.photoInterval}편에 한 번`, who: [b.member], cond: all(picked, T('첫 소개 글을 올린 뒤(5주 금요일부터)')),
      beats: [{ id: 'main', lines: [[NAME[b.member], b.text], ['', b.media]], ask: [{ ...OK, lines: [[NAME[b.member], b.text], ...(b.comments ?? []).map((x) => ['댓글', x])] }, STOP] }], src: SRC });
  }
  put({ id: 'PP/J02', area: 'PULSE', lane: REV, sub: '사진 글', title: bible.J02.text, kind: 'PULSE', when: `앞 글이 올라온 ${bible.J02.delay}분 뒤`, who: ['T20'], cond: T(`「${clip(bible.J01.text)}」 그대로 올림 · “앙증맞다” 댓글이 달림`, at('PP/J01', 'ok')), beats: [{ id: 'main', lines: [['안준희', bible.J02.text]] }], src: SRC });

  // ── 악플과 소문 대응 ───────────────────────────
  J.trolls.forEach((t, i) => put({ id: `TROLL/${i}`, area: 'PULSE', lane: REV, sub: '악플과 소문 대응', title: clip(t.text), kind: '메일', when: `DAY ${TROLL.startDay + 1}부터 · ${TROLL.everyDays}일마다 하나`, who: IDS,
    cond: { any: [T(`그룹 여론 ${TROLL.opinionBelow} 미만`), T(`그룹 인기 ${TROLL.popularityAtLeast} 이상`)] },
    beats: [{ id: 'main', lines: [['알림', `[모니터링] ${t.text}`]], ask: [
      { id: 'ignore', label: '무시한다', fx: t.rumor ? [vn(`그룹 여론 ${num(TROLL.ignoreOpinion)}`, '', 'opinion', TROLL.ignoreOpinion)] : [], lines: [['', TR.desc.ignore]] },
      { id: 'notice', label: '공지를 낸다', fx: [vn(`그룹 여론 ${num(TROLL.noticeOpinion)}`, '', 'opinion', TROLL.noticeOpinion)], lines: [['', TR.desc.notice]] },
      { id: 'legal', label: '법적 대응한다', fx: [vn(`회사 잔고 ${num(-TROLL.legalCost)}원`, '', 'cash', -TROLL.legalCost / 1e4), vn(`그룹 여론 ${num(TROLL.legalOpinion)}`, '', 'opinion', TROLL.legalOpinion)], cond: T(`잔고 ${TROLL.legalCost.toLocaleString('ko-KR')}원 이상`) }] },
    { id: 'tell', lines: [['', TR.askTell.replace('{name', '{이름')]], ask: [{ id: 'yes', label: TR.yes, fx: [vn(`그 멤버 멘탈 ${num(TROLL.tellMental)}(법적 대응이면 ${num(TROLL.tellMental + TROLL.legalMental)})`, 'each', 'mental', TROLL.tellMental), vn(`그 멤버 신뢰도 ${num(TROLL.tellRapport)}`, 'each', 'rapport', TROLL.tellRapport)], lines: [['', TR.desc.yes]] }, { id: 'no', label: TR.no, lines: [['', TR.desc.no]] }] },
    { id: 'found', wait: `공지나 법적 대응이면 다음 날 밤 · 무시했으면 ${TROLL.findAfterDays}일 뒤 밤`, kind: '결과', cond: T('“알리지 않는다” 고름', at(`TROLL/${i}`, 'no', 'tell')), lines: [['', '{이름:이/가} 매니저가 알면서 말하지 않은 악플을 직접 봤다'], ['', `그 멤버 멘탈 ${num(TROLL.foundMental)} · 그 멤버 경계심 ${num(TROLL.foundGuard)}`]] }], src: SRC }));
  const trolls = (ans, beat, t) => any(J.trolls.map((_, i) => ({ t, from: at(`TROLL/${i}`, ans, beat) })));

  // ── 팀 공식: 하루 한 번 고르는 공식 글 ───────────────
  const OFF = '팀 공식', TM = F.times, TN = F.tone, DAILY = '하루 한 번 고르는 공식 글', G = '{그룹} 공식';
  const film = Object.fromEntries(['full', 'close'].map((v) => [v, data('fan-watch').segments[0].versions[v]]));
  const four = T('이번 주에 네 명 합동 촬영을 마침 · 데뷔 뒤', at('TASK/field_shoot'));
  const spot = { T01: '작업실', T02: '운동 후', T03: '창가', T20: '손하트' };
  const tone = (k) => (T(`말투 「${TN[k].label}」 고름`, at('PULSE/official', k, 'tone')));
  const tired = T(`사진 속 멤버 가운데 체력이나 멘탈이 ${F.tired.stamina} 미만인 사람이 있음`);
  const cm = (k) => J.comments[k].flatMap((p) => p.map((x) => ['댓글', x]));
  put({ id: 'PULSE/official', area: 'PULSE', lane: OFF, sub: DAILY, title: '공식 글 쓰기', kind: 'PULSE', when: '첫 주말이 지난 뒤 · 하루 한 번', who: IDS, beats: [
    { id: 'main', lines: [['', '공식 계정에 올릴 사진을 고른다.']], ask: [{ id: 'group', label: J.photos.group }, ...IDS.map((m) => ({ id: 'm:' + m, label: `${NAME[m]} · ${spot[m]}`, lines: [['', `${NAME[m]} — {업무} 끝나고 한 장`, '오늘 그 멤버가 업무를 했으면']] })),
      { id: 'clip', label: '단체 비하인드 영상', cond: T('오늘 합동 연습을 함', at('PULSE/clip')) }, ...['full', 'close'].map((v) => ({ id: 'film:' + v, label: film[v].label, cond: four }))] },
    { id: 'tone', lines: [['', '글의 말투를 고른다.']], ask: ['bright', 'plain', 'update'].map((k) => ({ id: k, label: TN[k].label, fx: [`좋아요 ${TN[k].mult}배`], lines: J.official[k].map((x) => [G, x]) })) },
    { id: 'time', lines: [['', '올릴 시각을 고른다.']], ask: Object.entries(TM).map(([k, t]) => ({ id: k, label: t.label, fx: [`좋아요 ${t.mult}배`] })) },
    { id: 'good', kind: '결과', cond: { any: [T('사진 속 멤버가 지쳐 보이지 않음'), tone('plain')] }, lines: cm('good'), after: [['', `그룹 팬덤 ${num(O.good.fandom)} · 그룹 인기 ${num(O.good.popularity)}`]] },
    { id: 'tired', kind: '결과', cond: all(tired, tone('bright')), lines: cm('tired'), after: [['', `그룹 여론 ${num(O.tiredBright.opinion)}`]] },
    { id: 'honest', kind: '결과', cond: all(tired, tone('update')), lines: cm('honest'), after: [['', `그룹 여론 ${num(O.tiredUpdate.opinion)}`]] }], src: SRC });
  const offBeat = (b, t) => ({ t, from: at('PULSE/official', null, b) });
  // 저절로 올라오는 공식 글
  const AUTO = '일정에 맞춰 올라오는 공식 글', CON = data('concepts').meeting, SONG = data('songs').ui.pulse;
  const debuted = T('데뷔함');
  const BAND = { low: '콘셉트가 팀과 잘 안 맞음', mid: '콘셉트가 팀과 웬만큼 맞음', high: '콘셉트가 팀과 잘 맞음' };
  put({ id: 'OFFICIAL/concept', area: 'PULSE', lane: OFF, sub: AUTO, title: '콘셉트 티저 사진', kind: 'PULSE', when: '앨범 콘셉트를 정한 날', who: IDS, cond: T('앨범 콘셉트를 정함', at('SHOW/meeting')),
    beats: ['low', 'mid', 'high'].map((b) => ({ id: b, cond: T(BAND[b], at('SHOW/meeting')), lines: [[G, CON.teaser], ...CON.teaserLines[b].map((x) => ['댓글', x]), ['댓글', CON.teaserRepeat, '지난 앨범과 같은 콘셉트일 때 마지막 댓글 대신'], ['BUZZ', CON.buzz[b]]] })), src: 'game/data/concepts.json' });
  const AIM = data('album-aim');
  const STEP = [['concept_photo', '콘셉트 포토'], ['tracklist', '트랙리스트'], ['teaser', '영상 티저'], ['mv', '뮤직비디오']];
  STEP.forEach(([k, t], i) => put({ id: 'OFFICIAL/' + k, area: 'PULSE', lane: OFF, sub: AUTO, title: t + ' 공개', kind: 'PULSE', when: '앨범 공개 일정에 정한 날', who: IDS, cond: all(T('앨범 공개 일정이 그날에 이름', at('ALBUM/teaser')), i ? T(`「${STEP[i - 1][1]} 공개」 올라온 뒤`, at('OFFICIAL/' + STEP[i - 1][0])) : null, k === 'mv' && T('뮤직비디오를 따로 공개하기로 함', at('ALBUM/teaser'))),
    beats: [{ id: 'main', lines: [[G, `{그룹} · {앨범} · ${t} 공개 · ${k === 'tracklist' ? '{곡 목록} · ' : ''}발매 DAY {날짜}`], ...(k === 'tracklist' ? [[G, '{그룹} · {앨범} · 트랙리스트 · 영상 티저 공개 · {곡 목록} · 발매 DAY {날짜}', '발매까지 하루 이하 남았을 때 영상 티저와 함께']] : []), ...(k === 'concept_photo' ? [['', `사진 · ${pull(/TEASER_PHOTO = '([^']+)'/)[0]}`]] : []), ...(k === 'teaser' ? ['first', 'pair', 'four'].map((w) => [G, `{그룹} · {앨범} · ${t} 공개 · ${AIM.short[w]} · 발매 DAY {날짜}`, `「${AIM.teaser[w]}」 장면을 담았을 때`]) : [])] }], src: 'game/src/core/feed.ts' }));
  put({ id: 'OFFICIAL/debut-song', area: 'PULSE', lane: OFF, sub: AUTO, title: '데뷔곡 공개', kind: 'PULSE', when: '첫 앨범 활동을 시작한 날', who: IDS, cond: T('데뷔곡 녹음을 마치고 첫 앨범 활동을 시작함', at('SONG/release')),
    beats: [{ id: 'main', lines: [[G, SONG.official.post], ['', `사진 · ${SONG.official.photo}`], ...SONG.official.lines.map((x) => ['댓글', x])] },
      ...[['landed', '노래가 팬들에게 잘 닿음'], ['shaky', '무대가 흔들림']].map(([k, t]) => ({ id: k, cond: { t }, lines: SONG[k].flatMap((p) => [['팬', p.post], ['', `사진 · ${p.photo}`], ...p.lines.map((x) => ['댓글', x])]) }))], src: 'game/data/songs.json' });
  const RESCUE = Object.fromEntries([...code('core/shows.ts').matchAll(/(cancel|invite|discount):'([^']+)'/g)].map((m) => [m[1], m[2]]));
  if (Object.keys(RESCUE).length !== 3) throw Error('공연 대책 글');
  const SHOW = (t) => ['콘서트', '팬미팅'].map((k) => [G, `{그룹} · ${k} · DAY {날짜} · ${t}`, k + '일 때']);
  put({ id: 'OFFICIAL/show', area: 'PULSE', lane: OFF, sub: AUTO, title: '콘서트와 팬미팅 예매 알림', kind: 'PULSE', when: '공연 예약을 확정한 날', who: IDS, cond: T('콘서트나 팬미팅을 예약함', at('SHOW/plan')),
    beats: [{ id: 'main', cond: T('남은 자리가 있음'), lines: SHOW('예매 오픈') }, { id: 'sold', cond: T('예약하자마자 자리가 다 참'), lines: SHOW('전석 매진') },
      { id: 'fan', cond: T('예매가 열렸고 마음이 깊은 팬 계정이 있음'), lines: ['콘서트', '팬미팅'].map((k) => ['팬', `{그룹} · ${k} · DAY {날짜} · D−{남은 날}`, k + '일 때']).concat(J.comments.fan.flat().map((x) => ['댓글', x])) },
      ...Object.entries(RESCUE).map(([k, t]) => ({ id: k, cond: T(`예매가 저조할 때 “${{ discount: '할인', invite: '초대권', cancel: '공연 취소' }[k]}” 고름`, at('SHOW/rescue', k)), lines: SHOW(t) }))], src: 'game/src/core/feed.ts' });
  const cmg = cm('good'), gain = [['', `그룹 팬덤 ${num(O.good.fandom * F.article.mult)} · 그룹 인기 ${num(O.good.popularity * F.article.mult)}`]];
  put({ id: 'OFFICIAL/article', area: 'PULSE', lane: OFF, sub: AUTO, title: '첫 기사 사진', kind: 'PULSE', when: '첫 기사에 쓸 사진을 고른 바로 뒤', who: IDS, cond: T('첫 앨범 쇼케이스를 마치고 기사 사진을 고름', at('TASK/act_showcase')),
    beats: [['bright', '쇼케이스 무대가 잘됨 이상'], ['update', '쇼케이스 무대가 아쉬움 이하']].map(([k, t]) => ({ id: k, cond: { t }, lines: [...J.official[k].map((x) => [G, x, J.official[k].length > 1 ? `${J.official[k].length}가지 가운데 하나` : undefined].filter((y) => y !== undefined)), ...cmg], after: gain })), src: 'game/src/core/feed.ts' });
  const [ENDP] = pull(/endingPhoto='([^']+)'/), [ENDT] = pull(/photo:endingPhoto,\s*text:'([^']+)'/), [ENDB, ENDX] = pull(/'밈','(태건이 엔딩[^']+DAY )'[\s\S]*?b\.excerpt=(\[[^\]]+\])/);
  put({ id: 'OFFICIAL/ending', area: 'PULSE', lane: OFF, sub: AUTO, title: '태건 엔딩 연습 영상', kind: 'PULSE', when: '음악방송 활동 중 · 직접 올리는 날', who: ['T02'], cond: all(T('「방송 엔딩 준비」에서 태건 개인 영상 촬영을 마침', at('SHOW/ending', null, 'solo-ok')), N('그날 공식 글을 아직 안 올림')), beats: [{ id: 'main', lines: [[G, ENDT], ['', ENDP], ['BUZZ', ENDB + '{날짜}'], ...listOf(ENDX).map((x) => ['BUZZ', x])] }], src: 'game/src/core/feed.ts' });
  // 태도 논란 기사에 입장을 밝힘(첫 두 달): 기사 내용에 맞춘 글이 공식 계정에 올라감
  const ST = [...ST0.matchAll(/title:'([^']+)',\s*body:'[^']*',\s*check:'[^']*',\s*statement:'([^']+)'/g)].map((m) => [m[1], m[2]]);
  if (ST.length !== 2) throw Error('입장문 글');
  put({ id: 'OFFICIAL/statement', area: 'PULSE', lane: OFF, sub: AUTO, title: '태도 논란 기사에 낸 입장', kind: 'PULSE', when: '첫 두 달 · 답한 바로 뒤', day: [7, 55], who: [], cond: T('연습생 시절 태도 논란 기사에 “밝힌다” 고름', at('INC/opinion_drop', 'reveal')),
    beats: ST.map(([t, x], i) => ({ id: i ? 'false' : 'true', cond: T(`기사 「${t}」 · ${i ? '사실이 아닌' : '사실인'} 때`), lines: [[G, x]] })), src: 'game/src/core/first-team-stories.ts' });
  // 팀 반응 글
  const TEAM = '공개 연습을 본 팬';
  const okd = (id) => (T(`「${taskName[id]}」 잘됨`, at('TASK/' + id)));
  put({ id: 'FANPOST/open-class', area: 'PULSE', lane: '첫 두 달 팬 글', sub: TEAM, title: '공개 연습 끝나고 버스 놓친 팬', kind: 'PULSE', when: '첫 두 달 · 처음 한 번', day: [7, 55], who: [], cond: any(okd('train_open')), beats: [{ id: 'main', lines: [['팬', '공개 연습 끝나고 나오면서 앞자리 분이랑 얘기하다가 버스 놓쳤어요. 혹시 여기 계시면 저 다음 거 탔어요!! 아까 자꾸 미안하다고 하셔서'], ['댓글', '저예요ㅠㅠ 저도 집에 가는 길이에요'], ['댓글', '아까 보여주신 거 날짜가 언제라고 하셨죠? 메모해 둔다는 게']] }], src: 'game/src/core/feed.ts' });
  put({ id: 'FANPOST/team', area: 'PULSE', lane: '팬 이야기', sub: '팀 소식을 본 팬', title: '합동 연습 사진을 본 팬', kind: 'PULSE', when: '첫 두 달이 지난 뒤 · 하루 한 번', who: ['T03'], cond: any(okd('train_team4'), okd('train_open')), beats: [{ id: 'main', lines: [['팬', J.team.post], ['', J.team.photo], ...J.team.lines.map((x) => ['댓글', x])] }], src: SRC });
  const BD = data('bonds').birthday ?? {};
  put({ id: 'FANPOST/birthday', area: 'PULSE', lane: '팬 이야기', sub: '팀 소식을 본 팬', title: '팬들이 연 생일 카페', kind: 'PULSE', when: '데뷔 뒤 멤버 생일 아침', who: IDS, cond: all(debuted, inc('birthday', '생일')), beats: [{ id: 'main', lines: [...[].concat(BD.fanPost).map((x) => ['팬', x]), ['', `사진 · ${BD.fanPhoto}`], ...J.comments.fan.flat().map((x) => ['댓글', x])] }], src: 'game/data/bonds.json' });
  const FN = data('meeting-room').fandom;
  put({ id: 'FANPOST/fandom-name', area: 'PULSE', lane: '팬 이야기', sub: '팀 소식을 본 팬', title: '팬덤 이름이 생긴 날', kind: 'PULSE', when: '팬덤 이름을 정한 바로 뒤', who: [], cond: T('팬덤 이름을 정함'), beats: [{ id: 'main', lines: [...FN.replies.map((x) => ['팬', x])] }], src: 'game/data/meeting-room.json' });
  // 떠난 멤버 근황
  const AL = data('alumni'), PATH = { ...AL.path, rivalGroup: '라이벌 그룹으로 데뷔', rivalRank: '라이벌 그룹이 순위에 오름' };
  const alT = (p, n) => (p === 'rivalRank' ? PATH[p] : `${PATH[p]} · ${NTH[n]}`);
  for (const [p, st] of Object.entries(AL.news)) (Array.isArray(st[0]) ? st : [st]).forEach((rows, n) => put({ id: `ALUMNI/${p}/${n}`, area: 'PULSE', lane: '기사와 소문', sub: '떠난 멤버 소식', title: alT(p, n), kind: '알림', when: n ? '앞 소식 60~120일 뒤' : p === 'rivalRank' ? '앞 소식 60~120일 뒤' : '떠난 지 30~60일 뒤', who: [],
    cond: n ? T(`「${alT(p, n - 1)}」 나온 뒤`, at(`ALUMNI/${p}/${n - 1}`)) : p === 'rivalRank' ? all(T(`「${alT('rivalGroup', 0)}」 나온 뒤`, at('ALUMNI/rivalGroup/0')), T('7일 안에 그 그룹이 음악방송 순위 위쪽에 오름')) : p === 'rivalGroup' ? all(T(`떠난 사람이 간 길 · ${PATH.rival}`), T('그 사람이 들어간 라이벌 그룹이 데뷔함')) : all(T('탈퇴했거나 데뷔조에서 빠졌거나 놓친 사람이 있음', at('LIFE/exit')), T(`그 사람이 간 길 · ${PATH[p]}`)),
    beats: rows.map((r, i) => ({ id: String(i), lines: [['기사', r.press], ...(r.pulse ? [['팬', r.pulse]] : []), ...(r.photo ? [['', `사진 · ${r.photo}`]] : []), ...(r.pulse ? (AL.comments[p] ?? AL.comments.rival)[0].map((x) => ['댓글', x]) : []), ...(r.buzz ? [['BUZZ', r.buzz.title]] : [])], ...(rows.length > 1 ? { cond: T(`같은 단계 소식 ${rows.length}가지 가운데 하나`) } : {}) })), src: 'game/data/alumni.json' }));

  // ── 연습 · 라이브 영상(첫 두 달) ─────────────────────
  const E8 = core.free_eight, C8 = core.free_eight_copy.cuts, FILM = '첫 두 달 연습 영상', W2 = [7, 55];
  const TKN = Object.fromEntries(c.TK.map(([t]) => [t.id, t])), CAM = core.week_blocks.ACTS.find((a) => a.id === 'camera').name;
  const by = (t, ap, w = '잘 마침') => (T(`「${taskName[t]}${ap ? ' · ' + TKN[t].approaches.find((x) => x.id === ap).label : ''}」 ${w}`, at('TASK/' + t, ap)));
  const short = T(`일정에 넣은 「${CAM}」을 잘 마침`, at('ACT/camera', 'put')), song = [by('practice_group'), by('song_rehearsal'), by('train_solo', 'vocal')];
  const tasksOf = { G1: [by('pr_fan', 'letter'), short], G2: song, G3: [by('pr_fan', 'letter'), short, ...song], G4: [by('train_open')] };
  const [PICK] = pull(/card\.text\+='\\n(PULSE에서[^']+)'/, code('core/day.ts')), pickLine = ['', PICK];
  const post = [{ id: 'post', label: '공식 계정에 올리기 · 1회' }, { id: 'keep', label: '보관만 하기' }];
  const said = (l) => line(l, '댓글');
  const incOpt = (id) => data('incidents').incidents?.find((x) => x.id === id) ?? Object.values(data('incidents')).flat().find((x) => x?.id === id);
  const [MG, AH, AT] = pull(/i\.chosen==='skip'\?'([^']+)':'([^']+)'\+cut\.tape\.slice\(0,5\)\+'([^']+)'/);
  for (const [k, cut] of Object.entries(C8)) {
    const live = k[0] === 'L', id = `CLIP/${k}`;
    const t = { code: k, key: k, day: 7 };
    put({ id, area: 'PULSE', lane: OFF, sub: FILM, title: cut.title, kind: 'PULSE', when: live ? 'DAY 8~56 · 라이브 방송을 마친 바로 뒤' : 'DAY 8~56 · 찍은 영상을 고르는 날', day: W2, who: [cut.who],
      cond: all(live ? by('pr_fan', 'live', '마침') : any(tasksOf[k]), live && T(`${NAME[cut.who]} 소통 35 미만`), ['G3', 'L2'].includes(k) && T('네 명이 모두 있음')),
      beats: [{ id: 'post', lines: [...(live ? [] : [pickLine]), [live ? `${G} · 라이브 다시 보기` : '찍은 영상', E8.takeText(t)], ...cut.fans.map(said)], ask: live ? undefined : post }], src: 'game/src/core/free-eight-copy.ts' });
    // 그 영상이 기사 · 화제로 번짐
    const base = incOpt(live ? 'live_slip' : 'good_review');
    const result = { share: [['나', cut.moment], ...cut.room.split('|').map((x) => [NAME[cut.who], x])], praise: cut.direct.split('|').map((x) => [NAME[cut.who], x]), use: [['', '다음 촬영 메모에 적었다.'], ['', cut.next]], reveal: [[G, cut.next]], wait: [['', '다시 보기 주소를 복사해 두었다.'], ['댓글', AH + cut.tape.slice(0, 5) + AT, '5분쯤 뒤 그 글에']], cover: [['', '매체에 연락했다. 인용한 사람들 글은 아직 남아 있었다.']], skip: [['', k === 'G3' ? '모과가 두 사람 이름을 바꿔 적었다.' : '기사를 닫았다.'], ...(k === 'G3' ? [[...said(MG), '5분쯤 뒤 그 글에']] : [])] };
    have.get(id).beats.push({ id: 'news', kind: '알림', wait: live ? '다음 날 낮 12시 전' : '올린 지 6시간~이틀 사이',
      cond: all(live ? T('라이브가 나감', at(id, null, 'post')) : T('공식 계정에 올림', at(id, 'post', 'post')), !live && T('그룹 인기 6 이상')), lines: [['기사', `${live ? '라이브 다시 보기' : '공식 영상'} · ${NAME[cut.who]} · ${cut.title}`], ['', cut.moment]], ask: base.options.map((o) => ({ id: o.id, label: o.label, fx: effects(o.success ?? o.effects ?? {}, NAME[cut.who]), lines: result[o.id] })) });
  }
  const EX = { G1: 0, G2: 1, G3: 2, G4: 3 };
  for (const k of Object.keys(EX)) {
    const text = E8.takeText({ code: 'bonus' + k, extra: k, key: k, day: 7 });
    if (text) put({ id: `CLIP/bonus-${k}`, area: 'PULSE', lane: OFF, sub: FILM, title: clip(text), kind: 'PULSE', when: '메모에 적은 지 7일 안에 다시 찍은 날', day: W2, who: [C8[k].who], cond: T(`「${C8[k].title}」 화제를 다음 콘텐츠에 살림`, at(`CLIP/${k}`, 'use', 'news')), beats: [{ id: 'post', lines: [pickLine, ['찍은 영상', text]], ask: [{ ...post[0], fx: ['그룹 인기 +1.5', '그룹 팬덤 +0.5', '그룹 여론 +1.5', `${NAME[C8[k].who]} 장악 +0.5`, `${NAME[C8[k].who]} 의욕 +3`] }, post[1]] }], src: 'game/src/core/free-eight.ts' });
  }
  const F3 = core.free_eight_copy.sets.F3;
  for (const [code, i] of [['fridge', 0], ['retake', 1]]) {
    const t = { code, key: code, day: 7 }, text = E8.takeText(t);
    put({ id: 'CLIP/' + code, area: 'PULSE', lane: OFF, sub: FILM, title: clip(text.split('\n')[0].replace(/[〈〉]/g, ''), 30), kind: 'PULSE', when: '휴게실에서 찍은 날', day: W2, who: ['T01', 'T20'], cond: T(`「${F3.title}」 답: “${F3.picks[i][0]}”`, at('FIELD/F3', i)), beats: [{ id: 'post', lines: [pickLine, ['찍은 영상', text], ...E8.takeLines(t).map(said)], ask: post }], src: 'game/src/core/free-eight.ts' });
  }
  const pairName = (p) => p.split('|').map((m) => NAME[m]).join(' · ');
  const asked = (who) => any(T(`${who} 영상 부탁에 “회사에 그대로 올린다” 고름`, at('INC/duo_request', 'pass_up')), all(T(`${who} 영상 부탁에 “내가 기획해서 올린다” 고름`, at('INC/duo_request', 'plan')), T('기획이 통과함')));
  const told = '다음 업무를 마친 뒤 LINK로', film2 = T('그날 둘의 영상 촬영이 잘됨'), sayL = (who, t) => t.split('\n').map((l) => [NAME[who], l, told]);
  for (const [p, x] of Object.entries(core.first_team_stories.pitches)) put({ ...(p === 'T01|T03' ? { old: true } : {}), id: 'CLIP/' + p.replace('|', '-'), area: 'PULSE', lane: OFF, sub: '둘이 찍은 영상', title: clip(x.caption.split('\n')[0].replace(/^.*〈|〉.*$/g, '')) + ` · ${pairName(p)}`, kind: 'PULSE', when: '둘이 찍기로 한 날', day: W2, who: p.split('|'), cond: all(asked(pairName(p)), film2), beats: [{ id: 'post', lines: [...x.room.split('\n').map((l) => ['', l]), pickLine, ['찍은 영상', x.caption], said(x.fan)], ask: [{ ...post[0], fx: [vn('“내가 기획해서 올린다”를 골랐던 영상이면 그룹 팬덤 +1', '', 'fandom', 1, 'if')], lines: sayL(x.from, x.after) }, post[1]] }], src: 'game/src/core/first-team-stories.ts' });
  // 승재와 도하의 문 장면: 부탁의 답(DOOR/offer) → 촬영(DOOR/shoot · DOOR/mirror)에서 고른 쪽
  const DOOR = { mirror: ['거울에 비친 쪽', 'DOOR/mirror'], lock: ['문을 잠근 쪽', 'DOOR/shoot'], again: ['유리문 너머로 다시 찍은 쪽', 'DOOR/shoot'], bag: ['가방 이야기', 'DOOR/shoot'], trim: ['짧게 자른 쪽', 'DOOR/shoot'], edit: ['승재와 도하가 다시 만든 쪽', 'DOOR/shoot'] };
  const P13 = core.first_team_stories.pitches['T01|T03'], [FAR] = pull(/t\.door==='trim'\?'([^']+)'/, ST0), back = { bag: P13.after, trim: FAR, edit: FAR };
  put({ id: 'DOOR/post', area: 'PULSE', lane: OFF, sub: '둘이 찍은 영상', title: '그거 몇 화예요? · 문 앞에서 찍은 영상', kind: 'PULSE', when: '승재와 도하가 문 앞에서 찍은 날', day: W2, who: ['T01', 'T03'], cond: film2, src: 'game/src/core/door-story.ts', beats: Object.entries(DOOR).map(([k, [t, e]]) => ({ id: k, cond: T(`촬영 때 고른 장면 · ${t}`, at(e, k)), lines: [...P13.room.split('\n').map((l) => ['', l]), pickLine, ['찍은 영상', core.door_story.caption[k]], ...core.door_story.doorFans({ door: k }).map(said)], ask: [{ ...post[0], ...(k === 'mirror' ? {} : { fx: ['그룹 팬덤 +1'] }), ...(back[k] ? { lines: sayL(P13.from, back[k]) } : {}) }, post[1]] })) });
  put({ id: 'FANPOST/glass', area: 'PULSE', lane: '첫 두 달 팬 글', sub: TEAM, title: '드라마를 안 본 팬이 본 문 장면', kind: 'PULSE', when: '답을 약속한 지 6시간~이틀 사이', day: W2, who: ['T01', 'T03'], cond: all(T('「저분은 아시네요」 답: “한번 찾아볼게”', at('DOOR/message', 'look')), any([['again', 100], ['mirror', 65], ['lock', 35]].map(([k, n]) => T(`「그거 몇 화예요? · ${DOOR[k][0]}」 올림 · 확률 ${n}%`, at('DOOR/post', 'post', k)))), T('마음이 깊은 팬 계정이 있음')), beats: [{ id: 'main', lines: [['팬', '나 여덟번째레인 안봤는데 이거\n유리문에 뒤에 오는애 비치자마자 도하가 열쇠 돌리는거임?\n얘네 무슨사이였길래'], ['팬', '나 여덟번째레인 안봤는데 이거\n거울에 뒤에 오는애 비치자마자 도하가 열쇠 돌리는거임?\n얘네 무슨사이였길래', '거울 장면을 올렸을 때']] }], src: 'game/src/core/feed.ts' });

  // ── 팬 이야기: 합동 영상을 본 팬 · 팬들의 하루 ───────────
  const FW = data('fan-watch'), seg = FW.segments[0], WATCH = '합동 영상을 본 팬';
  for (const v of ['full', 'close']) seg.versions[v].lines.forEach((x, i) => put({ id: `WATCH/${v}/${i}`, area: 'PULSE', lane: '팬 이야기', sub: WATCH, title: clip(x.text), kind: 'PULSE', when: '영상이 올라간 몇 분 뒤', who: seg.pair, cond: T(`공식 글을 「${seg.versions[v].label}」${v === 'full' ? '으로' : '로'} 올림`, at('PULSE/official', 'film:' + v, 'main')),
    beats: [{ id: 'main', lines: [[fan(x.fan), x.text], ...(x.reply ? [[fan(x.reply.fan), x.reply.text, '40분 뒤']] : [])] }, ...(x.again ? [{ id: 'again', cond: T('이 팬이 전에 다른 영상에서도 준희를 알아봄'), lines: [[fan(x.fan), x.again.text]] }] : [])], src: 'game/data/fan-watch.json' }));
  const ACTT = { part: '짧은 부분을 찾아 준 팬', grow: '영상 두 개를 견준 팬', pair: '둘을 모아 둔 팬' }, seen = { fan_core: 'WATCH/close/1', fan_edit: 'WATCH/full/1', fan_pair: 'WATCH/close/0' };
  for (const [k, by] of Object.entries(FW.activities)) for (const [who, text] of Object.entries(by)) if (seen[who]) put({ id: `WATCH/${k}/${who}`, area: 'PULSE', lane: '팬 이야기', sub: WATCH, title: `${ACTT[k]} · ${fan(who)}`, kind: 'PULSE', when: '댓글을 남긴 다음 주부터 · 일주일에 하나', who: seg.pair, cond: all(T(`「${have.get(seen[who]).title}」 댓글을 남김`, at(seen[who])), k === 'grow' && T('다른 날 찍은 합동 영상 두 개가 같은 공개본으로 올라감'), k === 'pair' && T('다른 날 찍은 합동 영상 두 개에서 둘을 짚음')), beats: [{ id: 'main', lines: [[fan(who), text]] }], src: 'game/data/fan-watch.json' });
  const LIFE = data('fan-life'), rost = data('pulse-stories').fans, LS = { radio: '라디오에 나간 지 하루 안', prerec: '사전 녹화를 한 지 하루 안', live: '음악방송 생방송에 나간 날', stage: '음악방송 무대에 선 날', song: '앨범이 나온 지 28일 안', photo: '사진 글이 올라온 지 이틀 안', post: '공식 글이 올라온 지 이틀 안' };
  const lifeFrom = { post: at('PULSE/official'), photo: at('PULSE/official'), live: at('TASK/act_live'), stage: at('TASK/act_live') };
  for (const r of LIFE) {
    const a = rost[r.fan - 1], when = r.fan === 20 ? '방송에서 팬 인사를 한 뒤' : r.fan === 17 ? '태건 사진이 올라온 지 이틀 안' : r.fan === 13 ? '단체 사진이 올라온 지 이틀 안' : LS[r.source];
    const f = r.fan === 17 ? at('PULSE/official', 'm:T02', 'main') : r.fan === 13 ? at('PULSE/official', 'group', 'main') : r.fan === 20 ? null : lifeFrom[r.source];
    put({ id: `FANLIFE/${r.fan}`, area: 'PULSE', lane: '팬 이야기', sub: '팬들의 하루', title: `${a.nick} · ${clip(r.text, 20)}`, kind: 'PULSE', when: '데뷔 뒤 · 일주일에 하나', who: [], cond: all(debuted, { t: when, ...(f ? { from: f } : {}) }),
      beats: [{ id: 'main', lines: [[a.nick, r.text], ...(r.replyFan && r.replyText ? [[rost[r.replyFan - 1].nick, r.replyText]] : [])] }, { id: 'later', wait: '14일 뒤부터 · 같은 일이 또 생긴 때', cond: T(`「${clip(r.text, 20)}」 올라온 뒤`, at(`FANLIFE/${r.fan}`, null, 'main')), lines: [[a.nick, r.later]] }], src: 'game/data/fan-life.json' });
  }
  // 팬 계정 여덟: 아무 일 없는 밤의 글
  const FT = F.fans;
  for (const a of J.fans) put({ id: 'FANACC/' + a.id, area: 'PULSE', lane: '팬 이야기', sub: '팬 계정의 평소 글', title: `${a.nick} · ${a.type}`, kind: 'PULSE', when: '첫 두 달이 지난 뒤 · 밤 9시 반 무렵', who: [], beats: [{ id: 'main', lines: [['', a.bio], ...a.posts.map((x) => [a.nick, x])] },
    { id: 'core', cond: T(`이 팬의 마음 ${FT.core} 이상`), lines: [['', a.coreLine]] }, { id: 'quiet', cond: T(`이 팬의 마음 ${FT.quiet} 아래`), lines: [['', a.quietLine]] }, { id: 'away', cond: T(`이 팬의 마음 ${FT.away} 아래`), lines: [['', a.awayLine]] }, { id: 'back', cond: T('조용하던 팬의 마음이 다시 오름'), lines: [['', a.backLine]] },
    ...(a.life?.length ? [{ id: 'life', cond: T('가끔 며칠 쉴 때'), lines: a.life.map((x) => ['', x]) }] : [])].filter((b) => b.lines.every((l) => l[1])), src: SRC });

  // ── BUZZ: 화제가 생김 → 커뮤니티 글 ───────────────────
  const HOT = '팬 반응', TKS = c.TK.map(([t]) => t);
  const pub = TKS.filter((t) => ['현장', '대외', '여론'].includes(t.area) || ['train_variety', 'pr_fan'].includes(t.id));
  const hit = (list, w) => list.map((t) => (T(`「${t.name}」 ${w}`, at('TASK/' + t.id))));
  const rests = TKS.filter((t) => t.id === 'sched_rest' || t.id.startsWith('rest'));
  const I = (id) => { const d = incOpt(id); return inc(id, d.title); };
  const LF = (id, t) => ({ t, from: at(id) });
  const nova = LF('RIVAL/nova', 'NHF 첫 무대가 공개됨');
  const SIG = {
    birthday: ['생일', inc('birthday', '생일')],
    official_good: ['공식 글을 본 반응', offBeat('good', '공식 글 반응이 좋음')], official_tired: ['공식 글을 본 반응', offBeat('tired', '지친 얼굴에 밝은 글을 올림')], official_honest: ['공식 글을 본 반응', offBeat('honest', '지친 때에 근황을 솔직하게 올림')],
    great: ['무대와 방송 뒤', any(hit(pub, '아주 잘됨'), I('good_review'))], stage: ['무대와 방송 뒤', any(hit(pub.filter((t) => t.area === '현장'), '아주 잘됨'))], variety: ['무대와 방송 뒤', any(hit(TKS.filter((t) => ['train_variety', 'pr_fan'].includes(t.id)), '아주 잘됨'), I('variety_offer'))],
    botch: ['무대와 방송 뒤', any(hit(pub.filter((t) => t.area !== '대외'), '크게 어긋남'), I('live_slip'), I('live_mistake_vocal'), I('live_mistake_dance'), I('live_mistake_rap'))],
    rest: ['팀 분위기와 일정', any(hit(rests, '함'))], combi: ['팀 분위기와 일정', any(hit(TKS.filter((t) => ['rel_meal', 'train_joint'].includes(t.id)), '둘이 해서 잘됨'), I('duo_request'))], crack: ['팀 분위기와 일정', any(hit(TKS.filter((t) => t.id === 'rel_mediate'), '잘 안됨'), I('part_dispute'), I('compare_post'))],
    overwork: ['팀 분위기와 일정', any(I('ceo_order'), I('ceo_extra_gig'), I('ceo_award_push'))], settle: ['팀 분위기와 일정', any(I('settle_q'), I('ceo_settle_delay'))],
    draft_ok: ['멤버 글을 검수한 뒤', T('문제없는 글을 그대로 올림', at('POST/check', 'ok'))], draft_risky: ['멤버 글을 검수한 뒤', any(T('문제가 있는 글을 그대로 올림', at('POST/check', 'ok')), T('답하지 않아 원문이 그대로 올라감', at('POST/check', null, 'late')))], draft_fix: ['멤버 글을 검수한 뒤', T('고쳐서 올림', at('POST/check', 'fix'))],
    censor: ['멤버 글을 검수한 뒤', all(T('글을 올리지 않게 함', at('POST/check', 'block')), T(`${V.censorWindow}일 안에 ${V.censorBlocks}번째`))],
    troll: ['악플과 소문', trolls(null, 'main', '악플이 멤버에게 몰림')], notice: ['악플과 소문', trolls('notice', 'main', '“공지를 낸다” 고름')], legal: ['악플과 소문', trolls('legal', 'main', '“법적 대응한다” 고름')], found: ['악플과 소문', trolls(null, 'found', '숨긴 악플을 멤버가 직접 봄')], rumor: ['악플과 소문', I('rumor_article')],
    rival_debut: ['라이벌', nova], rival: ['라이벌', all(nova, T(`그 뒤 ${F.rival.everyDays}일마다`))],
    exit_face: ['탈퇴 위기', LF('LIFE/exit', '탈퇴 위기에 놓인 멤버가 있음')], exit_leave: ['탈퇴 위기', LF('LIFE/exit', '멤버가 팀을 떠남')], exit_stay: ['탈퇴 위기', LF('LIFE/exit', '떠나려던 멤버가 남음')],
    press_resurface: ['기사 대응 뒤', LF('LIFE/press', '기사를 덮었는데 다시 돎')], press_reveal: ['기사 대응 뒤', LF('LIFE/press', '입장을 밝힘')], press_wait_grow: ['기사 대응 뒤', LF('LIFE/press', '기다렸더니 말이 더 커짐')], press_wait_calm: ['기사 대응 뒤', LF('LIFE/press', '기다렸더니 조용히 지나감')],
    sports_medal: ['운동대회와 복면 예능', LF('LIFE/sports', '운동대회에서 메달을 땀')], sports_last: ['운동대회와 복면 예능', LF('LIFE/sports', '운동대회에서 꼴찌를 함')], sports_hurt: ['운동대회와 복면 예능', LF('LIFE/sports', '운동대회에서 다침')], masked_leak: ['운동대회와 복면 예능', LF('LIFE/masked', '복면 예능 정체를 두고 말이 돎')], masked_reveal: ['운동대회와 복면 예능', LF('LIFE/masked', '복면을 벗고 정체를 밝힘')],
    award_win: ['시상식', any(LF('PRIZE/v_awards', 'V 어워즈에서 상을 받음'), LF('PRIZE/hanbit_festa', '한빛 가요제에서 상을 받음'))], award_none: ['시상식', any(LF('PRIZE/v_awards', 'V 어워즈에서 상을 못 받음'), LF('PRIZE/hanbit_festa', '한빛 가요제에서 상을 못 받음'))],
  };
  const SIGT = { birthday: '생일 카페가 열린 날', rest: '쉬는 날로 알려진 날', official_honest: '근황 글을 올린 날', notice: '회사 공지가 나온 날', found: '숨긴 악플을 본 날', settle: '정산 이야기가 새어 나간 날', exit_stay: '다시 웃는 얼굴이 보인 날', press_wait_grow: '회사가 조용한 날', press_wait_calm: '기사가 지나간 날', sports_last: '운동대회 꼴찌', award_none: '상을 못 받은 날' };
  const mild = new Set(['rest', 'combi', 'crack']), afterTwo = T('첫 두 달이 지남');
  for (const [k, [sub, cond]] of Object.entries(SIG)) {
    const word = J.keywords[k], buzz = J.buzz.map((b, i) => [b, i + 1]).filter(([b]) => b.on === k);
    put({ id: 'TREND/' + k, area: 'PULSE', lane: HOT, sub, title: (word ? `실시간 트렌드 · ${word}` : SIGT[k]) + ({ draft_ok: ' · 그대로 올린 글', draft_fix: ' · 고쳐서 올린 글' }[k] ?? ''), kind: '알림', when: k === 'found' ? '밤' : '그 일이 있은 날', who: [], cond: mild.has(k) ? all(afterTwo, cond) : cond, beats: [{ id: 'main', lines: [...(word ? [['트렌드', word]] : [['', SIGT[k]]])] }], src: SRC });
    buzz.forEach(([b, n], i) => put({ id: 'BUZZ/' + n, area: 'PULSE', lane: HOT, sub, title: b.title, kind: 'PULSE', when: buzz.length > 1 ? `그날 · ${buzz.length}개 가운데 하나` : '그날', who: [], cond: T(word ? `「${word}」 화제가 됨` : SIGT[k].endsWith('날') ? `「${SIGT[k]}」이 됨` : `「${SIGT[k]}」 소식이 나옴`, at('TREND/' + k)), beats: [{ id: 'main', lines: [[b.tag, TH[b.title].body], ...TH[b.title].replies.map((x) => ['댓글', x])] }], src: SRC }));
  }
  // 음악방송 엔딩 반응
  const [ET, EX2] = pull(/const title=(duo\?[^;]+);[\s\S]*?b\.excerpt=(duo\?[\s\S]*?\]);/), tt = listOf(ET), xx = [...EX2.matchAll(/\[([^\]]+)\]/g)].map((m) => listOf(m[1]));
  if (tt.length !== 3 || xx.length !== 3) throw Error('엔딩 반응 글');
  const endT = (a, t) => (T(`「엔딩에 나올 멤버」에서 “${t}” 고름`, at('STAGE/ending', a, 'pick'))), prepd = (not) => ({ t: `그 방송의 엔딩 준비를 ${not ? '안 함' : '해 둠'}`, ...(not ? { not } : {}), from: at('SHOW/ending', null, 'pick') });
  [['duo', endT('duo', '준희 · 태건')], ['first', all(endT('T20', '안준희'), T('이번 활동의 첫 엔딩'), prepd(true), T('진태건이 팀에 있음'))], ['single', all(endT('T20', '안준희'), any(T('이번 활동의 두 번째 엔딩부터'), prepd()))]]
    .forEach(([k, cond], i) => put({ id: 'BUZZ/ending-' + k, area: 'PULSE', lane: HOT, sub: '음악방송 엔딩', title: tt[i], kind: 'PULSE', when: '음악방송 무대가 끝난 바로 뒤', who: k === 'single' ? ['T20'] : ['T02', 'T20'], cond, beats: [{ id: 'main', lines: [['밈', `음악방송 이름 · ${tt[i]}`], ...xx[i].map((x) => ['댓글', x])] }], src: 'game/src/core/feed.ts' }));
  const AFT = { evaluation: ['월말 평가 뒤 평소 글', T('월말 평가를 마쳤거나 데뷔함')], teaser: ['티저 뒤 평소 글', T('「콘셉트 티저 사진」이 올라옴', at('OFFICIAL/concept'))], debut: ['데뷔 뒤 평소 글', debuted] };
  J.buzz.forEach((b, i) => { if (b.on !== 'idle') return; const a = AFT[TH[b.title].after]; put({ id: 'BUZZ/' + (i + 1), area: 'PULSE', lane: HOT, sub: a?.[0] ?? '평소 글', title: b.title, kind: 'PULSE', when: `밤 · 그날 화제가 ${F.hot}개보다 적을 때 채움`, who: [], cond: all(afterTwo, a?.[1]), beats: [{ id: 'main', lines: [[b.tag, TH[b.title].body], ...TH[b.title].replies.map((x) => ['댓글', x])] }], src: SRC }); });
  if (J.buzz.some((b, i) => !have.has('BUZZ/' + (i + 1)))) throw Error('빠진 BUZZ');

  // ── 기사와 소문 ──────────────────────────────
  const SC = data('scoop'), NEWS = '기사와 소문', nl = (k, t) => (T(`「${t}」`, at('TREND/' + k)));
  for (const [id, [sec, head, body]] of Object.entries(SC.incidents)) { const d = incOpt(id); put({ id: 'SCOOP/' + id, area: 'PULSE', lane: NEWS, sub: '사건을 다룬 기사', title: clip(head, 34), kind: '알림', when: '그 사건이 일어난 바로 뒤', who: [], cond: inc(id, d?.title ?? data('activity').incidents?.find((x) => x.id === id)?.title ?? head), beats: [{ id: 'main', lines: [[sec, head], ['', body]] }], src: 'game/data/scoop.json' }); }
  for (const [k, w, cond] of [['rival_debut', '라이벌이 데뷔한 날', nl('rival_debut', J.keywords.rival_debut)], ['legal', '법적 대응을 고른 바로 뒤', nl('legal', J.keywords.legal)], ['censor', '글을 세 번째 막은 바로 뒤', nl('censor', J.keywords.censor)]])
    put({ id: 'NEWS/' + k, area: 'PULSE', lane: NEWS, sub: '팬 반응에서 나온 기사', title: clip(J.news[k].replace(/^\[[^\]]*\]\s*/, ''), 34), kind: '알림', when: w, who: [], cond, beats: [{ id: 'main', lines: [['기사', J.news[k]], ['', SC.feed[k]]] }], src: SRC });
  put({ id: 'NEWS/lineup', area: 'PULSE', lane: NEWS, sub: '첫 두 달 기사', title: '신인 그룹 멤버 공개 기사', kind: '알림', when: 'DAY 1 · 그룹 이름을 정한 뒤', day: [0, 6], who: IDS, beats: [{ id: 'main', lines: [['기사', '[{회사}] 4인조 신인 그룹 ‘{그룹}’ 멤버 공개']] }], src: 'game/src/core/feed.ts' });
  return { incOpt, tk, inc, picked, SIG };
}
