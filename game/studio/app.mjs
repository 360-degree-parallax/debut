const $ = (id) => document.getElementById(id)
function el(tag, text, attrs = {}) {
  return Object.assign(document.createElement(tag), { textContent: text }, attrs)
}
const { fields, base } = source
const storageKey = 'debut:studio:v1:' + (source.embedded ? 'map:' : '') + base
const changes = new Map()
const groups = [...new Set(fields.map((f) => f.group)), ...extraGroups]
const hints = {
  '수익과 투자':
    '기본 제안은 적자 등에 따라 최대 5건까지 늘어납니다. 간격·한도를 바꾸면 본편의 고정 안내 문구도 확인하세요.',
  '호칭과 말투':
    '멤버별 비중의 합계는 100%입니다. 호칭 허용 조건은 유지합니다. 본편 확정 호칭·말높이 검사에 어긋나면 적용이 취소됩니다.',
  배경음: '기본 음량은 기존 사용자가 저장한 음량을 유지합니다. 시간은 밀리초 단위입니다.',
  '게임 규칙': '월 활동비는 데뷔 뒤에 적용됩니다. 변경한 수치는 자동 플레이로 대조하세요.',
  '인물 관계': '판정 수치는 모든 인물에게 적용됩니다. 선 색과 굵기는 수첩 표시만 바꿉니다.',
  '두 사람 그림': 'TEAM 두 사람 상세 화면에서 사용합니다. 왼쪽부터 그림 속 인물 순서입니다.',
  '화면 문구': '중괄호 속 치환 변수는 유지하세요.',
  곡명: '콘셉트별 기본 곡명을 편집합니다.',
  의상: '옷장에 표시할 이름을 바꿉니다. 구매 이력은 유지됩니다.',
}
let active = source.embedded ? '작업 현황' : groups[0]
if (source.embedded)
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) parent.postMessage('studio:close', '*')
  })
const content = $('content')
const reports = source.reports ?? [null, null]
function status(text, error = false) {
  $('status').textContent = changes.size + '건 · ' + text
  $('status').dataset.error = String(error)
  $('download').disabled = !changes.size
}
function update(field, value) {
  if (field.value === value) changes.delete(field.id)
  else changes.set(field.id, { id: field.id, before: field.value, after: value })
}
function save() {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ changes: [...changes.values()], uploads: usedUploads() }),
    )
    status('이 브라우저에 저장됨 · 게임 반영 전')
  } catch {
    status('브라우저 저장 불가 · 반영 파일을 내려받으세요', true)
  }
}
function row(f) {
  const item = el('article', '')
  const info = el('div', '')
  const input = f.options ? el('select', '') : el('input', '', { type: f.type })
  if (f.type === 'tone') for (const label of f.options) input.add(new Option(label, label))
  if (f.type === 'asset') {
    if (!f.locked)
      info.append(
        fieldLabel(
          '그림 업로드',
          createAsset((name) => {
            update(f, name)
            save()
            render()
          }),
        ),
      )
    for (const file of f.options) input.add(new Option(file.split('/').pop(), file))
    const preview = el('img', '', { alt: f.label, width: 128 })
    const refresh = () => (preview.src = source.pictures[input.value])
    input.addEventListener('input', refresh)
    item.append(preview)
    preview.src = source.pictures[changes.get(f.id)?.after ?? f.value]
  }
  input.value = changes.get(f.id)?.after ?? f.value
  if (f.type === 'address') input.placeholder = '자동 호칭'
  input.disabled = !!f.locked
  input.setAttribute('aria-label', f.label)
  if (f.type === 'number') Object.assign(input, { step: 'any', min: f.min, max: f.max })
  const original = el('small', '원본 · ' + f.value)
  const error = el('small', f.locked || '', { className: 'risk' })
  info.append(el('strong', f.label), el('small', f.id), original, error)
  if (f.type === 'color') {
    const line = el('div', '')
    line.style.marginTop = '8px'
    const width = source.fields.find((x) => x.id === f.id.replace(/color$/, 'width'))
    line.dataset.width = width.id
    const preview = () =>
      (line.style.borderTop = (changes.get(width.id)?.after ?? width.value) + 'px solid ' + input.value)
    preview()
    input.addEventListener('input', preview)
    info.append(line)
  }
  const reset = el('button', '원래대로', {
    onclick: () => {
      changes.delete(f.id)
      save()
      render()
    },
  })
  function mark() {
    reset.disabled = !changes.has(f.id)
    item.classList.toggle('changed', !reset.disabled)
  }
  input.oninput = () => {
    try {
      const value = f.type === 'number' ? input.valueAsNumber : input.value
      validate(f, value)
      error.textContent = ''
      update(f, value)
      for (const line of content.querySelectorAll('[data-width]'))
        if (line.dataset.width === f.id) line.style.borderTopWidth = value + 'px'
      mark()
      status('변경 검토 후 파일을 만드세요')
    } catch (e) {
      error.textContent = e.message
      status('입력 오류 · 마지막 유효값을 유지합니다', true)
    }
  }
  input.onchange = () => {
    if (error.textContent) {
      input.value = changes.get(f.id)?.after ?? f.value
      error.textContent = '잘못된 입력을 되돌렸습니다'
    } else save()
  }
  mark()
  item.append(info, input, reset)
  return item
}
function render() {
  const query = $('search').value.trim().toLowerCase()
  $('title').textContent = query ? '검색 결과' : active
  $('hint').textContent = query ? '모든 분야에서 검색합니다.' : hints[active] || ''
  content.replaceChildren()
  for (const b of $('nav').children)
    b.setAttribute('aria-pressed', String(!query && active === b.dataset.group))
  if (!query && active === '자동 플레이 비교') return comparison()
  if (!query && extraGroups.includes(active)) return desk(active)
  const review = !query && active === '변경 검토'
  if (review)
    $('hint').textContent =
      '반영 파일은 게임 폴더에서 node studio/cli.mjs check 파일.json 으로 검토한 뒤 apply 파일.json 복구.json 으로 적용하세요.'
  const list = fields.filter((f) =>
    query
      ? [f.group, f.label, f.id, f.value].join(' ').toLowerCase().includes(query)
      : review
        ? changes.has(f.id)
        : f.group === active,
  )
  const records = items().filter((r) =>
    query ? JSON.stringify(r).toLowerCase().includes(query) : review && changes.has('item/' + r.id),
  )
  for (const r of records) content.append(entry(r, review))
  if (!list.length && !records.length)
    content.append(el('p', review ? '변경한 항목이 없습니다.' : '검색 결과가 없습니다.'))
  for (const f of list) content.append(row(f))
}
function show(group) {
  active = group
  $('search').value = ''
  render()
}
function comparison() {
  $('hint').textContent =
    '1년 실행 결과 JSON 두 개를 선택하세요. 같은 전략과 시드끼리 대조하며 누락과 오류는 집계에서 제외합니다.'
  const bar = el('div', '', { className: 'bar' }),
    result = el('div', '')
  const guide = el('details', '')
  guide.append(
    el('summary', '수정안 실행 방법'),
    el('p', '반영 전에 game 폴더에서 실행합니다. 훈련과 돌봄 전략을 각각 두 시드로 비교합니다.'),
    el('code', 'node studio/run.mjs 변경.json 결과폴더 train,care 2'),
  )
  content.append(guide)
  content.append(bar, result)
  function draw() {
    result.replaceChildren()
    if (!reports.every(Boolean)) return
    try {
      const rows = compare(...reports.map((r) => r.rows))
      const ok = rows.filter((r) => !r.warning)
      const count = (side) => ok.filter((r) => r[side].debutDay !== null).length
      result.append(
        el(
          'h3',
          `비교 ${ok.length}판 · 제외 ${rows.length - ok.length}판 · 데뷔 ${count('before')} → ${count('after')}판`,
        ),
      )
      for (const { id, before, after, warning } of rows) {
        const card = el('article', '')
        const box = el('div', '')
        box.append(el('strong', id))
        if (warning) box.append(el('div', warning, { className: 'risk' }))
        for (const [label, r] of [
          ['기준', before],
          ['수정', after],
        ]) {
          if (!r) continue
          const day = r.debutDay === null ? '미데뷔' : r.debutDay + 1 + '일차 데뷔'
          box.append(
            el(
              'div',
              label +
                ' · ' +
                day +
                ' · 잔액 ' +
                r.endBalance.toLocaleString() +
                '원 · 진행 ' +
                r.lastDay +
                '일',
            ),
          )
        }
        const detail = el('details', '')
        detail.append(el('summary', '평가 기록 보기'))
        for (const [i, r] of [before, after].entries())
          for (const e of Array.isArray(r?.evals) ? r.evals : [])
            detail.append(
              el(
                'small',
                (i ? '수정' : '기준') +
                  ' · ' +
                  e.name +
                  ' · ' +
                  (e.pass ? '통과' : '미달') +
                  ' · 평균 ' +
                  e.avg +
                  ' / 기준 ' +
                  e.target +
                  ' · 부족 인원 ' +
                  (e.short ?? '미수집'),
              ),
            )
        box.append(detail)
        card.append(box)
        result.append(card)
      }
    } catch (e) {
      result.textContent = e.message
    }
  }
  for (const [i, name] of ['기준판', '수정안'].entries()) {
    const label = el('label', name)
    const file = el('input', '', { type: 'file', accept: '.json' })
    const info = el('small', reports[i]?.name || '')
    file.onchange = async () => {
      reports[i] = null
      result.replaceChildren()
      const selected = file.files[0]
      if (!selected) return
      try {
        const rows = JSON.parse(await selected.text())
        compare(rows, rows)
        reports[i] = { rows, name: selected.name }
        info.textContent = selected.name
        draw()
      } catch (e) {
        info.textContent = '파일 오류 · ' + e.message
      }
    }
    label.append(file, info)
    bar.append(label)
  }
  draw()
}
$('version').textContent = '제작 설정 / ' + base.slice(0, 8)
for (const group of groups) {
  const b = el(
    'button',
    extraGroups.includes(group) ? group : group + '  ' + fields.filter((f) => f.group === group).length,
    {
      onclick: () => show(group),
    },
  )
  b.dataset.group = group
  $('nav').append(b)
}
$('review').onclick = () => show('변경 검토')
$('compare').onclick = () => show('자동 플레이 비교')
$('search').oninput = render
$('save').onclick = save
$('download').onclick = () => {
  try {
    checkRelations(fields, changes)
  } catch (e) {
    status(e.message, true)
    return
  }
  const bundle = { format: 'studio/v1', base, uploads: usedUploads(), changes: [...changes.values()] }
  const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }))
  el('a', '', { href: url, download: 'studio-' + base.slice(0, 8) + '.json' }).click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  status('파일 생성됨 · 게임 반영 전')
}
status('원본 불러오는 중')
try {
  let skipped = 0
  const draft = JSON.parse(localStorage.getItem(storageKey) || '[]')
  for (const [name, url] of Object.entries(draft.uploads ?? {})) addPicture(name, url)
  for (const c of draft.changes ?? draft) {
    if (c.id.startsWith('item/')) {
      const current = source.book.items[c.id.slice(5)] ?? null
      if (JSON.stringify(current) === JSON.stringify(c.before)) changes.set(c.id, c)
      else skipped++
      continue
    }
    const f = fields.find((x) => x.id === c.id)
    if (!f || f.locked || f.value !== c.before) {
      skipped++
      continue
    }
    validate(f, c.after)
    update(f, c.after)
  }
  status(
    skipped ? '원본과 다른 초안 ' + skipped + '건 제외' : changes.size ? '초안 복원됨' : '원본 불러옴',
    !!skipped,
  )
} catch {
  status('저장한 초안을 확인하세요', true)
}
render()
