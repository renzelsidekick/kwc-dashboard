import { useCallback, useEffect, useRef, useState } from 'react'

// Areas that can be wider than the screen: the pipeline board and every table.
const SELECTOR = '.board, .table-wrap, .rf-spark'
const STEP = 0.8 // a button press scrolls 80% of the visible width

// Finds the wide area that takes up most of the screen right now. When none is
// in view (say the pipeline board is still further down), it picks the closest
// one, so the bar is there from the moment the page opens.
function findTarget(root) {
  if (!root) return null
  const vh = window.innerHeight
  let best = null
  let bestArea = 0
  let nearest = null
  let nearestGap = Infinity
  for (const el of root.querySelectorAll(SELECTOR)) {
    if (el.scrollWidth - el.clientWidth < 2) continue
    if (el.closest('.modal-backdrop, .modal')) continue
    const r = el.getBoundingClientRect()
    const visible = Math.min(r.bottom, vh) - Math.max(r.top, 0)
    if (visible > 40) {
      const area = visible * r.width
      if (area > bestArea) { best = el; bestArea = area }
    } else {
      const gap = r.top >= vh ? r.top - vh : -r.bottom
      if (gap < nearestGap) { nearest = el; nearestGap = gap }
    }
  }
  return best || nearest
}

// A scroll bar fixed to the bottom of the screen. It moves whichever board or
// table is in view left and right, so nobody has to scroll down to find the
// bar underneath it.
export default function BottomScroller({ rootRef, watch }) {
  const [state, setState] = useState(null)
  const targetRef = useRef(null)
  const trackRef = useRef(null)
  const drag = useRef(null)
  const frame = useRef(0)

  const measure = useCallback(() => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const el = findTarget(rootRef.current)
      if (targetRef.current !== el) {
        targetRef.current?.removeEventListener('scroll', measure)
        el?.addEventListener('scroll', measure, { passive: true })
        targetRef.current = el
      }
      if (!el) { setState(null); return }
      const r = el.getBoundingClientRect()
      const left = Math.max(r.left, 0)
      const right = Math.min(r.right, window.innerWidth)
      const max = el.scrollWidth - el.clientWidth
      setState({
        left,
        width: right - left,
        ratio: el.clientWidth / el.scrollWidth,
        pos: max > 0 ? el.scrollLeft / max : 0,
        atStart: el.scrollLeft <= 1,
        atEnd: el.scrollLeft >= max - 1,
      })
    })
  }, [rootRef])

  useEffect(() => {
    const root = rootRef.current
    measure()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    const resize = new ResizeObserver(measure)
    if (root) resize.observe(root)
    const changes = new MutationObserver(measure)
    if (root) changes.observe(root, { childList: true, subtree: true })
    return () => {
      cancelAnimationFrame(frame.current)
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
      resize.disconnect()
      changes.disconnect()
      targetRef.current?.removeEventListener('scroll', measure)
      targetRef.current = null
    }
  }, [measure, rootRef, watch])

  useEffect(() => {
    document.body.classList.toggle('has-bottom-scroller', Boolean(state))
    return () => document.body.classList.remove('has-bottom-scroller')
  }, [state])

  if (!state) return null

  const nudge = (dir) => {
    const el = targetRef.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * STEP, behavior: 'smooth' })
  }

  // Moves the board so the middle of the handle sits at the pointer.
  const scrollToPointer = (clientX, offset) => {
    const el = targetRef.current
    const track = trackRef.current
    if (!el || !track) return
    const t = track.getBoundingClientRect()
    const thumb = t.width * state.ratio
    const room = t.width - thumb
    if (room <= 0) return
    const pos = Math.min(Math.max((clientX - t.left - offset) / room, 0), 1)
    el.scrollLeft = pos * (el.scrollWidth - el.clientWidth)
  }

  const onTrackDown = (e) => {
    const track = trackRef.current
    if (!track) return
    const t = track.getBoundingClientRect()
    const thumb = t.width * state.ratio
    const thumbLeft = t.left + (t.width - thumb) * state.pos
    const onThumb = e.clientX >= thumbLeft && e.clientX <= thumbLeft + thumb
    const offset = onThumb ? e.clientX - thumbLeft : thumb / 2
    drag.current = { offset }
    track.setPointerCapture?.(e.pointerId)
    scrollToPointer(e.clientX, offset)
    e.preventDefault()
  }
  const onTrackMove = (e) => {
    if (drag.current) scrollToPointer(e.clientX, drag.current.offset)
  }
  const onTrackUp = (e) => {
    drag.current = null
    trackRef.current?.releasePointerCapture?.(e.pointerId)
  }

  const thumbWidth = `${Math.max(state.ratio * 100, 8)}%`
  const thumbLeft = `${(100 - Math.max(state.ratio * 100, 8)) * state.pos}%`

  return (
    <div className="bottom-scroller" style={{ left: state.left, width: state.width }} role="group" aria-label="Scroll left and right">
      <button type="button" className="bs-btn" onClick={() => nudge(-1)} disabled={state.atStart} aria-label="Scroll left">‹</button>
      <div
        className="bs-track"
        ref={trackRef}
        onPointerDown={onTrackDown}
        onPointerMove={onTrackMove}
        onPointerUp={onTrackUp}
        onPointerCancel={onTrackUp}
      >
        <div className="bs-thumb" style={{ width: thumbWidth, left: thumbLeft }} />
      </div>
      <button type="button" className="bs-btn" onClick={() => nudge(1)} disabled={state.atEnd} aria-label="Scroll right">›</button>
    </div>
  )
}
