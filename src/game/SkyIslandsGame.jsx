import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import * as THREE from 'three'
import SkyWorldScene from './SkyWorldScene.jsx'
import Islands from './Islands.jsx'
import Orbs from './Orbs.jsx'
import CelebrationFireworks from './CelebrationFireworks.jsx'
import IslandModal from './IslandModal.jsx'
import Minimap, { worldToMap } from './Minimap.jsx'
import TouchJoystick from './TouchJoystick.jsx'
import { ISLANDS, LAND_DISTANCE, ORBS } from './skyData.js'
import { skyAudio } from './sound.js'
import { PROFILE } from '../data/portfolio.js'

const _proj = new THREE.Vector3()

export default function SkyIslandsGame({ onSkip }) {
  const flightRef = useRef({
    pos: new THREE.Vector3(0, 14, 18),
    yaw: 0,
    pitch: 0,
    roll: 0,
    speed: 24,
    landing: false,
    landed: false,
    landT: 0,
    landStartPos: new THREE.Vector3(),
    landEndPos: new THREE.Vector3(),
    landStartPitch: 0,
    landStartRoll: 0,
    landStartYaw: 0,
    landStartSpeed: 0,
    onLandComplete: null,
    snapCamera: true,
  })
  const steerRef = useRef({ x: 0, y: 0 })
  const keysRef = useRef({})
  const boostingRef = useRef(false)
  const draggingRef = useRef(false)
  const lastMouseRef = useRef(0)
  const nearRef = useRef(null)
  const collectedSetRef = useRef(new Set())

  // Direct DOM refs for 60fps minimap arrow & distance markers (zero React re-renders!)
  const planeArrowRef = useRef(null)
  const orbDotRefs = useRef([])
  const markerRefs = useRef({})
  const visitedRef = useRef(new Set())

  const [paused, setPaused] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const [turningBack, setTurningBack] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  const [visitedIds, setVisitedIds] = useState([])
  const [collectedOrbIds, setCollectedOrbIds] = useState([])
  const [nearIsland, setNearIsland] = useState(null)
  const [activeIsland, setActiveIsland] = useState(null)
  const [showCelebration, setShowCelebration] = useState(false)
  const [celebrationShownOnce, setCelebrationShownOnce] = useState(false)

  useEffect(() => {
    visitedRef.current = new Set(visitedIds)
  }, [visitedIds])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onMq = (e) => setReducedMotion(e.matches)
    mq.addEventListener('change', onMq)

    const checkMob = () =>
      setIsMobile(window.innerWidth < 820 || window.matchMedia('(pointer: coarse)').matches)
    checkMob()
    window.addEventListener('resize', checkMob)
    return () => {
      mq.removeEventListener('change', onMq)
      window.removeEventListener('resize', checkMob)
      skyAudio.setEnabled(false)
    }
  }, [])

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev
      skyAudio.setEnabled(next)
      return next
    })
  }, [])

  const handleCollectOrb = useCallback((_, orbId) => {
    setCollectedOrbIds((prev) => (prev.includes(orbId) ? prev : [...prev, orbId]))
  }, [])

  const landOnIsland = useCallback(
    (island) => {
      if (!island) return
      const f = flightRef.current
      if (f.landing || activeIsland) return
      f.landing = true
      f.landed = false
      f.landT = 0
      f.landStartPos.copy(f.pos)
      f.landEndPos.set(
        island.x + island.landOffset.x,
        island.y + island.landOffset.y,
        island.z + island.landOffset.z
      )
      f.landStartPitch = f.pitch
      f.landStartRoll = f.roll
      f.landStartYaw = f.yaw
      f.landStartSpeed = f.speed
      f.onLandComplete = () => {
        skyAudio.playLand()
        setVisitedIds((prev) => (prev.includes(island.id) ? prev : [...prev, island.id]))
        setActiveIsland(island)
      }
    },
    [activeIsland]
  )

  // Fast travel smoothly from corner map right to an island's scenic approach
  const fastTravelTo = useCallback(
    (island) => {
      const f = flightRef.current
      setPaused(false)
      setShowCelebration(false)
      setActiveIsland(null)
      f.landing = false
      f.landed = false
      f.pos.set(island.x, island.y + 5.0, island.z + 17.5)
      f.yaw = 0
      f.pitch = -0.05
      f.roll = 0
      f.speed = 16
      f.snapCamera = true
      nearRef.current = island
      setNearIsland(island)
    },
    []
  )

  const takeOff = useCallback(() => {
    const f = flightRef.current
    f.landing = false
    f.landed = false
    f.speed = 22
    f.pos.y += 1.6
    setActiveIsland(null)
    if (visitedRef.current.size === ISLANDS.length && !celebrationShownOnce) {
      setCelebrationShownOnce(true)
      setShowCelebration(true)
    }
  }, [celebrationShownOnce])

  // Keyboard controls: WASD + Arrows steer, Space boost, E land, P pause, Esc close
  useEffect(() => {
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase()
      if (k === 'escape') {
        if (activeIsland) {
          takeOff()
          return
        }
        if (showCelebration) {
          setShowCelebration(false)
          return
        }
        if (paused) {
          setPaused(false)
          return
        }
      }
      if (k === 'p' && !activeIsland && !showCelebration) {
        setPaused((p) => !p)
        return
      }
      if (k === 'e' && !paused && !activeIsland && !showCelebration && nearRef.current) {
        landOnIsland(nearRef.current)
        return
      }
      if (k === ' ' && !activeIsland && !paused && !showCelebration) {
        boostingRef.current = true
        e.preventDefault()
      }
      keysRef.current[k] = true
    }
    const onKeyUp = (e) => {
      const k = e.key.toLowerCase()
      if (k === ' ') boostingRef.current = false
      keysRef.current[k] = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    let raf
    const syncKeys = () => {
      const k = keysRef.current
      const kx = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0)
      const ky = (k['w'] || k['arrowup'] ? 1 : 0) - (k['s'] || k['arrowdown'] ? 1 : 0)
      if (kx !== 0 || ky !== 0) {
        steerRef.current.x = kx
        steerRef.current.y = ky
      } else if (!draggingRef.current && !isMobile && performance.now() - lastMouseRef.current > 2400) {
        steerRef.current.x *= 0.94
        steerRef.current.y *= 0.94
      }
      raf = requestAnimationFrame(syncKeys)
    }
    raf = requestAnimationFrame(syncKeys)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [activeIsland, paused, showCelebration, landOnIsland, takeOff, isMobile])

  const handlePointer = useCallback(
    (e) => {
      if (paused || activeIsland || showCelebration) return
      lastMouseRef.current = performance.now()
      const w = window.innerWidth || 1
      const h = window.innerHeight || 1
      steerRef.current.x = Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1))
      steerRef.current.y = Math.max(-1, Math.min(1, 1 - (e.clientY / h) * 2))
    },
    [paused, activeIsland, showCelebration]
  )

  // Per-frame HUD sync (nearest island, minimap arrow, projected distance markers)
  const onFrameTick = useCallback((_, camera) => {
    const f = flightRef.current
    const winW = window.innerWidth || 1
    const winH = window.innerHeight || 1

    // 1. Minimap plane arrow
    const arrow = planeArrowRef.current
    if (arrow) {
      const mp = worldToMap(f.pos.x, f.pos.z)
      const deg = (-f.yaw * 180) / Math.PI
      arrow.style.transform = `translate3d(${mp.left}px, ${mp.top}px, 0) translate(-50%, -50%) rotate(${deg}deg)`
    }

    // 2. Nearest island check for landing prompt
    if (!f.landing && !f.landed) {
      let closest = null
      let bestD = LAND_DISTANCE
      for (const isl of ISLANDS) {
        const d = Math.hypot(f.pos.x - isl.x, f.pos.y - (isl.y + 2), f.pos.z - isl.z)
        if (d < bestD) {
          bestD = d
          closest = isl
        }
      }
      const prevId = nearRef.current?.id ?? null
      const nextId = closest?.id ?? null
      if (prevId !== nextId) {
        nearRef.current = closest
        setNearIsland(closest)
      }
    }

    // 3. Projected 2D distance markers for unvisited islands
    const visited = visitedRef.current
    for (const isl of ISLANDS) {
      const el = markerRefs.current[isl.id]
      if (!el) continue
      if (visited.has(isl.id)) {
        el.style.opacity = '0'
        continue
      }
      const dist = Math.round(
        Math.hypot(f.pos.x - isl.x, f.pos.y - isl.y, f.pos.z - isl.z)
      )
      _proj.set(isl.x, isl.y + 11.5, isl.z)
      _proj.project(camera)
      const behind = _proj.z > 1
      let sx = (_proj.x * 0.5 + 0.5) * winW
      let sy = (-_proj.y * 0.5 + 0.5) * winH
      if (behind) {
        sx = winW - sx
        sy = winH - 96
      }
      const mob = winW < 820
      const padX = mob ? 56 : 64
      const padTop = mob ? 116 : 86
      const padBottom = mob ? 206 : 112
      sx = Math.max(padX, Math.min(winW - padX, sx))
      sy = Math.max(padTop, Math.min(winH - padBottom, sy))
      el.style.opacity = dist < 16 ? '0' : '1'
      el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`
      const distSpan = el.querySelector('.si-marker-dist')
      if (distSpan) distSpan.textContent = `${dist}m`
    }
  }, [])

  const modalOpen = Boolean(activeIsland) || showCelebration
  const allVisited = visitedIds.length === ISLANDS.length

  return (
    <section
      className="sky-game"
      aria-label="Sky Islands open-world portfolio game"
      onPointerDown={(e) => {
        if (e.target.closest('button, a, .modal-card, .si-minimap, .si-touch-controls')) return
        if (isMobile) return
        draggingRef.current = true
        handlePointer(e)
      }}
      onPointerMove={(e) => {
        if (isMobile) return
        if (e.pointerType === 'mouse' || draggingRef.current) handlePointer(e)
      }}
      onPointerUp={() => {
        draggingRef.current = false
      }}
      onPointerCancel={() => {
        draggingRef.current = false
      }}
    >
      <div className="sky-game-canvas" aria-hidden="true">
        <Canvas
          camera={{ fov: 52, near: 0.25, far: 460 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <AdaptiveDpr />
          <SkyWorldScene
            flightRef={flightRef}
            steerRef={steerRef}
            boostingRef={boostingRef}
            paused={paused || modalOpen}
            reducedMotion={reducedMotion}
            isMobile={isMobile}
            onBoundaryChange={setTurningBack}
            onFrameTick={onFrameTick}
          >
            <Islands
              visitedIds={visitedIds}
              nearIslandId={nearIsland?.id ?? null}
              reducedMotion={reducedMotion}
              paused={paused}
            />
            <Orbs
              flightRef={flightRef}
              collectedSetRef={collectedSetRef}
              onCollect={handleCollectOrb}
              paused={paused || modalOpen}
              reducedMotion={reducedMotion}
            />
            <CelebrationFireworks
              active={allVisited}
              flightRef={flightRef}
              paused={paused}
              reducedMotion={reducedMotion}
            />
          </SkyWorldScene>
        </Canvas>
      </div>

      {/* Projected distance markers for unvisited islands */}
      {!modalOpen && !paused && (
        <div className="si-markers" aria-hidden="true">
          {ISLANDS.map((isl) => (
            <div
              key={isl.id}
              ref={(el) => {
                markerRefs.current[isl.id] = el
              }}
              className="si-marker"
            >
              <span>{isl.label}</span>
              <span className="si-marker-dist" />
            </div>
          ))}
        </div>
      )}

      {/* Always-available top HUD */}
      <header className="si-hud">
        <div className="si-brand-group">
          <div className="si-brand">
            <strong>Sky Islands</strong>
            <span>{PROFILE.shortName}</span>
          </div>
          <div className="si-stats" role="status" aria-live="polite">
            <span>{visitedIds.length} of {ISLANDS.length} islands</span>
            <span className="si-stat-sep" aria-hidden="true">·</span>
            <span>{collectedOrbIds.length} / {ORBS.length} orbs</span>
          </div>
        </div>

        <div className="si-controls">
          {allVisited && !modalOpen && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => setShowCelebration(true)}
            >
              Contact links
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setPaused((p) => !p)}
            disabled={modalOpen}
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={toggleSound}>
            {soundOn ? 'Sound on' : 'Sound off'}
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={onSkip}>
            Skip to portfolio →
          </button>
        </div>
      </header>

      {turningBack && !paused && !modalOpen && (
        <div className="si-edge-toast" role="status">
          Turning back gently toward the sky islands…
        </div>
      )}

      {/* Land prompt when near an island */}
      {nearIsland && !paused && !modalOpen && (
        <button
          type="button"
          className="si-land-prompt"
          onClick={() => landOnIsland(nearIsland)}
        >
          <span>{nearIsland.label}</span>
          <strong>{isMobile ? 'Tap to Land' : 'Press E or tap Land'}</strong>
        </button>
      )}

      {/* Corner clickable map for navigation & fast travel */}
      {!modalOpen && (
        <Minimap
          visitedIds={visitedIds}
          collectedOrbIds={collectedOrbIds}
          planeArrowRef={planeArrowRef}
          orbDotRefs={orbDotRefs}
          onFastTravel={fastTravelTo}
        />
      )}

      {/* Mobile touch joystick + boost */}
      {isMobile && !paused && !modalOpen && (
        <TouchJoystick steerRef={steerRef} boostingRef={boostingRef} />
      )}

      {paused && !modalOpen && (
        <div className="si-pause-overlay" role="dialog" aria-modal="true" aria-label="Game paused">
          <div className="modal-card">
            <h2>Paused</h2>
            <p className="body-text">
              {visitedIds.length} of {ISLANDS.length} islands visited · {collectedOrbIds.length} / {ORBS.length} orbs collected.
            </p>
            <div className="card-actions">
              <button type="button" className="btn btn-primary" onClick={() => setPaused(false)}>
                Resume flight
              </button>
              <button type="button" className="btn btn-ghost" onClick={onSkip}>
                Skip to portfolio
              </button>
            </div>
          </div>
        </div>
      )}

      <IslandModal
        island={activeIsland}
        visitedCount={visitedIds.length}
        totalCount={ISLANDS.length}
        onClose={takeOff}
        onSkip={onSkip}
      />

      {/* All-7-islands celebration & contact card */}
      {showCelebration && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="celebration-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCelebration(false)
          }}
        >
          <div className="modal-card">
            <div className="modal-top">
              <span className="chapter-tag">
                {ISLANDS.length} of {ISLANDS.length} islands found · {collectedOrbIds.length} / {ORBS.length} orbs
              </span>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowCelebration(false)}
                aria-label="Close celebration card"
              >
                ×
              </button>
            </div>
            <h2 id="celebration-title">You explored all Sky Islands!</h2>
            <p className="body-text">
              Feel free to reach out regarding internships, freelance work, collaborations, or
              creative 3D web projects.
            </p>
            <dl className="contact-list">
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={PROFILE.emailHref} className="inline-link">
                    {PROFILE.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>
                  <a href={PROFILE.phoneHref} className="inline-link">
                    {PROFILE.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{PROFILE.location}</dd>
              </div>
            </dl>
            <div className="card-actions">
              <a href={PROFILE.emailHref} className="btn btn-primary">
                Email me
              </a>
              <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="btn btn-ghost">
                LinkedIn <span aria-hidden="true">↗</span>
              </a>
              <a href={PROFILE.github} target="_blank" rel="noreferrer" className="btn btn-ghost">
                GitHub <span aria-hidden="true">↗</span>
              </a>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowCelebration(false)}
              >
                Keep flying
              </button>
              <button type="button" className="btn btn-ghost" onClick={onSkip}>
                Scroll portfolio →
              </button>
            </div>
          </div>
        </div>
      )}

      {!nearIsland && !modalOpen && !isMobile && (
        <p className="si-hint">Mouse, drag, or WASD to steer · Space to boost · E to land</p>
      )}
    </section>
  )
}
