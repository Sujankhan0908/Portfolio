import { useCallback, useRef } from 'react'

export default function TouchJoystick({ steerRef, boostingRef }) {
  const baseRef = useRef(null)
  const knobRef = useRef(null)
  const activeId = useRef(null)
  const maxR = 38

  const updateStick = useCallback(
    (clientX, clientY) => {
      const base = baseRef.current
      const knob = knobRef.current
      if (!base || !knob) return
      const rect = base.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      let dx = clientX - cx
      let dy = clientY - cy
      const d = Math.hypot(dx, dy)
      if (d > maxR) {
        dx = (dx / d) * maxR
        dy = (dy / d) * maxR
      }
      knob.style.transform = `translate3d(${dx}px, ${dy}px, 0)`
      steerRef.current.x = dx / maxR
      steerRef.current.y = -dy / maxR
    },
    [steerRef]
  )

  const resetStick = useCallback(() => {
    activeId.current = null
    if (knobRef.current) knobRef.current.style.transform = 'translate3d(0px, 0px, 0)'
    steerRef.current.x = 0
    steerRef.current.y = 0
  }, [steerRef])

  return (
    <div className="si-touch-controls">
      <div
        ref={baseRef}
        className="si-joystick"
        aria-label="Touch steering joystick"
        onPointerDown={(e) => {
          e.stopPropagation()
          activeId.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          updateStick(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          if (activeId.current !== e.pointerId) return
          e.stopPropagation()
          updateStick(e.clientX, e.clientY)
        }}
        onPointerUp={(e) => {
          if (activeId.current !== e.pointerId) return
          e.stopPropagation()
          resetStick()
        }}
        onPointerCancel={resetStick}
      >
        <div ref={knobRef} className="si-joystick-knob" />
      </div>

      <button
        type="button"
        className="si-boost-btn"
        aria-label="Hold to boost"
        onPointerDown={(e) => {
          e.stopPropagation()
          boostingRef.current = true
        }}
        onPointerUp={(e) => {
          e.stopPropagation()
          boostingRef.current = false
        }}
        onPointerLeave={() => {
          boostingRef.current = false
        }}
        onPointerCancel={() => {
          boostingRef.current = false
        }}
      >
        Boost
      </button>
    </div>
  )
}
