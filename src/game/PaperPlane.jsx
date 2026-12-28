import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Authentic folded origami dart paper plane built purely in code
function createPlaneGeometries() {
  // Coordinates: nose points along -Z (into the sky), +Y is up, +X is right wing
  const nose = [0, 0.02, -1.28]
  const wingL = [-0.98, 0.14, 0.78]
  const wingR = [0.98, 0.14, 0.78]
  const foldL = [-0.14, 0.05, 0.76]
  const foldR = [0.14, 0.05, 0.76]
  const keelBack = [0, -0.34, 0.72]
  const keelMid = [0, -0.05, -0.58]

  // Top main wings + folded inner valley
  const paperVerts = new Float32Array([
    // Left upper wing
    ...nose, ...wingL, ...foldL,
    // Right upper wing
    ...nose, ...foldR, ...wingR,
    // Left inner keel wall
    ...nose, ...foldL, ...keelBack,
    // Right inner keel wall
    ...nose, ...keelBack, ...foldR,
    // Small front keel bridge for solid silhouette
    ...nose, ...keelMid, ...foldL,
    ...nose, ...foldR, ...keelMid,
  ])

  const paperGeo = new THREE.BufferGeometry()
  paperGeo.setAttribute('position', new THREE.BufferAttribute(paperVerts, 3))
  paperGeo.computeVertexNormals()

  // Crisp accent stripes near the wing trailing edges
  const stripeVerts = new Float32Array([
    // Left accent band
    -0.55, 0.102, 0.06,
    -0.93, 0.142, 0.73,
    -0.78, 0.128, 0.74,
    -0.55, 0.102, 0.06,
    -0.78, 0.128, 0.74,
    -0.44, 0.092, 0.14,
    // Right accent band
    0.55, 0.102, 0.06,
    0.78, 0.128, 0.74,
    0.93, 0.142, 0.73,
    0.55, 0.102, 0.06,
    0.44, 0.092, 0.14,
    0.78, 0.128, 0.74,
  ])

  const stripeGeo = new THREE.BufferGeometry()
  stripeGeo.setAttribute('position', new THREE.BufferAttribute(stripeVerts, 3))
  stripeGeo.computeVertexNormals()

  // Subtle folded crease edges
  const edgePts = new Float32Array([
    ...nose, ...wingL,
    ...nose, ...wingR,
    ...nose, ...foldL,
    ...nose, ...foldR,
    ...nose, ...keelBack,
    ...wingL, ...foldL,
    ...wingR, ...foldR,
    ...foldL, ...keelBack,
    ...foldR, ...keelBack,
  ])
  const edgeGeo = new THREE.BufferGeometry()
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePts, 3))

  return { paperGeo, stripeGeo, edgeGeo }
}

function Slipstream({ x, reducedMotion, boostingRef }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    if (!ref.current || reducedMotion) return
    const boost = boostingRef?.current ? 1.85 : 1.0
    const pulse = (0.85 + Math.sin(clock.elapsedTime * 7 + x * 4) * 0.22) * boost
    ref.current.scale.set(boost > 1.2 ? 1.4 : 1, 1, pulse)
    ref.current.position.z = 1.55 + (boost - 1) * 0.55
    ref.current.material.opacity = (0.22 + Math.sin(clock.elapsedTime * 5 + x) * 0.08) * (boost > 1.2 ? 1.7 : 1)
  })
  return (
    <mesh ref={ref} position={[x, 0.13, 1.55]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.014, 0.002, 1.65, 6]} />
      <meshBasicMaterial color="#FAF8F2" transparent opacity={0.28} depthWrite={false} />
    </mesh>
  )
}

export default function PaperPlane({ planeRef, reducedMotion, boostingRef }) {
  const { paperGeo, stripeGeo, edgeGeo } = useMemo(createPlaneGeometries, [])

  useEffect(
    () => () => {
      paperGeo.dispose()
      stripeGeo.dispose()
      edgeGeo.dispose()
    },
    [paperGeo, stripeGeo, edgeGeo]
  )

  return (
    <group ref={planeRef} position={[0, 0, 0]} scale={0.96}>
      {/* Main ivory folded paper */}
      <mesh geometry={paperGeo} castShadow receiveShadow>
        <meshStandardMaterial
          color="#FAF8F2"
          roughness={0.78}
          metalness={0.02}
          flatShading
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Accent blue wingtip stripes */}
      <mesh geometry={stripeGeo}>
        <meshStandardMaterial
          color="#1E6FA8"
          roughness={0.5}
          metalness={0.08}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Subtle navy fold crease lines */}
      <lineSegments geometry={edgeGeo}>
        <lineBasicMaterial color="#12324A" transparent opacity={0.26} />
      </lineSegments>

      {/* Gentle wingtip slipstreams */}
      {!reducedMotion && (
        <>
          <Slipstream x={-0.96} reducedMotion={reducedMotion} boostingRef={boostingRef} />
          <Slipstream x={0.96} reducedMotion={reducedMotion} boostingRef={boostingRef} />
        </>
      )}
    </group>
  )
}
