type Tool = 'pen' | 'arrow' | 'rect' | 'highlight' | 'laser'

interface Stroke {
  tool: Tool
  color: string
  lineWidth: number
  opacity: number
  points?: [number, number][]
  start?: [number, number]
  end?: [number, number]
}

const COLORS = ['#ff3b30', '#ff9f0a', '#ffd60a', '#30d158', '#0a84ff', '#ffffff']

const LINE_WIDTH: Record<Tool, number> = {
  pen: 3, arrow: 4, rect: 3, highlight: 22, laser: 0
}
const OPACITY: Record<Tool, number> = {
  pen: 1, arrow: 1, rect: 1, highlight: 0.35, laser: 0
}

let activeTool: Tool = 'pen'
let activeColor = '#ff3b30'
let strokes: Stroke[] = []
let drawing = false
let currentStroke: Stroke | null = null

const canvas = document.getElementById('canvas') as HTMLCanvasElement
const preview = document.getElementById('preview') as HTMLCanvasElement
const laser = document.getElementById('laser') as HTMLDivElement
const toolbar = document.getElementById('toolbar') as HTMLDivElement
const ctx = canvas.getContext('2d')!
const pCtx = preview.getContext('2d')!

function resize() {
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  preview.width = window.innerWidth
  preview.height = window.innerHeight
  redraw()
}
resize()
window.addEventListener('resize', resize)

// ---------------------------------------------------------------------------
// Toolbar wiring
// ---------------------------------------------------------------------------

function refreshToolbar() {
  document.querySelectorAll<HTMLElement>('[data-tool]').forEach((el) => {
    el.classList.toggle('active', el.dataset.tool === activeTool)
  })
  document.querySelectorAll<HTMLElement>('[data-color]').forEach((el) => {
    el.classList.toggle('active', el.dataset.color === activeColor)
  })
  preview.style.cursor = activeTool === 'laser' ? 'none' : 'crosshair'
}

document.querySelectorAll<HTMLElement>('[data-tool]').forEach((el) => {
  el.addEventListener('click', () => { activeTool = el.dataset.tool as Tool; refreshToolbar() })
})
document.querySelectorAll<HTMLElement>('[data-color]').forEach((el) => {
  el.addEventListener('click', () => { activeColor = el.dataset.color!; refreshToolbar() })
})
document.getElementById('btn-undo')!.addEventListener('click', undo)
document.getElementById('btn-clear')!.addEventListener('click', clearAll)
document.getElementById('btn-close')!.addEventListener('click', () => window.api.deactivateAnnotate())

refreshToolbar()

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------

function drawStroke(c: CanvasRenderingContext2D, s: Stroke) {
  c.save()
  c.strokeStyle = s.color
  c.fillStyle = s.color
  c.lineWidth = s.lineWidth
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.globalAlpha = s.opacity

  if (s.tool === 'pen' || s.tool === 'highlight') {
    const pts = s.points ?? []
    if (pts.length < 2) { c.restore(); return }
    c.beginPath()
    c.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1])
    c.stroke()
  } else if (s.tool === 'arrow' && s.start && s.end) {
    const [x1, y1] = s.start
    const [x2, y2] = s.end
    const angle = Math.atan2(y2 - y1, x2 - x1)
    const head = Math.max(16, s.lineWidth * 4)
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
    c.beginPath()
    c.moveTo(x2, y2)
    c.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6))
    c.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6))
    c.closePath(); c.fill()
  } else if (s.tool === 'rect' && s.start && s.end) {
    c.beginPath()
    c.strokeRect(s.start[0], s.start[1], s.end[0] - s.start[0], s.end[1] - s.start[1])
  }

  c.restore()
}

function redraw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  strokes.forEach((s) => drawStroke(ctx, s))
}

function undo() { strokes.pop(); redraw() }
function clearAll() { strokes = []; redraw() }

// ---------------------------------------------------------------------------
// Mouse — drawing
// ---------------------------------------------------------------------------

preview.addEventListener('mousedown', (e) => {
  if (activeTool === 'laser') return
  drawing = true
  currentStroke = {
    tool: activeTool, color: activeColor,
    lineWidth: LINE_WIDTH[activeTool], opacity: OPACITY[activeTool],
    points: activeTool === 'pen' || activeTool === 'highlight' ? [[e.clientX, e.clientY]] : undefined,
    start: activeTool === 'arrow' || activeTool === 'rect' ? [e.clientX, e.clientY] : undefined
  }
})

preview.addEventListener('mousemove', (e) => {
  if (activeTool === 'laser') {
    laser.style.left = `${e.clientX - 14}px`
    laser.style.top = `${e.clientY - 14}px`
    laser.style.opacity = '1'
    clearTimeout((laser as HTMLElement & { _t?: ReturnType<typeof setTimeout> })._t)
    ;(laser as HTMLElement & { _t?: ReturnType<typeof setTimeout> })._t =
      setTimeout(() => { laser.style.opacity = '0' }, 400)
    return
  }
  if (!drawing || !currentStroke) return
  if (currentStroke.points) currentStroke.points.push([e.clientX, e.clientY])
  else currentStroke.end = [e.clientX, e.clientY]
  pCtx.clearRect(0, 0, preview.width, preview.height)
  drawStroke(pCtx, currentStroke)
})

preview.addEventListener('mouseup', () => {
  if (!drawing || !currentStroke) return
  drawing = false
  const valid = currentStroke.points ? currentStroke.points.length >= 2 : !!currentStroke.end
  if (valid) { strokes.push(currentStroke); redraw() }
  pCtx.clearRect(0, 0, preview.width, preview.height)
  currentStroke = null
})

// ---------------------------------------------------------------------------
// Keyboard
// ---------------------------------------------------------------------------

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') window.api.deactivateAnnotate()
  if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) undo()
})

// ---------------------------------------------------------------------------
// Activation from main process
// ---------------------------------------------------------------------------

window.api.onAnnotateActivate(() => { toolbar.style.display = 'flex' })
window.api.onAnnotateDeactivate(() => { toolbar.style.display = 'none' })
