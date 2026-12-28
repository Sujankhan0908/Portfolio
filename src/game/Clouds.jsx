import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ISLANDS } from './skyData.js'

// Instanced low-poly clouds spread across the wide open sky (1 draw call!)
function buildCloudPuffs(clusterCount) {
  const puffs = []
  let seed = 42
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  for (let i = 0; i < clusterCount; i++) {
    const angle = rand() * Math.PI * 2
    const dist = 28 + rand() * 135
    let cx = Math.cos(angle) * dist
    let cz = Math.sin(angle) * dist
    const cy = i < 16 ? -8 + rand() * 12 : 12 + rand() * 36

    // Push clouds gently away from island centers so landings stay clear
    for (const isl of ISLANDS) {
      const dx = cx - isl.x
      const dz = cz - isl.z
      const d = Math.hypot(dx, dz)
      if (d < 20 && Math.abs(cy - isl.y) < 14) {
        const push = 22 / Math.max(d, 0.1)
        cx = isl.x + dx * push
        cz = isl.z + dz * push
      }
    }

    const baseScale = 2.0 + rand() * 2.8
    const nPuffs = 3 + ((rand() * 3) | 0)
    for (let p = 0; p < nPuffs; p++) {
      const ox = (p - (nPuffs - 1) / 2) * baseScale * 0.85 + (rand() - 0.5) * 1.4
      const oy = (rand() - 0.35) * baseScale * 0.38
      const oz = (rand() - 0.5) * baseScale * 0.9
      const sx = baseScale * (0.72 + rand() * 0.55)
      const sy = baseScale * (0.48 + rand() * 0.32)
      const sz = baseScale * (0.68 + rand() * 0.45)
      puffs.push({
        baseX: cx + ox,
        baseY: cy + oy,
        baseZ: cz + oz,
        sx,
        sy,
        sz,
        ry: rand() * Math.PI * 2,
        phase: rand() * Math.PI * 2,
        tint: p % 2 === 0 ? '#FAF8F2' : '#EBF5FC',
      })
    }
  }
  return puffs
}

export default function Clouds({ isMobile, paused, reducedMotion }) {
  const puffs = useMemo(() => buildCloudPuffs(isMobile ? 34 : 54), [isMobile])
  const meshRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const color = new THREE.Color()
    puffs.forEach((p, i) => {
      dummy.position.set(p.baseX, p.baseY, p.baseZ)
      dummy.rotation.set(0, p.ry, 0)
      dummy.scale.set(p.sx, p.sy, p.sz)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      color.set(p.tint)
      mesh.setColorAt(i, color)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [puffs, dummy])

  useFrame(({ clock }) => {
    if (paused || reducedMotion || !meshRef.current) return
    const mesh = meshRef.current
    const t = clock.elapsedTime
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i]
      const driftX = Math.sin(t * 0.08 + p.phase) * 1.4
      const bobY = Math.cos(t * 0.14 + p.phase) * 0.25
      dummy.position.set(p.baseX + driftX, p.baseY + bobY, p.baseZ)
      dummy.rotation.set(0, p.ry, 0)
      dummy.scale.set(p.sx, p.sy, p.sz)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[null, null, puffs.length]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        roughness={0.95}
        metalness={0}
        emissive="#F4F8FC"
        emissiveIntensity={0.28}
        flatShading
      />
    </instancedMesh>
  )
}
