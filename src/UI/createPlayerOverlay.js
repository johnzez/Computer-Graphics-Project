export function createPlayerOverlay(parent, onPlay) {
  const overlay = document.createElement('section')
  overlay.className = 'player-overlay'
  overlay.setAttribute('aria-label', 'Game controls')

  const content = document.createElement('div')
  content.className = 'player-overlay__content'

  const title = document.createElement('p')
  title.className = 'player-overlay__eyebrow'
  title.textContent = 'ESCAPE THE MANSION'

  const playButton = document.createElement('button')
  playButton.className = 'player-overlay__button'
  playButton.type = 'button'
  playButton.textContent = 'Click to play'
  playButton.addEventListener('click', onPlay)

  const instructions = document.createElement('p')
  instructions.className = 'player-overlay__instructions'
  instructions.textContent = 'WASD - Move  ·  Mouse - Look'

  const sprintHint = document.createElement('p')
  sprintHint.className = 'player-overlay__sprint-hint'
  sprintHint.textContent = 'WASD + Shift - Sprint (hold Shift with a movement key)'

  const pauseHint = document.createElement('p')
  pauseHint.className = 'player-overlay__pause-hint'
  pauseHint.textContent = 'Press Escape to pause'

  content.append(title, playButton, instructions, sprintHint, pauseHint)
  overlay.append(content)

  const crosshair = document.createElement('div')
  crosshair.className = 'player-crosshair'
  crosshair.setAttribute('aria-hidden', 'true')

  parent.append(overlay, crosshair)

  return {
    setLocked(isLocked) {
      overlay.hidden = isLocked
      parent.classList.toggle('is-locked', isLocked)
    },
  }
}
