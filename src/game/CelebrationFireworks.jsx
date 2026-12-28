import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { skyAudio } from './sound.js'

const BURSTS = 5
const PER_BURST = 24
const TOTAL = BURSTS * PER_BURST

export default function CelebrationFireworks({ active, flightRef, paused, reducedMotion }) {
  const meshRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const lastPopRef = useRef(0)

  const data = useMemo(() => {
    const palette = ['#1E6FA8', '#12324A', '#F8F5EC', '#BFE2F5']
    const items = []
    for (let b = 0; b < BURSTS; b++) {
      const angle = (b / BURSTS) * Math.PI * 2
      const ox = Math.cos(angle) * 28
      const oz = Math.sin(angle) * 28 - 18
      const oy = 10 + (b % 3) * 8
      for (let k = 0; k < PER_BURST; k++) {
        const phi = Math.acos(1 - (2 * (k + 0.5)) / PER_BURST)
        const theta = Math.PI * (1 + Math.sqrt(5)) * k
        items.push({
          burst: b,
          phaseOffset: b * 0.21,
          ox,
          oy,
          oz,
          dx: Math.sin(phi) * Math.cos(theta),
          dy: Math.sin(phi) * Math.sin(theta),
          dz: Math.cos(phi),
          speed: 9 + (k % 4) * 2.1,
          color: palette[(b + k) % palette.length],
        })
      }
    }
    return items
  }, [])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const c = new THREE.Color()
    data.forEach((d, i) => {
      c.set(d.color)
      mesh.setColorAt(i, c)
    })
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [data])

  useFrame(({ clock }) => {
    const mesh = meshRef.current
    if (!mesh) return
    if (!active) {
      mesh.visible = false
      return
    }
    mesh.visible = true
    if (paused) return

    const t = reducedMotion ? 0.45 : clock.elapsedTime
    const origin = flightRef.current.pos

    if (!reducedMotion && t - lastPopRef.current > 0.85) {
      lastPopRef.current = t
      skyAudio.playFireworkPop()
    }

    for (let i = 0; i < TOTAL; i++) {
      const d = data[i]
      const cycle = (t * 0.5 + d.phaseOffset) % 1.0
      const dist = cycle * d.speed
      dummy.position.set(
        origin.x + d.ox + d.dx * dist,
        Math.max(6, origin.y + d.oy + d.dy * dist - cycle * cycle * 6.5),
        origin.z + d.oz + d.dz * dist
      )
      const s = Math.max(0.01, Math.sin(cycle * Math.PI) * 0.72)
      dummy.scale.setScalar(s)
      dummy.rotation.set(t * 2 + i, t * 1.5, i)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[null, null, TOTAL]} visible={false} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial />
    </instancedMesh>
  )
}
