import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Ref } from 'vue'

/** Below this scale station names are too small to read, so a phone starts zoomed in instead. */
const FITS_WHOLE = 0.6
const MIN_READABLE = 0.8
const MAX_ZOOM = 3
const DRAG_SLOP = 6

/**
 * Pan with a drag, zoom with a pinch, the wheel or buttons. The map is drawn in
 * its own units inside a <g>; this owns that group's transform, so the page
 * around it never has to scroll.
 */
/** `homeX` is the map x a zoomed-in view starts centered on; the middle of the map by default. */
export function usePanZoom(container: Ref<HTMLElement | null>, width: number, height: number, homeX = width / 2) {
  const k = ref(1)
  const tx = ref(0)
  const ty = ref(0)
  const size = ref({ w: 0, h: 0 })
  const pointers = new Map<number, { x: number; y: number }>()
  let moved = 0
  let touched = false
  /** True while the whole map is on screen at the fit scale, so a resize should refit it. */
  let whole = false
  let observer: ResizeObserver | null = null

  const transform = computed(() => `translate(${tx.value} ${ty.value}) scale(${k.value})`)
  /** Whole map visible. Zooming out past this would only add empty space. */
  const fit = (): number => Math.min(size.value.w / width, size.value.h / height) || 1

  /** Keeps the map from being dragged off screen; centers it when it is smaller than the view. */
  function clamp(): void {
    const { w, h } = size.value
    const mw = width * k.value
    const mh = height * k.value
    tx.value = mw <= w ? (w - mw) / 2 : Math.min(0, Math.max(w - mw, tx.value))
    ty.value = mh <= h ? (h - mh) / 2 : Math.min(0, Math.max(h - mh, ty.value))
  }

  /** Whole map on a wide screen; on a phone, large enough to read, starting at the top. */
  function reset(): void {
    k.value = fit() >= FITS_WHOLE ? fit() : MIN_READABLE
    tx.value = size.value.w / 2 - homeX * k.value
    ty.value = 0
    touched = false
    whole = fit() >= FITS_WHOLE
    clamp()
  }

  function zoomAt(factor: number, cx: number, cy: number): void {
    const next = Math.min(MAX_ZOOM, Math.max(fit(), k.value * factor))
    const ratio = next / k.value
    tx.value = cx - (cx - tx.value) * ratio
    ty.value = cy - (cy - ty.value) * ratio
    k.value = next
    touched = true
    whole = false
    clamp()
  }

  /** Brings a map point to the upper middle of the view, clear of a half-height sheet. */
  function panTo(x: number, y: number): void {
    // Nothing to bring into view when the whole map is already showing.
    if (whole) return
    tx.value = size.value.w / 2 - x * k.value
    ty.value = size.value.h * 0.22 - y * k.value
    touched = true
    clamp()
  }

  const zoomBy = (factor: number): void => zoomAt(factor, size.value.w / 2, size.value.h / 2)

  function local(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const r = container.value?.getBoundingClientRect()
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) }
  }

  function onPointerDown(e: PointerEvent): void {
    if (pointers.size === 0) moved = 0
    pointers.set(e.pointerId, local(e))
  }

  function onPointerMove(e: PointerEvent): void {
    const prev = pointers.get(e.pointerId)
    if (!prev) return
    const now = local(e)
    const others = [...pointers.entries()].filter(([id]) => id !== e.pointerId).map(([, p]) => p)
    const other = others[0]
    if (other) {
      // Pinch: scale by the change in finger distance, about the midpoint.
      const before = Math.hypot(prev.x - other.x, prev.y - other.y)
      const after = Math.hypot(now.x - other.x, now.y - other.y)
      if (before > 0) zoomAt(after / before, (now.x + other.x) / 2, (now.y + other.y) / 2)
      moved += DRAG_SLOP
    } else {
      tx.value += now.x - prev.x
      ty.value += now.y - prev.y
      moved += Math.abs(now.x - prev.x) + Math.abs(now.y - prev.y)
      if (moved > DRAG_SLOP) touched = true
      clamp()
    }
    pointers.set(e.pointerId, now)
  }

  function onPointerUp(e: PointerEvent): void {
    pointers.delete(e.pointerId)
  }

  function onWheel(e: WheelEvent): void {
    const p = local(e)
    zoomAt(Math.exp(-e.deltaY * 0.0015), p.x, p.y)
  }

  /** True when the gesture that just ended was a drag, so its click should be ignored. */
  const wasDrag = (): boolean => moved > DRAG_SLOP

  onMounted(() => {
    const el = container.value
    if (!el || typeof ResizeObserver === 'undefined') return
    observer = new ResizeObserver(() => {
      size.value = { w: el.clientWidth, h: el.clientHeight }
      if (touched && !whole) clamp()
      else reset()
    })
    observer.observe(el)
  })
  onBeforeUnmount(() => observer?.disconnect())

  return { k, transform, zoomBy, panTo, reset, wasDrag, onPointerDown, onPointerMove, onPointerUp, onWheel }
}
