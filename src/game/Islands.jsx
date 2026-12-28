import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ISLANDS } from './skyData.js'

const NAVY = '#12324A'
const BLUE = '#1E6FA8'
const ICE = '#BFE2F5'
const IVORY = '#F8F5EC'
const ROCK = '#7D9FB8'
const ROCK_DARK = '#5B7D96'
const MEADOW = '#DCECE8'
const MEADOW_RIM = '#C4DFE2'

// Reusable faceted floating island base
function IslandBase({ radius, highlight, visited, reducedMotion }) {
  const haloRef = useRef()
  useFrame(({ clock }) => {
    if (!haloRef.current || reducedMotion) return
    haloRef.current.rotation.z = clock.elapsedTime * 0.45
    const s = highlight ? 1.08 + Math.sin(clock.elapsedTime * 5) * 0.08 : 1.0
    haloRef.current.scale.setScalar(s)
  })

  return (
    <group>
      {/* Flat grassy/ice plateau top */}
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[radius, radius * 0.94, 1.35, 10]} />
        <meshStandardMaterial color={MEADOW} roughness={0.92} flatShading />
      </mesh>
      {/* Subtle rim skirt */}
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[radius * 0.95, radius * 0.82, 0.95, 10]} />
        <meshStandardMaterial color={MEADOW_RIM} roughness={0.9} flatShading />
      </mesh>
      {/* Faceted rocky underside */}
      <mesh position={[0, -3.9, 0]} rotation={[0, 0.35, 0]}>
        <coneGeometry args={[radius * 0.82, 8.2, 8]} />
        <meshStandardMaterial color={ROCK} roughness={0.95} flatShading />
      </mesh>
      {/* Secondary crag cluster */}
      <mesh position={[radius * 0.32, -2.5, -radius * 0.18]}>
        <coneGeometry args={[radius * 0.34, 4.6, 6]} />
        <meshStandardMaterial color={ROCK_DARK} roughness={0.95} flatShading />
      </mesh>
      <mesh position={[-radius * 0.36, -2.1, radius * 0.24]}>
        <coneGeometry args={[radius * 0.28, 3.9, 6]} />
        <meshStandardMaterial color={ROCK_DARK} roughness={0.95} flatShading />
      </mesh>
      {/* Small floating pebble below */}
      <mesh position={[radius * 0.16, -9.2, radius * 0.1]}>
        <dodecahedronGeometry args={[0.9, 0]} />
        <meshStandardMaterial color={ROCK_DARK} roughness={0.95} flatShading />
      </mesh>

      {/* Landing pad ring */}
      <mesh position={[0, 2.08, 4.8]} rotation={[-Math.PI / 2, 0, 0]} ref={haloRef}>
        <ringGeometry args={[1.65, 2.15, 28]} />
        <meshBasicMaterial
          color={highlight ? BLUE : visited ? NAVY : BLUE}
          transparent
          opacity={highlight ? 0.95 : visited ? 0.4 : 0.72}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 2.05, 4.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.65, 24]} />
        <meshBasicMaterial
          color={IVORY}
          transparent
          opacity={highlight ? 0.55 : 0.26}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}

function MiniTree({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.16, 0.24, 1.5, 6]} />
        <meshStandardMaterial color={NAVY} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 2.05, 0]}>
        <dodecahedronGeometry args={[1.05, 0]} />
        <meshStandardMaterial color={BLUE} roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0.45, 1.65, 0.3]}>
        <dodecahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial color="#3A89BD" roughness={0.85} flatShading />
      </mesh>
    </group>
  )
}

// 1. About: small cozy house
function HouseLandmark() {
  return (
    <group position={[0, 2.0, -1.6]}>
      {/* Walls */}
      <mesh position={[0, 1.85, 0]}>
        <boxGeometry args={[4.4, 3.7, 3.6]} />
        <meshStandardMaterial color={IVORY} roughness={0.85} flatShading />
      </mesh>
      {/* Navy pitched gable roof */}
      <mesh position={[0, 4.7, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[3.75, 2.7, 4]} />
        <meshStandardMaterial color={NAVY} roughness={0.7} flatShading />
      </mesh>
      {/* Chimney */}
      <mesh position={[1.25, 4.9, -0.7]}>
        <boxGeometry args={[0.65, 1.7, 0.65]} />
        <meshStandardMaterial color={BLUE} roughness={0.8} flatShading />
      </mesh>
      {/* Door */}
      <mesh position={[0, 1.05, 1.84]}>
        <boxGeometry args={[1.05, 2.1, 0.14]} />
        <meshStandardMaterial color={BLUE} roughness={0.6} />
      </mesh>
      {/* Windows */}
      <mesh position={[-1.28, 2.25, 1.84]}>
        <boxGeometry args={[0.82, 0.82, 0.1]} />
        <meshStandardMaterial color={ICE} emissive={ICE} emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[1.28, 2.25, 1.84]}>
        <boxGeometry args={[0.82, 0.82, 0.1]} />
        <meshStandardMaterial color={ICE} emissive={ICE} emissiveIntensity={0.25} />
      </mesh>
      {/* Stepping stones */}
      {[3.0, 4.0].map((z, i) => (
        <mesh key={i} position={[i % 2 === 0 ? -0.25 : 0.25, 0.08, z]}>
          <cylinderGeometry args={[0.38, 0.42, 0.14, 7]} />
          <meshStandardMaterial color={IVORY} roughness={0.9} />
        </mesh>
      ))}
      <MiniTree position={[-4.2, 0, -1.2]} scale={1.1} />
      <MiniTree position={[4.1, 0, -0.5]} scale={0.85} />
    </group>
  )
}

// 2. T-shirt: giant shirt hanging on a clothesline
function ShirtLandmark({ reducedMotion }) {
  const shirtRef = useRef()
  const shirtGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.1, 2.5)
    s.quadraticCurveTo(0, 1.6, 1.1, 2.5)
    s.lineTo(3.4, 1.2)
    s.lineTo(2.55, -0.25)
    s.lineTo(1.75, 0.35)
    s.lineTo(1.75, -2.55)
    s.lineTo(-1.75, -2.55)
    s.lineTo(-1.75, 0.35)
    s.lineTo(-2.55, -0.25)
    s.lineTo(-3.4, 1.2)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 2,
    })
    g.center()
    return g
  }, [])

  useEffect(() => () => shirtGeo.dispose(), [shirtGeo])

  useFrame(({ clock }) => {
    if (!shirtRef.current || reducedMotion) return
    shirtRef.current.rotation.x = Math.sin(clock.elapsedTime * 1.8) * 0.12
  })

  return (
    <group position={[0, 2.0, -1.3]}>
      {/* Left & right poles */}
      {[-4.3, 4.3].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 4.2, 0]}>
            <cylinderGeometry args={[0.2, 0.28, 8.4, 8]} />
            <meshStandardMaterial color={NAVY} roughness={0.75} flatShading />
          </mesh>
          <mesh position={[0, 8.5, 0]}>
            <sphereGeometry args={[0.32, 8, 8]} />
            <meshStandardMaterial color={IVORY} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* Clothesline bar */}
      <mesh position={[0, 7.65, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 8.8, 6]} />
        <meshStandardMaterial color={NAVY} roughness={0.7} />
      </mesh>
      {/* Hanging giant shirt pivot at top */}
      <group position={[0, 7.62, 0]} ref={shirtRef}>
        <mesh position={[0, -2.65, 0]} geometry={shirtGeo}>
          <meshStandardMaterial color={BLUE} roughness={0.55} flatShading />
        </mesh>
        {/* Ivory chest stripe accent */}
        <mesh position={[0, -2.55, 0.34]}>
          <boxGeometry args={[2.3, 0.65, 0.08]} />
          <meshStandardMaterial color={IVORY} roughness={0.5} />
        </mesh>
        {/* Clothespins */}
        {[-1.25, 1.25].map((x) => (
          <mesh key={x} position={[x, -0.05, 0]}>
            <boxGeometry args={[0.22, 0.55, 0.22]} />
            <meshStandardMaterial color={IVORY} roughness={0.7} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// 3. Chair: giant sculptural designer chair
function ChairLandmark() {
  return (
    <group position={[0, 2.0, -1.2]} rotation={[0, -0.35, 0]}>
      {/* 4 tapered legs */}
      {[
        [-1.95, 1.8, 1.85],
        [1.95, 1.8, 1.85],
        [-1.95, 1.8, -1.85],
        [1.95, 1.8, -1.85],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.26, 0.18, 3.6, 8]} />
          <meshStandardMaterial color={NAVY} roughness={0.65} flatShading />
        </mesh>
      ))}
      {/* Seat frame + soft ivory cushion */}
      <mesh position={[0, 3.7, 0]}>
        <boxGeometry args={[4.6, 0.55, 4.4]} />
        <meshStandardMaterial color={NAVY} roughness={0.6} flatShading />
      </mesh>
      <mesh position={[0, 4.18, 0.1]}>
        <boxGeometry args={[4.15, 0.45, 3.9]} />
        <meshStandardMaterial color={IVORY} roughness={0.8} flatShading />
      </mesh>
      {/* Tall ergonomic blue backrest */}
      <mesh position={[0, 6.9, -1.85]} rotation={[-0.12, 0, 0]}>
        <boxGeometry args={[4.5, 5.7, 0.58]} />
        <meshStandardMaterial color={BLUE} roughness={0.55} flatShading />
      </mesh>
      {/* Armrests */}
      {[-2.25, 2.25].map((x) => (
        <group key={x}>
          <mesh position={[x, 5.65, 0.1]}>
            <boxGeometry args={[0.42, 0.3, 3.6]} />
            <meshStandardMaterial color={NAVY} roughness={0.6} />
          </mesh>
          <mesh position={[x, 4.7, 1.65]}>
            <boxGeometry args={[0.32, 1.85, 0.32]} />
            <meshStandardMaterial color={NAVY} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// 4. Ball Stack: tower of 5 balanced wobbling spheres
function BallStackLandmark({ reducedMotion }) {
  const stackRef = useRef()
  const balls = [
    { x: 0, y: 1.6, z: 0, r: 1.55, color: NAVY },
    { x: 0.42, y: 4.15, z: -0.15, r: 1.32, color: BLUE },
    { x: -0.35, y: 6.32, z: 0.22, r: 1.12, color: IVORY },
    { x: 0.26, y: 8.15, z: -0.1, r: 0.96, color: ICE },
    { x: -0.12, y: 9.65, z: 0.12, r: 0.78, color: BLUE },
  ]

  useFrame(({ clock }) => {
    if (!stackRef.current || reducedMotion) return
    stackRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.4) * 0.045
  })

  return (
    <group position={[0, 2.0, -1.2]}>
      {/* Pedestal */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[2.6, 2.9, 0.45, 16]} />
        <meshStandardMaterial color={IVORY} roughness={0.8} flatShading />
      </mesh>
      <group ref={stackRef}>
        {balls.map((b, i) => (
          <mesh key={i} position={[b.x, b.y, b.z]}>
            <icosahedronGeometry args={[b.r, 1]} />
            <meshStandardMaterial color={b.color} roughness={0.45} metalness={0.06} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// 5. Fireworks: launch pad with continuous live firework bursts
function FireworksLandmark({ reducedMotion, paused }) {
  const count = 48
  const meshRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const rays = useMemo(() => {
    const out = []
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count)
      const theta = Math.PI * (1 + Math.sqrt(5)) * i
      out.push({
        dx: Math.sin(phi) * Math.cos(theta),
        dy: Math.sin(phi) * Math.sin(theta),
        dz: Math.cos(phi),
        burstGroup: i % 2,
        speed: 4.5 + (i % 5) * 0.75,
        color: i % 3 === 0 ? BLUE : i % 3 === 1 ? IVORY : NAVY,
      })
    }
    return out
  }, [])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const c = new THREE.Color()
    rays.forEach((r, i) => {
      c.set(r.color)
      mesh.setColorAt(i, c)
    })
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [rays])

  useFrame(({ clock }) => {
    if (!meshRef.current || paused) return
    const tBase = reducedMotion ? 0.65 : clock.elapsedTime
    for (let i = 0; i < count; i++) {
      const r = rays[i]
      const cycle = ((tBase * 0.58 + r.burstGroup * 0.5) % 1.0)
      const cx = r.burstGroup === 0 ? -1.4 : 1.7
      const cy = r.burstGroup === 0 ? 11.2 : 9.4
      if (cycle < 0.22) {
        // Ascending rocket trail
        const lift = cycle / 0.22
        dummy.position.set(cx, 1.5 + lift * (cy - 1.5), -1.0)
        dummy.scale.setScalar(0.18)
      } else {
        // Expanding burst with gravity droop
        const b = (cycle - 0.22) / 0.78
        const dist = b * r.speed
        dummy.position.set(
          cx + r.dx * dist,
          cy + r.dy * dist - b * b * 2.8,
          -1.0 + r.dz * dist
        )
        dummy.scale.setScalar(Math.max(0.01, (1 - b) * 0.36))
      }
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group position={[0, 2.0, -1.2]}>
      {/* Stepped octagonal launch pad */}
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[3.9, 4.4, 0.7, 8]} />
        <meshStandardMaterial color={NAVY} roughness={0.75} flatShading />
      </mesh>
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[3.1, 3.4, 0.26, 8]} />
        <meshStandardMaterial color={IVORY} roughness={0.65} flatShading />
      </mesh>
      {/* 3 rocket launcher tubes */}
      {[-1.4, 0, 1.6].map((x, i) => (
        <mesh key={x} position={[x, 1.55, 0]} rotation={[0, 0, (i - 1) * 0.14]}>
          <cylinderGeometry args={[0.32, 0.38, 1.6, 8]} />
          <meshStandardMaterial color={i === 1 ? NAVY : BLUE} roughness={0.5} flatShading />
        </mesh>
      ))}
      <instancedMesh ref={meshRef} args={[null, null, count]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  )
}

// 6. Work: two-floor studio tower with ribbon windows and pennant
function TowerLandmark({ reducedMotion }) {
  const flagRef = useRef()
  useFrame(({ clock }) => {
    if (!flagRef.current || reducedMotion) return
    flagRef.current.rotation.y = Math.sin(clock.elapsedTime * 3.2) * 0.28
  })
  return (
    <group position={[0, 2.0, -1.4]}>
      {/* Ground floor */}
      <mesh position={[0, 1.65, 0]}>
        <boxGeometry args={[5.2, 3.3, 4.2]} />
        <meshStandardMaterial color={IVORY} roughness={0.82} flatShading />
      </mesh>
      {/* Mid slab / balcony */}
      <mesh position={[0, 3.42, 0.2]}>
        <boxGeometry args={[5.8, 0.36, 4.8]} />
        <meshStandardMaterial color={NAVY} roughness={0.7} flatShading />
      </mesh>
      {/* Second floor */}
      <mesh position={[-0.25, 5.15, -0.15]}>
        <boxGeometry args={[4.2, 3.2, 3.6]} />
        <meshStandardMaterial color={IVORY} roughness={0.82} flatShading />
      </mesh>
      {/* Flat blue roof cap */}
      <mesh position={[-0.25, 6.88, -0.15]}>
        <boxGeometry args={[4.6, 0.35, 4.0]} />
        <meshStandardMaterial color={BLUE} roughness={0.6} flatShading />
      </mesh>
      {/* Ribbon windows */}
      <mesh position={[0, 2.1, 2.12]}>
        <boxGeometry args={[4.0, 1.05, 0.1]} />
        <meshStandardMaterial color={ICE} emissive={ICE} emissiveIntensity={0.22} />
      </mesh>
      <mesh position={[-0.25, 5.2, 1.68]}>
        <boxGeometry args={[3.2, 1.15, 0.1]} />
        <meshStandardMaterial color={BLUE} roughness={0.35} />
      </mesh>
      {/* Entry door */}
      <mesh position={[0, 0.85, 2.14]}>
        <boxGeometry args={[1.1, 1.7, 0.12]} />
        <meshStandardMaterial color={NAVY} roughness={0.6} />
      </mesh>
      {/* Roof flagpole & pennant */}
      <mesh position={[1.35, 8.2, -0.2]}>
        <cylinderGeometry args={[0.08, 0.09, 2.6, 6]} />
        <meshStandardMaterial color={NAVY} />
      </mesh>
      <group position={[1.35, 9.0, -0.2]} ref={flagRef}>
        <mesh position={[0.75, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.42, 1.5, 4]} />
          <meshStandardMaterial color={BLUE} roughness={0.5} />
        </mesh>
      </group>
    </group>
  )
}

// 7. Contact: striped lighthouse with mailbox
function LighthouseLandmark({ reducedMotion }) {
  const beamRef = useRef()
  useFrame(({ clock }) => {
    if (!beamRef.current || reducedMotion) return
    beamRef.current.rotation.y = clock.elapsedTime * 1.4
  })
  return (
    <group position={[0, 2.0, -1.2]}>
      {/* Tapered striped tower */}
      <mesh position={[0, 1.25, -0.4]}>
        <cylinderGeometry args={[1.75, 2.15, 2.5, 10]} />
        <meshStandardMaterial color={IVORY} roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0, 3.6, -0.4]}>
        <cylinderGeometry args={[1.42, 1.75, 2.2, 10]} />
        <meshStandardMaterial color={NAVY} roughness={0.75} flatShading />
      </mesh>
      <mesh position={[0, 5.75, -0.4]}>
        <cylinderGeometry args={[1.15, 1.42, 2.1, 10]} />
        <meshStandardMaterial color={IVORY} roughness={0.8} flatShading />
      </mesh>
      {/* Gallery deck */}
      <mesh position={[0, 6.95, -0.4]}>
        <cylinderGeometry args={[1.5, 1.25, 0.34, 10]} />
        <meshStandardMaterial color={NAVY} roughness={0.7} />
      </mesh>
      {/* Lantern glass */}
      <mesh position={[0, 7.85, -0.4]}>
        <cylinderGeometry args={[0.92, 0.92, 1.45, 10]} />
        <meshStandardMaterial color={IVORY} emissive={ICE} emissiveIntensity={0.65} />
      </mesh>
      {/* Rotating light beam cones */}
      <group position={[0, 7.85, -0.4]} ref={beamRef}>
        <mesh position={[2.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[1.2, 5.2, 10, 1, true]} />
          <meshBasicMaterial
            color="#FFF6D6"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
      {/* Dome roof */}
      <mesh position={[0, 8.95, -0.4]}>
        <coneGeometry args={[1.18, 1.2, 10]} />
        <meshStandardMaterial color={BLUE} roughness={0.5} flatShading />
      </mesh>
      {/* Cute mailbox beside the landing path */}
      <group position={[3.2, 0, 2.0]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.95, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 1.9, 6]} />
          <meshStandardMaterial color={NAVY} roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.95, 0]}>
          <boxGeometry args={[0.95, 0.7, 1.4]} />
          <meshStandardMaterial color={BLUE} roughness={0.5} flatShading />
        </mesh>
        {/* Mailbox flag */}
        <mesh position={[0.53, 2.25, 0.2]}>
          <boxGeometry args={[0.08, 0.65, 0.26]} />
          <meshStandardMaterial color={IVORY} />
        </mesh>
      </group>
    </group>
  )
}

function Landmark({ id, reducedMotion, paused }) {
  switch (id) {
    case 'about':
      return <HouseLandmark />
    case 'tshirt':
      return <ShirtLandmark reducedMotion={reducedMotion} />
    case 'chair':
      return <ChairLandmark />
    case 'ballstack':
      return <BallStackLandmark reducedMotion={reducedMotion} />
    case 'fireworks':
      return <FireworksLandmark reducedMotion={reducedMotion} paused={paused} />
    case 'work':
      return <TowerLandmark reducedMotion={reducedMotion} />
    case 'contact':
      return <LighthouseLandmark reducedMotion={reducedMotion} />
    default:
      return null
  }
}

function IslandGroup({ island, idx, visited, isNear, reducedMotion, paused }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    if (!ref.current) return
    const bob = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.6 + idx * 1.3) * 0.35
    ref.current.position.y = island.y + bob
  })

  return (
    <group ref={ref} position={[island.x, island.y, island.z]}>
      <IslandBase
        radius={island.radius}
        highlight={isNear}
        visited={visited}
        reducedMotion={reducedMotion}
      />
      <Landmark id={island.id} reducedMotion={reducedMotion} paused={paused} />
      {/* Gentle tall sky beam for unvisited islands so they're easy to spot across the sky */}
      {!visited && (
        <mesh position={[0, 18, 0]}>
          <cylinderGeometry args={[0.25, 1.35, 32, 10, 1, true]} />
          <meshBasicMaterial
            color={BLUE}
            transparent
            opacity={isNear ? 0.16 : 0.08}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  )
}

export default function Islands({ visitedIds, nearIslandId, reducedMotion, paused }) {
  return (
    <group>
      {ISLANDS.map((island, idx) => (
        <IslandGroup
          key={island.id}
          island={island}
          idx={idx}
          visited={visitedIds.includes(island.id)}
          isNear={nearIslandId === island.id}
          reducedMotion={reducedMotion}
          paused={paused}
        />
      ))}
    </group>
  )
}
