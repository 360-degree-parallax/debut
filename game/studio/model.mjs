export function catalog(data) {
  const fields = []
  function add(group, file, path, label, type = 'text', min, max) {
    const value = path.reduce((x, k) => x[k], data[file])
    if (typeof value !== (type === 'number' ? 'number' : 'string'))
      throw Error(label + ' 원본 형식 확인 필요')
    fields.push({ id: [file, ...path].join('/'), group, file, path, label, type, min, max, value })
  }
  add('배경음', 'bgm', ['fadeMs'], '곡 전환 시간 (ms)', 'number', 0, 10000)
  add('배경음', 'bgm', ['volume'], '첫 실행 음량 (0~1)', 'number', 0, 1)
  for (const [key, label] of Object.entries({
    motivation: '일정 취소 시 의욕 차감',
    growth: '원안 이행 시 연습 성장 배율',
  })) {
    add('게임 규칙', 'rules', ['weekPlan', 'value', key], label, 'number', 0, 100)
  }
  for (const tier of Object.keys(data.rules.company.activityPerMonth.value))
    add(
      '게임 규칙',
      'rules',
      ['company', 'activityPerMonth', 'value', tier],
      tier + ' · 월 활동비 (원)',
      'number',
      0,
      1e9,
    )
  for (const [key, label] of Object.entries({ first: '첫 판정', up: '상승 기준', down: '하락 경계' }))
    add('인물 관계', 'rules', ['relations', 'hiLo', 'value', key], label, 'number', 0, 100)
  for (const [key, label] of Object.entries({
    combiMin: '소울메이트 · 최소 호흡',
    mutualDays: '함께 도운 날 수',
    windowDays: '기억 확인 기간 (일)',
  }))
    add(
      '인물 관계',
      'rules',
      ['relations', 'soulmate', 'value', key],
      label,
      'number',
      key === 'combiMin' ? 0 : 1,
      key === 'combiMin' ? 100 : 364,
    )
  for (const [kind, styles] of Object.entries(data.relmap.stages)) {
    if (kind === 'none') continue
    for (const name of Object.keys(styles)) {
      const prefix = ['stages', kind, name]
      const title = (kind === 'pair' ? '멤버' : '매니저') + ' · ' + name
      add('인물 관계', 'relmap', [...prefix, 'color'], title + ' 선 색', 'color')
      add('인물 관계', 'relmap', [...prefix, 'width'], title + ' 선 굵기', 'number', 1, 12)
    }
  }
  add('인물 관계', 'relmap', ['arrow', 'min'], '매니저 관계 변화 표시 기준', 'number', 1, 100)
  for (const [pair, picture] of Object.entries(data['team-pair'].art)) {
    const names = picture.order
      .map((id) => data['roster-seeds'].members.find((m) => m.id === id)?.name || id)
      .join(' · ')
    add('두 사람 그림', 'team-pair', ['art', pair, 'file'], names + ' 그림', 'asset')
    fields.at(-1).options = data.pictures
    add('두 사람 그림', 'team-pair', ['art', pair, 'h'], names + ' 높이 (%)', 'number', 1, 300)
    add('두 사람 그림', 'team-pair', ['art', pair, 'top'], names + ' 위 위치 (%)', 'number', -100, 100)
  }
  for (const [genre, tracks] of Object.entries(data['track-names']))
    for (const key of Object.keys(tracks))
      add(
        '곡명',
        'track-names',
        [genre, key],
        genre + ' · ' + ({ t1: '타이틀', b1: '수록곡 1', b2: '수록곡 2' }[key] || key),
      )
  for (const [id, outfits] of Object.entries(data.wardrobe.members))
    for (const [key, outfit] of Object.entries(outfits))
      if (typeof outfit?.name === 'string')
        add('의상', 'wardrobe', ['members', id, key, 'name'], id + ' · ' + key)
  for (const file of ['relmap', 'wardrobe'])
    for (const [key, s] of Object.entries(data[file].text))
      if (typeof s === 'string')
        add('화면 문구', file, ['text', key], (file === 'relmap' ? '인물 관계' : '의상') + ' · ' + key)
  for (const [k, label, min, max] of [
    ['recordMinutes', '공연곡 녹음 시간 (분)', 1, 840],
    ['dailyMinutes', '공연 준비 시간 (분)', 1, 840],
    ['encoreStamina', '앙코르 체력 소모', 0, 100],
    ['greetMotivation', '인사 의욕 효과', 0, 100],
  ]) {
    add('공연 운영', 'rules', ['showOperations', 'value', k], label, 'number', min, max)
  }
  for (const [k, label] of Object.entries({ success: '성공', great: '대성공', nominee: '후보', win: '수상' }))
    add('성장과 평가', 'rules', ['groupLevel', 'value', k], label + ' · 그룹 성장 점수', 'number', 0, 1000)
  for (const [k, label] of Object.entries({
    keepMargin: '현재 유형 유지 여유',
    confirmMonths: '유형 확정 개월',
    replaceGap: '유형 교체 점수 차',
    windowDays: '유형 평가 기간 (일)',
  }))
    add('성장과 평가', 'rules', ['idol', k, 'value'], label, 'number', 1, 364)
  const voice = data.rules.linkVoice
  const name = (id) => data['roster-seeds'].members.find((m) => m.id === id)?.name ?? id
  for (const pair of Object.keys(data['studio-addresses'])) {
    for (const [key, label] of [
      ['direct', '직접'],
      ['group', '단체'],
    ]) {
      add(
        '호칭과 말투',
        'studio-addresses',
        [pair, key],
        pair.split('>').map(name).join(' → ') + ' · ' + label + ' 호칭',
        'address',
      )
    }
  }
  for (const [id, options] of Object.entries(voice.addressWeights.value)) {
    for (const [i, option] of options.entries()) {
      const path = ['linkVoice', 'addressWeights', 'value', id, String(i)]
      const label = name(id) + ' → 매니저 · ' + (option.when.join(' + ') || '기본')
      add('호칭과 말투', 'rules', [...path, 'text'], label)
      add('호칭과 말투', 'rules', [...path, 'w'], label + ' 비중 (%)', 'number', 0, 100)
    }
  }
  for (const id of Object.keys(voice.third.value))
    add(
      '호칭과 말투',
      'rules',
      ['linkVoice', 'third', 'value', id, 'text'],
      name(id) + ' · 제삼자에게 매니저 지칭',
    )
  for (const pair of Object.keys(voice.toOlder.value)) {
    add(
      '호칭과 말투',
      'rules',
      ['linkVoice', 'toOlder', 'value', pair],
      pair.split('>').map(name).join(' → '),
      'tone',
    )
    fields.at(-1).options = ['반말', '해요']
  }
  return fields
}

export function validate(field, value) {
  const tokens = (s) => JSON.stringify((s.match(/\{[^{}]+\}/g) || []).sort())
  if (field.type === 'address') {
    if (
      typeof value !== 'string' ||
      !/^(?:[가-힣A-Za-z]+(?: [가-힣A-Za-z]+)*)?$/.test(value) ||
      value.length > 16
    )
      throw Error('호칭은 16자 이내 한글·영문으로 입력하거나 비워 두세요')
    return
  }
  if (field.type === 'tone' && !field.options.includes(value)) throw Error('말높이를 확인하세요')
  if (field.type === 'asset') {
    if (!field.options.includes(value)) throw Error('등록된 그림만 선택하세요')
    return
  }
  if (field.type === 'number') {
    if (
      !Number.isFinite(value) ||
      value < field.min ||
      value > field.max ||
      (field.integer !== false &&
        !['volume', 'growth', 'motivation'].includes(field.path.at(-1)) &&
        !Number.isInteger(value))
    )
      throw Error(field.label + ' · 범위와 정수 여부를 확인하세요')
  } else if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > 160 ||
    /[<>\x00-\x1f]/.test(value) ||
    tokens(value) !== tokens(field.value) ||
    (field.type === 'color' && !/^#[0-9a-f]{6}$/i.test(value))
  ) {
    throw Error(field.label + ' · 형식과 치환 변수를 확인하세요')
  }
}

export function checkRelations(fields, changes) {
  const index = new Map(fields.map((f) => [f.id, f]))
  const current = (f) => changes.get(f.id)?.after ?? f.value
  for (const f of fields)
    for (const { op, other } of f.conditions ?? []) {
      const ref = index.get(other)
      if (!ref) throw Error('비교 대상 누락 ' + other)
      const a = current(f),
        b = current(ref)
      if (!{ gt: a > b, gte: a >= b, lte: a <= b }[op])
        throw Error(
          f.label + ' ' + { gt: '>', gte: '≥', lte: '≤' }[op] + ' ' + ref.label + ' 조건을 확인하세요.',
        )
    }
  const totals = new Map()
  for (const f of fields.filter((f) => f.path[1] === 'addressWeights' && f.path.at(-1) === 'w')) {
    const id = f.path[3]
    totals.set(id, (totals.get(id) ?? 0) + (changes.get(f.id)?.after ?? f.value))
  }
  for (const [id, total] of totals)
    if (total !== 100) throw Error(id + ' 호칭 비중 합계가 ' + total + '%입니다. 100%로 맞추세요.')
  const value = (k) => {
    const f = fields.find((x) => x.id === 'rules/relations/' + k)
    return changes.get(f.id)?.after ?? f.value
  }
  if (value('hiLo/value/down') > value('hiLo/value/up')) throw Error('하락 경계는 상승 기준 이하여야 합니다')
  if (value('soulmate/value/mutualDays') > value('soulmate/value/windowDays'))
    throw Error('함께 도운 날 수가 기억 확인 기간을 넘습니다')
}

export function compare(left, right) {
  function index(rows) {
    if (!Array.isArray(rows) || !rows.length) throw Error('실행 결과 배열이 필요합니다')
    const result = new Map()
    for (const r of rows) {
      if (
        !r ||
        typeof r.strat !== 'string' ||
        !Number.isInteger(r.seed) ||
        !Number.isInteger(r.lastDay) ||
        !Array.isArray(r.anomalies) ||
        !Number.isFinite(r.endBalance) ||
        !(r.debutDay === null || Number.isInteger(r.debutDay))
      )
        throw Error('1년 실행 결과 형식을 확인하세요')
      const id = r.strat + ' / ' + r.seed
      if (result.has(id)) throw Error('중복 실행 ' + id)
      result.set(id, r)
    }
    return result
  }
  const a = index(left),
    b = index(right)
  const problem = (r) =>
    r &&
    [r.crash, r.softlock, ...r.anomalies, r.lastDay < 364 ? '조기 종료 ' + r.lastDay + '일' : '']
      .filter(Boolean)
      .join(' · ')
  return [...new Set([...a.keys(), ...b.keys()])]
    .map((id) => {
      const before = a.get(id),
        after = b.get(id)
      const warning = !before
        ? '기준 누락'
        : !after
          ? '수정 누락'
          : [problem(before) && '기준 ' + problem(before), problem(after) && '수정 ' + problem(after)]
              .filter(Boolean)
              .join(' / ')
      return { id, before, after, warning }
    })
    .sort((x, y) => Number(!!y.warning) - Number(!!x.warning))
}
