import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import PaperPlane from '../game/PaperPlane.jsx'

const INTRO_DURATION = 2.65 // Under 3 seconds!

const _pos = new THREE.Vector3()
const _next = new THREE.Vector3()
const _proj = new THREE.Vector3()

// Evaluate the plane's flight path across SUJAN (L->R), swoop down, KHAN (R->L), then ease to orbit start
function sampleFlight(t, layout, orbitStart, out) {
  const { leftX, rightX, sujanY, khanY, barY } = layout
  const entryX = leftX - 1.4
  const exitX = rightX + 0.9

  if (t <= 0.44) {
    // Pass 1: left -> right across SUJAN
    const u = t / 0.44
    out.set(
      THREE.MathUtils.lerp(entryX, exitX, u),
      sujanY + Math.sin(u * Math.PI) * 0.14,
      0.42
    )
  } else if (t <= 0.56) {
    // Smooth banked U-turn arc down on the right side
    const u = (t - 0.44) / 0.12
    const angle = Math.PI * 0.5 - u * Math.PI
    const midY = (sujanY + khanY) * 0.5
    const ry = Math.max(0.45, (sujanY - khanY) * 0.5)
    out.set(
      exitX + Math.cos(angle) * 0.65,
      midY + Math.sin(angle) * ry,
      0.48 + Math.sin(u * Math.PI) * 0.25
    )
  } else if (t <= 0.88) {
    // Pass 2: right -> left across KHAN
    const u = (t - 0.56) / 0.32
    out.set(
      THREE.MathUtils.lerp(exitX, leftX - 0.5, u),
      khanY + Math.sin(u * Math.PI) * 0.12,
      0.42
    )
  } else {
    // Graceful swoop out to the circling orbit start
    const u = (t - 0.88) / 0.12
    const e = u * u * (3 - 2 * u)
    const sx = leftX - 0.5
    const sy = THREE.MathUtils.lerp(khanY, barY, 0.35)
    out.set(
      THREE.MathUtils.lerp(sx, orbitStart.x, e),
      THREE.MathUtils.lerp(sy, orbitStart.y, e) + Math.sin(u * Math.PI) * 0.55,
      THREE.MathUtils.lerp(0.42, orbitStart.z, e)
    )
  }
  return out
}

// Evaluate gentle non-overlapping orbit beside (desktop) or above (phone) SUJAN KHAN
function sampleOrbit(orbitTime, layout, out) {
  if (layout.wide) {
    // Open sky right side beside the name, comfortably clear of edges & chapter dots
    const rx = Math.min(0.56, Math.max(0.28, (layout.rightBound - layout.rightX) * 0.25))
    const cx = Math.min(layout.rightBound - rx - 0.95, layout.rightX + rx + 0.52)
    const cy = layout.sujanY * 0.58 + layout.centerY * 0.42
    const ry = Math.min(0.58, layout.height * 0.28)
    out.set(
      cx + Math.cos(orbitTime * 0.85) * rx,
      cy + Math.sin(orbitTime * 0.85) * ry,
      0.34 + Math.sin(orbitTime * 0.85) * 0.2
    )
  } else {
    // Phone: open sky band cleanly ABOVE "SUJAN", below the navbar
    const topSpace = layout.topBound - (layout.centerY + layout.height * 0.5)
    const cy = layout.centerY + layout.height * 0.5 + Math.max(0.55, topSpace * 0.52)
    const rx = Math.min(1.15, layout.width * 0.42)
    const ry = Math.min(0.28, Math.max(0.14, topSpace * 0.18))
    out.set(
      Math.cos(orbitTime * 0.9) * rx,
      cy + Math.sin(orbitTime * 1.8) * ry,
      0.32 + Math.sin(orbitTime * 0.9) * 0.16
    )
  }
  return out
}

export default function HeroPlane({
  heroLayoutRef,
  introProgressRef,
  progressRef,
  hotspotRef,
  skipIntro,
  reducedMotion,
  hovered,
}) {
  const groupRef = useRef()
  const planeRef = useRef()
  const trailRef = useRef()
  const trailCount = 28
  const trailHistory = useRef([])
  const elapsedRef = useRef(skipIntro || reducedMotion ? INTRO_DURATION : 0)
  const orbitTimeRef = useRef(0)
  const orbitStartRef = useRef(new THREE.Vector3(2.8, 0.8, 0.35))
  const { camera, gl } = useThree()

  const trailGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(trailCount * 3), 3))
    return g
  }, [])

  useEffect(() => () => trailGeo.dispose(), [trailGeo])

  // Sync introProgressRef immediately on mount when skipping flight
  useEffect(() => {
    if (skipIntro || reducedMotion) {
      introProgressRef.current = 1
      elapsedRef.current = INTRO_DURATION
    } else {
      introProgressRef.current = 0
      elapsedRef.current = 0
      trailHistory.current = []
    }
  }, [skipIntro, reducedMotion, introProgressRef])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const layout = heroLayoutRef.current
    const group = groupRef.current
    const plane = planeRef.current
    if (!layout || !group || !plane) return

    // Fade out gently as the user scrolls past the hero
    const scrollProg = progressRef.current
    const visibility = THREE.MathUtils.clamp(1 - scrollProg / 0.12, 0, 1)
    group.visible = visibility > 0.02

    sampleOrbit(0, layout, orbitStartRef.current)

    let introDone = false
    if (reducedMotion || skipIntro) {
      introDone = true
      introProgressRef.current = 1
      sampleOrbit(0.4, layout, _pos)
      sampleOrbit(0.46, layout, _next)
    } else if (elapsedRef.current < INTRO_DURATION) {
      elapsedRef.current = Math.min(INTRO_DURATION, elapsedRef.current + dt)
      const u = elapsedRef.current / INTRO_DURATION
      introProgressRef.current = u
      sampleFlight(u, layout, orbitStartRef.current, _pos)
      sampleFlight(Math.min(1, u + 0.015), layout, orbitStartRef.current, _next)
    } else {
      introDone = true
      introProgressRef.current = 1
      orbitTimeRef.current += dt * (hovered ? 0.35 : 1.0)
      sampleOrbit(orbitTimeRef.current, layout, _pos)
      sampleOrbit(orbitTimeRef.current + 0.08, layout, _next)
    }

    // Orient origami nose (-Z) along flight velocity direction
    const dx = _next.x - _pos.x
    const dy = _next.y - _pos.y
    const dz = _next.z - _pos.z
    plane.position.copy(_pos)

    if (Math.hypot(dx, dy, dz) > 0.0001) {
      // Yaw around Y so local -Z points toward (dx, dz), plus gentle pitch & bank
      const targetYaw = Math.atan2(-dx, -dz)
      const flat = Math.hypot(dx, dz) || 0.001
      const targetPitch = THREE.MathUtils.clamp(Math.atan2(dy, flat), -0.55, 0.55)
      const targetRoll = THREE.MathUtils.clamp(-dx * 1.4, -0.55, 0.55)
      plane.rotation.order = 'YXZ'
      if (reducedMotion) {
        plane.rotation.set(0.08, Math.PI * -0.55, -0.18)
      } else {
        plane.rotation.set(targetPitch, targetYaw, targetRoll)
      }
    }

    const basePlaneScale = layout.wide ? (hovered ? 0.44 : 0.38) : hovered ? 0.35 : 0.30
    const nextScale = THREE.MathUtils.damp(plane.scale.x, basePlaneScale * visibility, 8, dt)
    plane.scale.setScalar(Math.max(0.001, nextScale))

    // Crisp fading ribbon trail behind the plane during writing flight (and soft short wisp in orbit)
    if (trailRef.current) {
      if (reducedMotion || visibility < 0.05) {
        trailRef.current.visible = false
      } else {
        trailRef.current.visible = true
        const hist = trailHistory.current
        hist.unshift(_pos.x, _pos.y, _pos.z)
        const maxLen = introDone ? 12 : trailCount
        if (hist.length > maxLen * 3) hist.length = maxLen * 3
        const arr = trailGeo.attributes.position.array
        for (let i = 0; i < trailCount; i++) {
          const srcIdx = Math.min(i * 3, Math.max(0, hist.length - 3))
          arr[i * 3] = hist.length >= 3 ? hist[srcIdx] : _pos.x
          arr[i * 3 + 1] = hist.length >= 3 ? hist[srcIdx + 1] : _pos.y
          arr[i * 3 + 2] = hist.length >= 3 ? hist[srcIdx + 2] : _pos.z
        }
        trailGeo.attributes.position.needsUpdate = true
        trailRef.current.material.opacity = (introDone ? 0.32 : 0.72) * visibility
      }
    }

    // Sync accessible HTML hover/click hotspot button directly over the 3D plane
    const hotspot = hotspotRef?.current
    if (hotspot) {
      if (visibility < 0.15) {
        hotspot.style.opacity = '0'
        hotspot.style.pointerEvents = 'none'
      } else {
        const winW = gl.domElement.clientWidth || window.innerWidth || 1
        const winH = gl.domElement.clientHeight || window.innerHeight || 1
        _proj.copy(_pos).project(camera)
        const sx = (_proj.x * 0.5 + 0.5) * winW
        const sy = (-_proj.y * 0.5 + 0.5) * winH
        hotspot.style.opacity = String(visibility)
        hotspot.style.pointerEvents = introDone || elapsedRef.current > 0.35 ? 'auto' : 'none'
        hotspot.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`
      }
    }
  })

  return (
    <group ref={groupRef}>
      <hemisphereLight args={['#FFFDF7', '#DCEEF8', 1.35]} />
      <directionalLight position={[6, 10, 10]} intensity={1.05} color="#FFFDF5" />
      <PaperPlane planeRef={planeRef} reducedMotion={reducedMotion} />
      <line ref={trailRef} geometry={trailGeo}>
        <lineBasicMaterial color="#1E6FA8" transparent opacity={0.65} depthWrite={false} />
      </line>
    </group>
  )
}
