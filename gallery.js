document.querySelectorAll('.photos').forEach(setupPhotos)

function setupPhotos(box) {
  const imgs = [...box.querySelectorAll('img')]
  if (!imgs.length) return

  const track = document.createElement('div')
  track.className = 'photos-track'
  track.append(...imgs)
  box.append(track)
  if (imgs.length < 2) return

  const title = box.closest('.work')?.querySelector('h3')
  box.setAttribute('role', 'group')
  box.setAttribute('aria-label', (title ? title.textContent.trim() : 'project') + ' photos')

  const prev = makeButton('Previous photo', () => goTo(current() - 1))
  prev.className = 'photo-btn prev'
  prev.textContent = '‹'

  const next = makeButton('Next photo', () => goTo(current() + 1))
  next.className = 'photo-btn next'
  next.textContent = '›'

  const dotRow = document.createElement('div')
  dotRow.className = 'photo-dots'
  const dots = imgs.map((img, i) => makeButton(`Photo ${i + 1} of ${imgs.length}`, () => goTo(i)))
  dotRow.append(...dots)
  box.append(prev, next, dotRow)

  function current() {
    return Math.round(track.scrollLeft / track.clientWidth) || 0
  }

  function goTo(i) {
    i = Math.max(0, Math.min(i, imgs.length - 1))
    track.scrollTo({ left: i * track.clientWidth })
  }

  function update() {
    const now = current()
    prev.disabled = now === 0
    next.disabled = now === imgs.length - 1
    dots.forEach((dot, i) => dot.setAttribute('aria-current', i === now))
  }

  track.addEventListener('scroll', () => requestAnimationFrame(update))
  box.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    goTo(current() + (e.key === 'ArrowRight' ? 1 : -1))
  })
  update()
}

function makeButton(label, onClick) {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.setAttribute('aria-label', label)
  btn.addEventListener('click', onClick)
  return btn
}
