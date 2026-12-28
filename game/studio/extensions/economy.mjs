// 경제 5차가 없는 브랜치에서는 원본과 메뉴를 만들지 않는다.
export function register({ config, number }) {
  const e = config('economy')
  if (!e) return
  const phase = ['1~8주', '9~12주', '13주 이후 데뷔 전', '13주 이후 데뷔 후']
  const main = '수익과 투자'
  const add = (path, label, min = 0, max = 100000, options = {}, group = main) =>
    number('economy', path, group, label, min, max, options)
  if (
    e.rates.length !== 4 ||
    e.reserves.length !== 4 ||
    e.offers.length !== e.tiers.length + 1 ||
    e.weekendChance.length !== e.offers.length
  )
    throw Error('경제 단계 수 확인')
  phase.forEach((name, i) => {
    add(['rates', i], name + ' · 수익 배율', 0, 10, { integer: false })
    add(['reserves', i], name + ' · 구매 후 최소 잔액 (만원)')
  })
  let previous
  e.tiers.forEach((_, i) => {
    previous = add(['tiers', i], i + 1 + '단계 잔액 경계 (만원)', -100000, 100000, {
      conditions: i ? [{ op: 'gt', other: previous }] : [],
    })
  })
  e.offers.forEach((_, i) => {
    add(['offers', i], i + 1 + '구간 · 평일 제안 수', 0, Math.min(5, e.income.length), { integer: false })
    add(['weekendChance', i], i + 1 + '구간 · 주말 제안 확률 (0~1)', 0, 1, { integer: false })
  })
  add(['maxJobs'], '주간 외부 업무 한도 (건)', 1, 7)
  const limit = add(['minutes'], '주간 외부 업무 시간 (분)', 1, 7 * 1440)
  add(['purchaseGap'], '투자 간격 (주)', 1, 104)
  add(['reliefGap'], '긴급 지원 간격 (주)', 1, 104)
  add(['trip'], '멤버 여행 비용 (만원)')
  e.income.forEach(([name], i) => {
    const group = '평일 업무'
    add(
      ['income', i, 1],
      name + ' · 소요 시간 (분)',
      1,
      840,
      { identity: name, conditions: [{ op: 'lte', other: limit }] },
      group,
    )
    const low = add(['income', i, 2], name + ' · 최소 수익 (만원)', 0, 100000, { identity: name }, group)
    add(
      ['income', i, 3],
      name + ' · 최대 수익 (만원)',
      0,
      100000,
      { identity: name, conditions: [{ op: 'gte', other: low }] },
      group,
    )
  })
  e.investments.forEach(([name], i) => {
    add(['investments', i, 1], name + ' · 소요 시간 (분)', 1, 840, { identity: name })
    add(['investments', i, 2], name + ' · 투자 비용 (만원)', 0, 100000, { identity: name })
  })
  e.weekend.forEach(([name, skill], i) =>
    add(['weekend', i, 2], name + ' · 주말 외주 (만원)', 0, 100000, { identity: name + '|' + skill }),
  )
  e.relief.forEach(([name], i) =>
    add(['relief', i, 1], name + ' · 긴급 지원 (만원)', 0, 100000, { identity: name }),
  )
  const pressure = (k, label, min, max, options) =>
    number('rules', ['pressure', k, 'value'], main, label, min, max, options)
  const warn = pressure('debtDaysWarn', '적자 경고 (일)', 1, 364)
  const first = pressure('debtDaysLimitTraining', '레슨비 인상 시작 (일)', 1, 364, {
    conditions: [{ op: 'gt', other: warn }],
  })
  pressure('extendedDebtDays', '장기 적자 시작 (일)', 1, 364, { conditions: [{ op: 'gt', other: first }] })
  const rate = pressure('trainFeeMult', '적자 레슨비 배율', 1, 100, { integer: false })
  pressure('extendedFeeMult', '장기 적자 레슨비 배율', 1, 100, {
    integer: false,
    conditions: [{ op: 'gte', other: rate }],
  })
}
