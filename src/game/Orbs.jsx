import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ORBS } from './skyData.js'
import { skyAudio } from './sound.js'

export default function Orbs({ flightRef, collectedSetRef, onCollect, paused, reducedMotion }) {
  const coreRef = useRef()
  const haloRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])

  // Pre-seed colors for slight shimmering blue/ivory depth
  useEffect(() => {
    const core = coreRef.current
    if (!core) return
    const c = new THREE.Color()
    ORBS.forEach((_, i) => {
      c.set(i % 2 === 0 ? '#1E6FA8' : '#FAF8F2')
      core.setColorAt(i, c)
    })
    if (core.instanceColor) core.instanceColor.needsUpdate = true
  }, [])

  useFrame(({ clock }) => {
    const core = coreRef.current
    const halo = haloRef.current
    if (!core || !halo) return
    const f = flightRef.current
    const collected = collectedSetRef.current
    const t = clock.elapsedTime

    for (let i = 0; i < ORBS.length; i++) {
      const o = ORBS[i]
      if (collected.has(o.id)) {
        dummy.scale.setScalar(0)
        dummy.position.set(0, -999, 0)
        dummy.updateMatrix()
        core.setMatrixAt(i, dummy.matrix)
        halo.setMatrixAt(i, dummy.matrix)
        continue
      }

      const bob = reducedMotion ? 0 : Math.sin(t * 2.4 + i * 0.7) * 0.45
      const oy = o.y + bob

      // Forgiving pickup check during active flight
      if (!paused && !f.landing && !f.landed) {
        const d = Math.hypot(f.pos.x - o.x, f.pos.y - oy, f.pos.z - o.z)
        if (d < 5.6) {
          collected.add(o.id)
          skyAudio.playOrb(collected.size)
          onCollect(collected.size, o.id)
          dummy.scale.setScalar(0)
          dummy.position.set(0, -999, 0)
          dummy.updateMatrix()
          core.setMatrixAt(i, dummy.matrix)
          halo.setMatrixAt(i, dummy.matrix)
          continue
        }
      }

      // Glowing core sphere
      dummy.position.set(o.x, oy, o.z)
      dummy.rotation.set(0, t * 1.4 + i, 0)
      const pulse = reducedMotion ? 1.0 : 0.92 + Math.sin(t * 3.5 + i) * 0.14
      dummy.scale.setScalar(0.88 * pulse)
      dummy.updateMatrix()
      core.setMatrixAt(i, dummy.matrix)

      // Outer crisp ring halo
      dummy.rotation.set(Math.PI * 0.35 + t * 0.9, t * 1.2 + i, 0)
      dummy.scale.setScalar(1.38 * pulse)
      dummy.updateMatrix()
      halo.setMatrixAt(i, dummy.matrix)
    }

    core.instanceMatrix.needsUpdate = true
    halo.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      <instancedMesh ref={coreRef} args={[null, null, ORBS.length]} frustumCulled={false}>
        <octahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          emissive="#BFE2F5"
          emissiveIntensity={0.65}
          roughness={0.2}
          metalness={0.15}
        />
      </instancedMesh>
      <instancedMesh ref={haloRef} args={[null, null, ORBS.length]} frustumCulled={false}>
        <torusGeometry args={[1, 0.08, 6, 18]} />
        <meshBasicMaterial color="#12324A" transparent opacity={0.55} />
      </instancedMesh>
    </group>
  )
}
