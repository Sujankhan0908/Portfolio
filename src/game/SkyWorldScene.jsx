import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import PaperPlane from './PaperPlane.jsx'
import Clouds from './Clouds.jsx'
import {
  MAX_ALTITUDE,
  MIN_ALTITUDE,
  SOFT_EDGE_RADIUS,
  WORLD_RADIUS,
} from './skyData.js'
import { skyAudio } from './sound.js'

const skyVertex = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`
const skyFragment = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 below = vec3(0.855, 0.925, 0.968);   // soft lower mist
    vec3 horizon = vec3(0.973, 0.961, 0.925); // #F8F5EC ivory
    vec3 mid = vec3(0.749, 0.886, 0.961);     // #BFE2F5 ice blue
    vec3 zenith = vec3(0.490, 0.745, 0.902);  // crisp open sky

    vec3 col = mix(below, horizon, smoothstep(0.32, 0.50, h));
    col = mix(col, mid, smoothstep(0.50, 0.66, h));
    col = mix(col, zenith, smoothstep(0.66, 0.96, h));

    vec3 sunDir = normalize(vec3(0.38, 0.34, -0.86));
    float sun = pow(max(dot(dir, sunDir), 0.0), 32.0);
    float sunCore = pow(max(dot(dir, sunDir), 0.0), 260.0);
    col += vec3(0.99, 0.97, 0.90) * sun * 0.36;
    col += vec3(1.0, 0.99, 0.94) * sunCore * 0.55;

    gl_FragColor = vec4(col, 1.0);
  }
`

function SkyDome() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    []
  )
  useEffect(() => () => mat.dispose(), [mat])
  return (
    <mesh material={mat} scale={340}>
      <sphereGeometry args={[1, 28, 18]} />
    </mesh>
  )
}

const _camTarget = new THREE.Vector3()
const _camDesired = new THREE.Vector3()
const _lookTarget = new THREE.Vector3()
const _forward = new THREE.Vector3()
const _euler = new THREE.Euler(0, 0, 0, 'YXZ')
const _up = new THREE.Vector3(0, 1, 0)
const _bankQuat = new THREE.Quaternion()
const _tmpQ = new THREE.Quaternion()

export default function SkyWorldScene({
  flightRef,
  steerRef,
  boostingRef,
  paused,
  reducedMotion,
  isMobile,
  onBoundaryChange,
  children,
  onFrameTick,
}) {
  const planeRef = useRef()
  const wasTurningBack = useRef(false)
  const { camera } = useThree()

  // Initialize camera smoothly behind the plane on mount
  useEffect(() => {
    const f = flightRef.current
    camera.position.set(f.pos.x, f.pos.y + 3.2, f.pos.z + 10.5)
    camera.lookAt(f.pos.x, f.pos.y + 0.4, f.pos.z - 12)
  }, [camera, flightRef])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const f = flightRef.current
    const steer = steerRef.current
    const boosting = Boolean(boostingRef.current) && !paused && !f.landing && !f.landed

    if (!paused) {
      if (f.landing) {
        // Smooth landing ease onto target island landing pad
        f.landT = Math.min(1, f.landT + dt * (reducedMotion ? 3.0 : 1.05))
        const e = 1 - Math.pow(1 - f.landT, 3)
        f.pos.lerpVectors(f.landStartPos, f.landEndPos, e)
        let yawDiff = 0 - f.landStartYaw
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2
        f.yaw = f.landStartYaw + yawDiff * e
        f.pitch = THREE.MathUtils.lerp(f.landStartPitch, 0.03, e)
        f.roll = THREE.MathUtils.lerp(f.landStartRoll, 0, e)
        f.speed = THREE.MathUtils.lerp(f.landStartSpeed, 0, e)
        if (f.landT >= 1) {
          f.landing = false
          f.landed = true
          if (f.onLandComplete) {
            const cb = f.onLandComplete
            f.onLandComplete = null
            cb()
          }
        }
      } else if (f.landed) {
        // Resting calmly on island pad
        f.speed = 0
        f.roll = THREE.MathUtils.damp(f.roll, 0, 6, dt)
        f.pitch = THREE.MathUtils.damp(f.pitch, 0.02, 6, dt)
      } else {
        // Free open-sky flying
        const distFromOrigin = Math.hypot(f.pos.x, f.pos.z)
        let turnInput = -steer.x
        let climbInput = steer.y

        // Gentle automatic turn-back toward world center near the sky edge (no crash/loss!)
        let turningBack = false
        if (distFromOrigin > SOFT_EDGE_RADIUS) {
          turningBack = true
          const toCenterYaw = Math.atan2(-f.pos.x, -f.pos.z)
          let diff = toCenterYaw - f.yaw
          while (diff > Math.PI) diff -= Math.PI * 2
          while (diff < -Math.PI) diff += Math.PI * 2
          const strength = THREE.MathUtils.clamp(
            (distFromOrigin - SOFT_EDGE_RADIUS) / (WORLD_RADIUS - SOFT_EDGE_RADIUS),
            0.25,
            1.0
          )
          turnInput = THREE.MathUtils.lerp(
            turnInput,
            THREE.MathUtils.clamp(diff * 1.4, -1.2, 1.2),
            strength
          )
          // Clamp softly inside absolute radius just in case
          if (distFromOrigin > WORLD_RADIUS + 8) {
            const backScale = (WORLD_RADIUS + 8) / distFromOrigin
            f.pos.x *= backScale
            f.pos.z *= backScale
          }
        }
        if (turningBack !== wasTurningBack.current) {
          wasTurningBack.current = turningBack
          if (onBoundaryChange) onBoundaryChange(turningBack)
        }

        const yawRate = reducedMotion ? 1.15 : 1.55
        f.yaw += turnInput * yawRate * dt

        const targetPitch = THREE.MathUtils.clamp(climbInput * 0.56, -0.52, 0.56)
        f.pitch = THREE.MathUtils.damp(f.pitch, targetPitch, 5.2, dt)

        const targetRoll = reducedMotion
          ? THREE.MathUtils.clamp(turnInput * 0.25, -0.25, 0.25)
          : THREE.MathUtils.clamp(turnInput * 0.72, -0.78, 0.78)
        f.roll = THREE.MathUtils.damp(f.roll, targetRoll, 5.5, dt)

        const targetSpeed = boosting ? 42 : 24
        f.speed = THREE.MathUtils.damp(f.speed, targetSpeed, boosting ? 4.5 : 3.2, dt)

        _euler.set(f.pitch, f.yaw, 0, 'YXZ')
        _forward.set(0, 0, -1).applyEuler(_euler).normalize()
        f.pos.addScaledVector(_forward, f.speed * dt)

        // Keep comfortably within open-sky altitude band
        if (f.pos.y < MIN_ALTITUDE) {
          f.pos.y = THREE.MathUtils.damp(f.pos.y, MIN_ALTITUDE, 6, dt)
          if (f.pitch < 0) f.pitch = THREE.MathUtils.damp(f.pitch, 0.08, 6, dt)
        } else if (f.pos.y > MAX_ALTITUDE) {
          f.pos.y = THREE.MathUtils.damp(f.pos.y, MAX_ALTITUDE, 6, dt)
          if (f.pitch > 0) f.pitch = THREE.MathUtils.damp(f.pitch, -0.05, 6, dt)
        }
      }

      // Gentle ambient wind sound modulated by flight speed
      skyAudio.updateWind(THREE.MathUtils.clamp((f.speed - 16) / 28, 0, 1), false)
    } else {
      skyAudio.updateWind(0, true)
    }

    // Apply plane transform
    const plane = planeRef.current
    if (plane) {
      const bob = paused || f.landed || reducedMotion ? 0 : Math.sin(clock.elapsedTime * 2.8) * 0.08
      plane.position.set(f.pos.x, f.pos.y + bob, f.pos.z)
      plane.rotation.order = 'YXZ'
      plane.rotation.set(f.pitch, f.yaw, f.roll)
    }

    // Third-person camera following smoothly behind the plane and banking gently with it
    _euler.set(f.pitch * 0.45, f.yaw, 0, 'YXZ')
    const backDist = f.landed ? 8.2 : boosting ? 12.2 : 10.6
    const upOffset = f.landed ? 2.9 : 3.25
    _camDesired.set(0, upOffset, backDist).applyEuler(_euler).add(f.pos)
    _lookTarget.set(0, f.landed ? 0.5 : 0.35, -14).applyEuler(_euler).add(f.pos)

    if (f.snapCamera) {
      camera.position.copy(_camDesired)
      _camTarget.copy(_lookTarget)
      f.snapCamera = false
    } else {
      camera.position.lerp(_camDesired, 1 - Math.exp(-(reducedMotion ? 8 : 6.2) * dt))
      _camTarget.lerp(_lookTarget, 1 - Math.exp(-(reducedMotion ? 10 : 8.5) * dt))
    }

    camera.lookAt(_camTarget)

    // Subtle camera bank synced to the plane's roll
    if (!reducedMotion && !f.landed) {
      _forward.subVectors(_camTarget, camera.position).normalize()
      _bankQuat.setFromAxisAngle(_forward, -f.roll * 0.28)
      _tmpQ.copy(camera.quaternion)
      camera.quaternion.premultiply(_bankQuat)
    }

    // Dynamic FOV surge while boosting
    const targetFov = boosting ? 62 : 52
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt)
      camera.updateProjectionMatrix()
    }

    if (onFrameTick) onFrameTick(dt, camera)
  })

  return (
    <>
      <color attach="background" args={['#CFE8F7']} />
      <fog attach="fog" args={['#E7F4FC', 48, 225]} />
      <SkyDome />

      {/* Crisp soft daylight rig */}
      <hemisphereLight args={['#FFFDF7', '#DDF0FA', 1.55]} />
      <directionalLight position={[42, 72, 36]} intensity={1.05} color="#FFFDF5" />
      <directionalLight position={[-36, 12, -48]} intensity={0.55} color="#CFE9F8" />

      {/* Subtle world boundary haze ring on the horizon */}
      <mesh position={[0, 8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[WORLD_RADIUS - 2, WORLD_RADIUS + 4, 96]} />
        <meshBasicMaterial
          color="#F8F5EC"
          transparent
          opacity={0.32}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <Clouds isMobile={isMobile} paused={paused} reducedMotion={reducedMotion} />
      {children}
      <PaperPlane planeRef={planeRef} reducedMotion={reducedMotion} boostingRef={boostingRef} />
    </>
  )
}
