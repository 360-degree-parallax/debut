export function mountStudio(show, people) {
  const page = document.getElementById('studio-page')
  if (!page) return
  const open = document.createElement('button')
  open.textContent = '제작 설정'
  document.querySelector('header.top nav.tabs').append(open)
  const dialog = document.createElement('dialog')
  dialog.className = 'studio-editor'
  dialog.setAttribute('aria-label','제작 설정')
  const close = document.createElement('button')
  close.textContent = '이벤트 맵으로 돌아가기 · Esc'
  close.onclick = () => dialog.close()
  const frame = document.createElement('iframe')
  frame.title = '제작 설정'
  dialog.append(close, frame)
  document.body.append(dialog)
  open.onclick = () => {
    if (!frame.hasAttribute('srcdoc')) frame.srcdoc = JSON.parse(page.textContent)
    dialog.showModal()
  }
  window.addEventListener('message', ({source,data}) => {
    if (!dialog.open || source !== frame.contentWindow) return
    if (data === 'studio:close') dialog.close()
    if (people && data === 'studio:people') {
      dialog.close()
      show('데이터베이스')
      Array.from(document.querySelectorAll('.dbtabs button')).find(b=>b.textContent.trim()==='인물 명부')?.click()
    }
  })
}
