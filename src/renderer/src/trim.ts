import './index.css'

let filePath = ''
let duration = 0
let inTime = 0
let outTime = 0
let dragging: 'in' | 'out' | 'seek' | null = null

const video      = document.getElementById('video')      as HTMLVideoElement
const track      = document.getElementById('track')      as HTMLDivElement
const inHandle   = document.getElementById('in-handle')  as HTMLDivElement
const outHandle  = document.getElementById('out-handle') as HTMLDivElement
const selection  = document.getElementById('selection')  as HTMLDivElement
const playhead   = document.getElementById('playhead')   as HTMLDivElement
const inDisplay  = document.getElementById('in-display') as HTMLSpanElement
const outDisplay = document.getElementById('out-display')as HTMLSpanElement
const selDisplay = document.getElementById('sel-display')as HTMLSpanElement
const btnPlay    = document.getElementById('btn-play')   as HTMLButtonElement
const btnExport  = document.getElementById('btn-export') as HTMLButtonElement
const btnCancel  = document.getElementById('btn-cancel') as HTMLButtonElement
const statusEl   = document.getElementById('status')     as HTMLParagraphElement

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

function fmt(s: number): string {
  const m   = Math.floor(s / 60).toString().padStart(2, '0')
  const sec = Math.floor(s % 60).toString().padStart(2, '0')
  const t   = Math.floor((s % 1) * 10)
  return `${m}:${sec}.${t}`
}

// ---------------------------------------------------------------------------
// Timeline rendering
// ---------------------------------------------------------------------------

function pct(t: number) { return duration > 0 ? (t / duration) * 100 : 0 }

function renderTimeline() {
  const ip = pct(inTime)
  const op = pct(outTime)
  inHandle.style.left          = `${ip}%`
  outHandle.style.left         = `${op}%`
  selection.style.left         = `${ip}%`
  selection.style.width        = `${op - ip}%`
  inDisplay.textContent        = fmt(inTime)
  outDisplay.textContent       = fmt(outTime)
  selDisplay.textContent       = `${fmt(outTime - inTime)} selected`
}

function renderPlayhead() {
  playhead.style.left = `${pct(video.currentTime)}%`
}

function timeAtX(clientX: number): number {
  const r = track.getBoundingClientRect()
  return Math.max(0, Math.min(duration, ((clientX - r.left) / r.width) * duration))
}

// ---------------------------------------------------------------------------
// Mouse — drag handles and click-to-seek
// ---------------------------------------------------------------------------

inHandle.addEventListener('mousedown',  (e) => { dragging = 'in';  e.preventDefault() })
outHandle.addEventListener('mousedown', (e) => { dragging = 'out'; e.preventDefault() })

track.addEventListener('mousedown', (e) => {
  if (e.target === inHandle || e.target === outHandle) return
  dragging = 'seek'
  video.currentTime = Math.max(inTime, Math.min(outTime, timeAtX(e.clientX)))
  e.preventDefault()
})

document.addEventListener('mousemove', (e) => {
  if (!dragging) return
  const t = timeAtX(e.clientX)
  if (dragging === 'in') {
    inTime = Math.max(0, Math.min(t, outTime - 0.1))
    video.currentTime = inTime
    renderTimeline()
  } else if (dragging === 'out') {
    outTime = Math.min(duration, Math.max(t, inTime + 0.1))
    video.currentTime = outTime
    renderTimeline()
  } else if (dragging === 'seek') {
    video.currentTime = Math.max(inTime, Math.min(outTime, t))
    renderPlayhead()
  }
})

document.addEventListener('mouseup', () => { dragging = null })

// ---------------------------------------------------------------------------
// Video events
// ---------------------------------------------------------------------------

video.addEventListener('loadedmetadata', () => {
  duration = video.duration
  inTime   = 0
  outTime  = duration
  renderTimeline()
  renderPlayhead()
})

video.addEventListener('timeupdate', () => {
  if (dragging) return
  if (video.currentTime >= outTime) {
    video.pause()
    video.currentTime = outTime
  }
  renderPlayhead()
})

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

btnPlay.addEventListener('click', () => {
  if (video.paused) {
    if (video.currentTime >= outTime) video.currentTime = inTime
    video.play()
    btnPlay.textContent = '⏸ Pause'
  } else {
    video.pause()
    btnPlay.textContent = '▶ Preview'
  }
})

video.addEventListener('pause', () => { btnPlay.textContent = '▶ Preview' })
video.addEventListener('ended', () => { btnPlay.textContent = '▶ Preview' })

btnExport.addEventListener('click', async () => {
  if (!filePath) return
  btnExport.disabled    = true
  btnExport.textContent = 'Exporting…'
  statusEl.textContent  = ''
  try {
    const out = await window.api.saveTrimmed(filePath, inTime, outTime)
    statusEl.textContent  = `Trimmed copy saved → ${out}`
    btnExport.textContent = '✓ Done'
  } catch (e) {
    statusEl.textContent  = `Error: ${e}`
    btnExport.disabled    = false
    btnExport.textContent = '✂️ Export Trimmed'
  }
})

btnCancel.addEventListener('click', () => window.close())

// ---------------------------------------------------------------------------
// Receive file path from main process
// ---------------------------------------------------------------------------

window.api.onTrimFile((path) => {
  filePath              = path
  video.src             = `file://${path}`
  statusEl.textContent  = 'Original is already saved — export creates a separate trimmed copy.'
  btnExport.disabled    = false
  btnExport.textContent = '✂️ Export Trimmed'
  btnPlay.textContent   = '▶ Preview'
})
