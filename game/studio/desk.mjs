const uploads = {}
const extraGroups = ['작업 현황', '곡 등록', '상품 등록', '이미지', '관계도', '채널 연결']
const items = () =>
  Object.values({
    ...source.book.items,
    ...Object.fromEntries(
      [...changes].filter(([key]) => key.startsWith('item/')).map(([key, c]) => [key.slice(5), c.after]),
    ),
  }).filter(Boolean)
const pictureFields = () => fields.filter((f) => f.type === 'asset')
function addPicture(name, url) {
  uploads[name] = url
  source.pictures[name] = url
  for (const f of pictureFields()) if (!f.options.includes(name)) f.options.push(name)
}
function usedUploads() {
  const used = new Set([...changes.values()].flatMap((c) => [c.after, c.after?.art, c.after?.artRevised]))
  return Object.fromEntries(Object.entries(uploads).filter(([name]) => used.has(name)))
}
function action(text, onclick) {
  return el('button', text, { type: 'button', onclick })
}
function fieldLabel(name, input) {
  const label = el('label', name)
  input.setAttribute('aria-label', name)
  label.append(input)
  return label
}
function createAsset(onready) {
  const file = el('input', '', { type: 'file', accept: 'image/png,image/webp,image/jpeg' })
  file.onchange = async () => {
    const blob = file.files[0]
    if (!blob) return
    try {
      if (!['image/png', 'image/webp', 'image/jpeg'].includes(blob.type) || blob.size > 12 * 1024 * 1024)
        throw Error('PNG·WebP·JPEG 12MB 이하를 선택하세요')
      const decoded = await createImageBitmap(blob)
      if (Math.max(decoded.width, decoded.height) > 4096) {
        decoded.close()
        throw Error('한 변 4096px 이하 이미지를 사용하세요')
      }
      const canvas = el('canvas', '', { width: decoded.width, height: decoded.height })
      canvas.getContext('2d').drawImage(decoded, 0, 0)
      decoded.close()
      const url = canvas.toDataURL('image/webp', 0.94)
      if (!url.startsWith('data:image/webp;base64,') || url.length > 5600000)
        throw Error('WebP 변환 후 4MB 이하가 필요합니다')
      const bytes = Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0))
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join('')
      const name = 'activity-cards/studio-' + hash + '.webp'
      addPicture(name, url)
      onready(name)
    } catch (e) {
      status(e.message, true)
    }
  }
  return file
}
function register(kind, existing, copy = false) {
  const song = kind === 'song'
  const editing = existing && !copy
  const form = el('form', '', { className: 'register' })
  const inputs = {}
  function add(key, label, options, initial = '', type = 'text') {
    const input = options ? el('select', '') : el('input', '', { type, maxLength: 160 })
    if (options) for (const [id, title] of options) input.add(new Option(title, id))
    input.required = true
    input.value = existing?.[key] ?? initial
    inputs[key] = input
    form.append(fieldLabel(label, input))
    return input
  }
  const id = add('id', '고유 ID', null, 'studio-')
  if (copy) id.value = 'studio-'
  id.readOnly = !!editing
  id.pattern = 'studio-[a-z0-9][a-z0-9\\-]{1,47}'
  if (song) {
    add(
      'template',
      '기준 데모',
      source.book.songs.map((s) => [s.id, s.title]),
      source.book.songs[0].id,
    )
    add('title', '곡명')
    add('line', '한 줄 소개')
  } else {
    add(
      'member',
      '착용 멤버',
      source.book.members.map((m) => [m.id, m.name]),
      source.book.members[0].id,
    )
    add('name', '상품명')
    add('setId', '세트 ID')
    const price = add('price', '가격 (원)', null, '0', 'number')
    price.min = '0'
    price.max = '1000000000'
    price.step = '1'
  }
  function art(key, label) {
    const options = Object.keys(source.pictures).map((p) => [p, p.split('/').pop()])
    const input = add(key, label, options, song ? source.book.songs[0][key] : '')
    const img = el('img', '', { alt: label, width: 160 })
    function refresh() {
      img.hidden = !input.value
      if (input.value) img.src = source.pictures[input.value]
    }
    input.onchange = refresh
    refresh()
    const upload = createAsset((name) => {
      if (![...input.options].some((o) => o.value === name))
        input.add(new Option(name.split('/').pop(), name))
      input.value = name
      refresh()
      status('새 그림 선택됨 · 등록하면 함께 저장됩니다')
    })
    const area = el('div', '')
    area.append(img, fieldLabel(label + ' 업로드', upload))
    form.append(area)
  }
  art('art', song ? '원안 그림' : '상품 그림')
  if (song) art('artRevised', '편곡 그림')
  const buttons = el('div', '', { className: 'bar' })
  buttons.append(
    el('button', editing ? '수정 저장' : '등록 저장', { type: 'submit', className: 'primary' }),
    action('취소', render),
  )
  form.append(buttons)
  form.onsubmit = (e) => {
    e.preventDefault()
    const record = { kind }
    for (const [key, input] of Object.entries(inputs)) {
      record[key] = key === 'price' ? input.valueAsNumber : input.value.trim()
      if (record[key] === '' || /[<>]/.test(record[key])) return status('빈 값과 꺾쇠를 확인하세요', true)
    }
    if (!editing && items().some((r) => r.id === record.id)) return status('등록 ID가 이미 있습니다', true)
    const key = 'item/' + record.id,
      before = source.book.items[record.id] ?? null
    if (JSON.stringify(before) === JSON.stringify(record)) changes.delete(key)
    else changes.set(key, { id: key, before, after: record })
    save()
    render()
  }
  content.replaceChildren(form)
  id.focus()
}
function entry(r, review = false) {
  const card = el('article', '')
  const info = el('div', '')
  const live = source.book.live[r.id]
  const state = !live
    ? '검토 대기'
    : Object.keys(r).some((key) => live[key] !== r[key])
      ? '수정안 검토 대기'
      : '공개본 일치'
  info.append(
    el('strong', r.title ?? r.name),
    el('small', r.id + ' · ' + state),
    el('small', r.kind === 'song' ? r.line : r.member + ' · ' + r.price.toLocaleString() + '원'),
  )
  const change = changes.get('item/' + r.id)
  if (change) {
    card.className = 'changed'
    for (const key of Object.keys(r))
      if (change.before?.[key] !== r[key])
        info.append(el('small', key + ' · ' + (change.before?.[key] ?? '신규') + ' → ' + r[key]))
    card.append(
      action('원래대로', () => {
        changes.delete(change.id)
        save()
        render()
      }),
    )
  }
  card.prepend(el('img', '', { width: 100, alt: '', src: source.pictures[r.art] }), info)
  if (!review && state !== '공개본 일치') {
    const help = el('details', '')
    help.append(
      el('summary', '승인 절차'),
      el('p', '등록 파일을 반영하고 검토를 마친 담당자만 실행하세요.'),
      el(
        'code',
        'node studio/cli.mjs approve ' +
          r.id +
          (r.kind === 'product' ? ' --approved-art-matched' : ' --approved-song'),
      ),
    )
    info.append(help)
  }
  if (!review)
    card.append(
      action('수정', () => register(r.kind, r)),
      action('복제', () => register(r.kind, r, true)),
    )
  return card
}
function desk(group) {
  const song = group === '곡 등록'
  if (song || group === '상품 등록') {
    const kind = song ? 'song' : 'product'
    $('hint').textContent = song
      ? '기준 데모의 판정과 대사 구조를 사용합니다. 등록 후 별도 승인을 거쳐 게임에 공개합니다.'
      : '등록은 검토 대기 상태입니다. 그림 대조와 승인 전에는 진열되지 않습니다.'
    content.append(action(song ? '＋ 새 곡' : '＋ 새 상품', () => register(kind)))
    if (song)
      for (const demo of source.book.songs) {
        const card = el('article', '')
        card.append(
          el('strong', demo.title),
          el('small', '기본 데모 · ' + demo.id),
          action('기준으로 사용', () => register('song', { ...demo, template: demo.id }, true)),
        )
        content.append(card)
      }
    for (const r of items().filter((x) => x.kind === kind)) content.append(entry(r))
    return
  }
  if (group === '이미지') {
    $('hint').textContent =
      '두 사람 그림과 스튜디오 등록 자료의 사용처입니다. 새 그림은 사용처에서 올리면 그 항목에만 연결됩니다.'
    const grid = el('div', '', { className: 'gallery' })
    for (const [path, url] of Object.entries(source.pictures)) {
      const tile = el('div', '')
      tile.append(el('img', '', { src: url, loading: 'lazy', alt: path }), el('small', path.split('/').pop()))
      for (const f of pictureFields())
        if ((changes.get(f.id)?.after ?? f.value) === path)
          tile.append(
            action(f.label, () => {
              $('search').value = f.id
              render()
            }),
          )
      for (const r of [...items(), ...source.book.songs])
        if ([r.art, r.artRevised].includes(path))
          tile.append(action(r.name ?? r.title, () => show(r.kind === 'product' ? '상품 등록' : '곡 등록')))
      grid.append(tile)
    }
    content.append(grid)
    return
  }
  if (group === '관계도') {
    $('hint').textContent =
      '두 사람을 선택하면 해당 그림과 방향별 말높이를 함께 수정할 수 있습니다. 호칭은 대화 지시문에 적용하며, 비우면 나이에 따른 기본 호칭을 씁니다. 기존 대사는 유지됩니다.'
    const pairs = pictureFields(),
      bar = el('div', '', { className: 'bar' }),
      view = el('div', '')
    function pick(pair) {
      const ids = pair.path[1].split('|')
      view.replaceChildren()
      for (const f of fields.filter(
        (f) =>
          f.path[1] === pair.path[1] ||
          (f.type === 'address' && ids.every((id) => f.path[0].split('>').includes(id))) ||
          (f.type === 'tone' && ids.every((id) => f.path.at(-1).split('>').includes(id))),
      ))
        view.append(row(f))
      for (const b of bar.children) b.setAttribute('aria-pressed', String(b.dataset.key === pair.id))
    }
    for (const pair of pairs) {
      const button = action(pair.label.replace(/ 그림$/, ''), () => pick(pair))
      button.dataset.key = pair.id
      bar.append(button)
    }
    pick(pairs[0])
    content.append(bar, view)
    return
  }
  if (group === '채널 연결') {
    if (source.embedded) {
      $('hint').textContent = '제작 설정과 이벤트 맵의 변경 파일은 따로 저장합니다.'
      content.append(action('이벤트 맵으로 돌아가기', () => parent.postMessage('studio:close', '*')))
      if (source.people) content.append(action('인물 명부', () => parent.postMessage('studio:people', '*')))
      return
    }
    $('hint').textContent =
      '인물·채널은 #484에서 관리합니다. 이곳은 기존 원본을 바꾸지 않고 편집 도구로 연결합니다.'
    for (const [title, url] of [
      ['EVENT · 이벤트 맵', 'https://360-degree-parallax.github.io/debut/play/events.html'],
      ['CHARACTER · LINK · PULSE · NOVEL (#484)', 'https://github.com/360-degree-parallax/debut/pull/484'],
    ]) {
      const card = el('article', '')
      card.append(el('a', title, { href: url, target: '_blank', rel: 'noopener noreferrer' }))
      content.append(card)
    }
    return
  }
  $('hint').textContent = '분야별 항목과 변경 내역입니다. 승인 대기 등록은 본편에 자동으로 공개되지 않습니다.'
  for (const [name, tabs] of Object.entries({
    ...Object.fromEntries(
      [...new Set(fields.map((f) => f.extension).filter(Boolean))].map((key) => [
        key.toUpperCase() + ' · 추가 설정',
        [...new Set(fields.filter((f) => f.extension === key).map((f) => f.group))],
      ]),
    ),
    'CHARACTER · 인물 관계': ['관계도', '인물 관계', '호칭과 말투', '두 사람 그림'],
    'GAME · 운영과 검증': ['게임 규칙', '성장과 평가', '공연 운영', '자동 플레이 비교'],
    'MUSIC · 음원': ['곡 등록', '곡명', '배경음'],
    'SHOP · 상점': ['상품 등록', '의상'],
    'ASSET · 제작 자료': ['이미지', '화면 문구', '채널 연결'],
    'SYSTEM · 검토': ['변경 검토'],
  })) {
    const card = el('article', '')
    card.append(el('strong', name))
    for (const tab of tabs) card.append(action(tab, () => show(tab)))
    content.append(card)
  }
}
