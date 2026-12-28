import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { makeShapes, getParticleCount } from './shapes.js'

// Navy & accent blue tones (normal blending on light ice-blue / ivory canvas)
const PALETTE = [
  new THREE.Color('#12324A'), // Deep navy
  new THREE.Color('#16476B'), // Maritime blue
  new THREE.Color('#1E6FA8'), // Accent blue
  new THREE.Color('#2B84BF'), // Crisp sky-cobalt
]

const vertexShader = /* glsl */ `
  attribute vec3 aTo;
  attribute float aRand;
  attribute float aShade;
  attribute float aReveal;

  uniform float uMix;
  uniform float uTime;
  uniform float uBurst;
  uniform float uPull;
  uniform float uRatio;
  uniform float uStill;
  uniform float uHeroSize;
  uniform float uIntro;
  uniform vec2 uMouse;
  uniform vec2 uPullCenter;

  varying float vShade;
  varying float vAlpha;

  mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  void main() {
    float m = smoothstep(aRand * 0.30, 0.70 + aRand * 0.30, uMix);
    vec3 p = mix(position, aTo, m);

    // Intro trail spawn puff as paper plane writes "SUJAN KHAN"
    float introActive = (1.0 - step(0.999, uIntro)) * (1.0 - uStill) * (1.0 - step(0.05, uMix));
    float appeared = smoothstep(aReveal - 0.015, aReveal + 0.075, uIntro);
    float introAge = clamp((uIntro - aReveal) / 0.14, 0.0, 1.0);
    float introPop = sin(introAge * 3.14159265) * introActive;
    p.xy += vec2(sin(aRand * 53.0), cos(aRand * 31.0)) * introPop * 0.22;
    p.z += sin(aRand * 19.0) * introPop * 0.24;

    // Vortex swirl peaking mid-transition between shapes
    float swirlEnv = sin(m * 3.14159265) * (1.0 - uStill);
    float radius = length(p.xy) + 0.15;
    float swirlAngle = swirlEnv * (2.6 + (1.0 - aRand) * 1.9 + 1.2 / radius);
    p.xy = rot2(swirlAngle) * p.xy;
    // Helical Z spiral + gentle radial bloom
    vec2 radialDir = normalize(p.xy + vec2(sin(aRand * 61.0), cos(aRand * 37.0)) * 0.05);
    p.xy += radialDir * swirlEnv * (0.35 + aRand * 0.9);
    p.z += sin(swirlAngle * 1.5 + aRand * 6.2831) * swirlEnv * 1.4;

    // Gentle living float
    float drift = 0.032 * (1.0 - uStill);
    p.x += sin(uTime * 0.9 + aRand * 41.0) * drift;
    p.y += cos(uTime * 0.8 + aRand * 33.0) * drift;
    p.z += sin(uTime * 0.6 + aRand * 29.0) * drift * 0.8;

    // Outward release burst
    vec3 burstDir = normalize(vec3(
      sin(aRand * 91.7),
      cos(aRand * 47.3),
      sin(aRand * 23.1)
    ) + normalize(p + 0.001) * 0.45);
    p += burstDir * uBurst * (1.6 + aRand * 2.5) * (1.0 - uStill);

    vec4 world = modelMatrix * vec4(p, 1.0);

    // Hold-to-pull inward vortex gravity toward pointer / center
    if (uPull > 0.001 && uStill < 0.5) {
      vec3 target = vec3(uPullCenter, 0.0);
      vec3 toCenter = target - world.xyz;
      float pullStrength = uPull * (0.72 + aRand * 0.18);
      world.xyz += toCenter * pullStrength;
      // Tight swirling orbit while held
      vec2 rel = world.xy - target.xy;
      world.xy = target.xy + rot2(uPull * (uTime * 2.2 + aRand * 4.0) * 0.35) * rel;
    } else if (uStill < 0.5) {
      // Soft hover repulsion so cursor parts the particles
      vec2 away = world.xy - uMouse;
      float dist = length(away);
      float push = smoothstep(1.25, 0.0, dist) * 0.48;
      world.xy += normalize(away + 0.0001) * push;
    }

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;

    float introVis = mix(1.0, appeared, introActive);
    float baseSize = mix(10.5, 19.5, aRand) * uHeroSize;
    float energy = 1.0 + uBurst * 0.25 + uPull * 0.18 + swirlEnv * 0.18 + introPop * 0.32;
    gl_PointSize = introVis < 0.01 ? 0.0 : clamp((baseSize * energy * uRatio) / -mv.z, 1.8, 12.0);

    vShade = clamp(aShade + uPull * 0.18 + swirlEnv * 0.12 + introPop * 0.22, 0.0, 1.0);
    vAlpha = mix(0.76, 0.96, aShade) * (1.0 - uBurst * 0.15) * introVis;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uNavy;
  uniform vec3 uSlate;
  uniform vec3 uAccent;
  uniform vec3 uSky;

  varying float vShade;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    // Smooth solid dot with subtle anti-aliased edge for crisp light-mode readability
    float alpha = smoothstep(0.5, 0.14, d) * vAlpha;

    vec3 col = vShade < 0.38
      ? mix(uNavy, uSlate, vShade / 0.38)
      : vShade < 0.78
        ? mix(uSlate, uAccent, (vShade - 0.38) / 0.40)
        : mix(uAccent, uSky, (vShade - 0.78) / 0.22);

    gl_FragColor = vec4(col, alpha);
  }
`

// Compute exact 3D bounding box of a point array so hero text fits cleanly in free space
function computeBounds(arr) {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i]
    const y = arr[i + 1]
    const z = arr[i + 2]
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
    if (z < minZ) minZ = z
    if (z > maxZ) maxZ = z
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: Math.max(0.01, maxX - minX),
    height: Math.max(0.01, maxY - minY),
    centerX: (minX + maxX) * 0.5,
    centerY: (minY + maxY) * 0.5,
    maxZ,
  }
}

// Per-particle reveal order synced to the paper plane writing SUJAN (L->R) then KHAN (R->L)
function computeIntroReveal(arr, box) {
  const count = arr.length / 3
  const reveal = new Float32Array(count)
  const sujanSplitY = box.centerY + box.height * 0.05
  const barSplitY = box.minY + box.height * 0.16
  for (let i = 0; i < count; i++) {
    const x = arr[i * 3]
    const y = arr[i * 3 + 1]
    const xNorm = THREE.MathUtils.clamp((x - box.minX) / box.width, 0, 1)
    if (y > sujanSplitY) {
      reveal[i] = 0.02 + xNorm * 0.40
    } else if (y > barSplitY) {
      reveal[i] = 0.56 + (1 - xNorm) * 0.30
    } else {
      reveal[i] = 0.86 + xNorm * 0.09
    }
  }
  return reveal
}

export default function Particles({
  progressRef,
  interactionRef,
  heroBoundsRef,
  heroLayoutRef,
  introProgressRef,
}) {
  const count = useMemo(getParticleCount, [])
  const [fontVersion, setFontVersion] = useState(0)

  // Re-sample typography shapes once Syne finishes loading if it wasn't ready initially
  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts) return
    if (document.fonts.check('800 122px Syne')) return
    let cancelled = false
    document.fonts.load('800 122px Syne').then(() => {
      if (!cancelled) setFontVersion((v) => v + 1)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const shapes = useMemo(() => makeShapes(count), [count, fontVersion])
  const heroBox = useMemo(() => computeBounds(shapes[0]), [shapes])
  const heroReveal = useMemo(() => computeIntroReveal(shapes[0], heroBox), [shapes, heroBox])

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const rand = new Float32Array(count)
    const shade = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      rand[i] = Math.random()
      // Bias slightly deeper navy so the silhouette reads boldly on ice blue & ivory
      shade[i] = Math.pow(Math.random(), 1.25)
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aTo', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
    g.setAttribute('aShade', new THREE.BufferAttribute(shade, 1))
    g.setAttribute('aReveal', new THREE.BufferAttribute(new Float32Array(count), 1))
    return g
  }, [count])

  useEffect(() => {
    geo.attributes.aReveal.array.set(heroReveal)
    geo.attributes.aReveal.needsUpdate = true
  }, [geo, heroReveal])

  const still = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  )

  const uniforms = useMemo(
    () => ({
      uMix: { value: 0 },
      uTime: { value: 0 },
      uBurst: { value: 0 },
      uPull: { value: 0 },
      uRatio: { value: 1 },
      uStill: { value: still ? 1 : 0 },
      uHeroSize: { value: 1 },
      uIntro: { value: still ? 1 : introProgressRef?.current ?? 1 },
      uMouse: { value: new THREE.Vector2(99, 99) },
      uPullCenter: { value: new THREE.Vector2(0, 0) },
      uNavy: { value: PALETTE[0] },
      uSlate: { value: PALETTE[1] },
      uAccent: { value: PALETTE[2] },
      uSky: { value: PALETTE[3] },
    }),
    [still]
  )

  const pointsRef = useRef()
  const segmentRef = useRef(-1)
  const smoothScrollRef = useRef(0)
  const pullTarget = useRef(new THREE.Vector2(0, 0))
  const viewport = useThree((s) => s.viewport)

  // Force buffer refresh whenever shapes regenerate (e.g. Syne font loaded)
  useEffect(() => {
    segmentRef.current = -1
  }, [shapes])

  // Clean up GPU geometry on unmount
  useEffect(() => () => geo.dispose(), [geo])

  useFrame(({ pointer, gl }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const mesh = pointsRef.current
    if (!mesh) return
    const u = mesh.material.uniforms
    const last = shapes.length - 1

    const rawProgress = Math.max(0, Math.min(last, progressRef.current * last))
    if (still) {
      smoothScrollRef.current = rawProgress
    } else {
      smoothScrollRef.current = THREE.MathUtils.damp(smoothScrollRef.current, rawProgress, 6.5, dt)
    }

    const i = Math.min(Math.floor(smoothScrollRef.current), last - 1)
    if (i !== segmentRef.current) {
      geo.attributes.position.array.set(shapes[i])
      geo.attributes.aTo.array.set(shapes[i + 1])
      geo.attributes.position.needsUpdate = true
      geo.attributes.aTo.needsUpdate = true
      segmentRef.current = i
    }

    const f = THREE.MathUtils.smoothstep(smoothScrollRef.current - i, 0.14, 0.86)
    u.uMix.value = f
    u.uTime.value += dt
    u.uIntro.value = still ? 1 : introProgressRef?.current ?? 1
    u.uRatio.value = Math.min(gl.getPixelRatio(), 1.6) * (gl.domElement.clientHeight / 780)

    // Hold-to-pull & release-to-burst state from parent
    const interaction = interactionRef.current
    if (interaction.burstQueue > 0 && !still) {
      u.uBurst.value = Math.min(1.35, Math.max(u.uBurst.value, interaction.burstQueue))
      interaction.burstQueue = 0
    }
    const desiredPull = interaction.holding && !still ? 1 : 0
    u.uPull.value = THREE.MathUtils.damp(u.uPull.value, desiredPull, desiredPull ? 4.2 : 9.0, dt)
    u.uBurst.value = THREE.MathUtils.damp(u.uBurst.value, 0, 2.7, dt)

    const hasPointer = Math.abs(pointer.x) > 0.0001 || Math.abs(pointer.y) > 0.0001
    if (hasPointer) {
      const wx = (pointer.x * viewport.width) / 2
      const wy = (pointer.y * viewport.height) / 2
      u.uMouse.value.set(wx, wy)
      pullTarget.current.lerp(new THREE.Vector2(wx, wy), 0.14)
    } else {
      u.uMouse.value.set(99, 99)
      pullTarget.current.lerp(new THREE.Vector2(mesh.position.x, mesh.position.y), 0.08)
    }
    u.uPullCenter.value.copy(pullTarget.current)

    // Placement: wide screens put shape opposite the alternating text.
    // Chapter 0 (hero): fit both "SUJAN" and "KHAN" cleanly between navbar and hero card.
    // Odd chapters (1, 3, 5, 7): text LEFT, shape RIGHT (+1).
    // Even chapters (2, 4, 6): text RIGHT, shape LEFT (-1).
    const wide = viewport.width >= viewport.height * 0.95 && window.innerWidth >= 860
    const side = (n) => (n === 0 ? 0 : n % 2 === 1 ? 1 : -1)
    const offsetX = wide
      ? THREE.MathUtils.lerp(side(i), side(i + 1), f) * Math.min(viewport.width * 0.24, 2.85)
      : 0

    // Compute exact hero fit from the measured free space between navbar and hero card
    const winW = gl.domElement.clientWidth || window.innerWidth || 1
    const winH = gl.domElement.clientHeight || window.innerHeight || 1
    const hb = heroBoundsRef?.current
    const navBottomPx = hb?.navBottom ?? 72
    const cardTopPx = hb?.cardTop ?? winH - 170
    const rawFreeH = Math.max(80, cardTopPx - navBottomPx)
    const gapY = Math.max(24, Math.min(54, rawFreeH * 0.09))
    const topPx = navBottomPx + gapY
    const bottomPx = cardTopPx - gapY
    const safeHPx = Math.max(60, bottomPx - topPx)
    const centerPxY = (topPx + bottomPx) * 0.5
    const sidePadPx = wide ? Math.max(56, winW * 0.07) : Math.max(22, winW * 0.06)
    const safeWPx = Math.max(100, winW - sidePadPx * 2)

    const freeWorldH = (safeHPx / winH) * viewport.height
    const freeWorldW = (safeWPx / winW) * viewport.width
    const heroCenterWorldY = (0.5 - centerPxY / winH) * viewport.height

    // Margin accounts for perspective projection of front Z points, hover tilt, and gentle drift
    const heroScale = Math.min(
      (freeWorldH * 0.88) / heroBox.height,
      (freeWorldW * 0.88) / heroBox.width,
      1.65
    )
    const heroOffsetY = heroCenterWorldY - heroBox.centerY * heroScale

    // Share exact hero bounds with HeroPlane so flight path & orbit never overlap text/HUD
    if (heroLayoutRef) {
      const worldCenterY = heroOffsetY + heroBox.centerY * heroScale
      const worldW = heroBox.width * heroScale
      const worldH = heroBox.height * heroScale
      heroLayoutRef.current = {
        wide,
        centerX: 0,
        centerY: worldCenterY,
        width: worldW,
        height: worldH,
        leftX: -worldW * 0.5,
        rightX: worldW * 0.5,
        sujanY: worldCenterY + worldH * 0.27,
        khanY: worldCenterY - worldH * 0.14,
        barY: worldCenterY - worldH * 0.44,
        topBound: (0.5 - (navBottomPx + 14) / winH) * viewport.height,
        rightBound: viewport.width * 0.5 - (wide ? 0.55 : 0.2),
      }
    }

    const otherY = wide ? 0 : viewport.height * 0.22
    const otherScale = wide
      ? Math.min(1.06, viewport.width / 10.6)
      : Math.min(0.76, viewport.width / 5.4)

    const offsetY = THREE.MathUtils.lerp(
      i === 0 ? heroOffsetY : otherY,
      i + 1 === 0 ? heroOffsetY : otherY,
      f
    )
    const scale = THREE.MathUtils.lerp(
      i === 0 ? heroScale : otherScale,
      i + 1 === 0 ? heroScale : otherScale,
      f
    )

    // Keep hero particle letters visually crisp and dense when scaled up on wide displays
    const heroWeight = i === 0 ? 1 - f : 0
    const heroSizeBoost = 1 + Math.max(0, Math.min(0.45, (heroScale - 0.85) * 0.55)) * heroWeight
    u.uHeroSize.value = heroSizeBoost

    mesh.position.x = offsetX
    mesh.position.y = offsetY
    mesh.scale.setScalar(scale)

    // Subtle 3D tilt following cursor (kept gentler on hero so text stays framed cleanly)
    if (still) {
      mesh.rotation.set(0, 0, 0)
    } else {
      const heroCalm = i === 0 ? THREE.MathUtils.lerp(0.65, 1.0, f) : 1.0
      const targetRotY = (Math.sin(u.uTime.value * 0.35) * 0.14 + pointer.x * 0.24) * heroCalm
      const targetRotX = (Math.cos(u.uTime.value * 0.27) * 0.05 - pointer.y * 0.12) * heroCalm
      mesh.rotation.y = THREE.MathUtils.damp(mesh.rotation.y, targetRotY, 4.5, dt)
      mesh.rotation.x = THREE.MathUtils.damp(mesh.rotation.x, targetRotX, 4.5, dt)
    }
  })

  return (
    <points ref={pointsRef} geometry={geo} frustumCulled={false}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.NormalBlending}
      />
    </points>
  )
}
