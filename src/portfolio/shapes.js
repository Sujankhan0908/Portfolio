// Deterministic pseudo-random helper so shapes look consistent across loads
function mulberry32(seed) {
  let a = seed >>> 0
  return function rand() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function getParticleCount() {
  if (typeof window === 'undefined') return 10000
  const narrow = window.innerWidth < 768
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches
  if (narrow || (coarse && window.innerWidth < 900)) return 5200
  return 12500
}

// Rasterize crisp 2D glyphs/paths on an offscreen canvas into 3D points
function sampleCanvas(count, draw, seed = 1, depth = 0.24, scale = 58, zCurve = null) {
  const rand = mulberry32(seed)
  const size = 420
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = '#000'
  ctx.strokeStyle = '#000'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  draw(ctx, size)

  const pixels = ctx.getImageData(0, 0, size, size).data
  const hits = []
  const step = 2
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      if (pixels[(y * size + x) * 4 + 3] > 120) {
        hits.push(x, y)
      }
    }
  }

  const out = new Float32Array(count * 3)
  const nHits = hits.length / 2
  if (nHits === 0) return out

  for (let i = 0; i < count; i++) {
    const pick = ((rand() * nHits) | 0) * 2
    const px = hits[pick] + (rand() - 0.5) * 1.8
    const py = hits[pick + 1] + (rand() - 0.5) * 1.8
    const x = (px - size * 0.5) / scale
    const y = (size * 0.5 - py) / scale
    let z = (rand() - 0.5) * depth
    if (zCurve) {
      const side = rand() > 0.5 ? 1 : -1
      z += zCurve(x, y, side, rand)
    }
    out[i * 3] = x
    out[i * 3 + 1] = y
    out[i * 3 + 2] = z
  }
  return out
}

// Helper to add a 3D box surface/volume into a point list
function pushBox(pts, cx, cy, cz, w, h, d, n, rand, rx = 0, ry = 0) {
  const cosX = Math.cos(rx)
  const sinX = Math.sin(rx)
  const cosY = Math.cos(ry)
  const sinY = Math.sin(ry)

  for (let i = 0; i < n; i++) {
    // Bias points to the faces so edges look sharp and sculptural
    const face = rand()
    let lx, ly, lz
    if (face < 0.78) {
      const pick = (rand() * 6) | 0
      lx = (rand() - 0.5) * w
      ly = (rand() - 0.5) * h
      lz = (rand() - 0.5) * d
      if (pick === 0) lx = w * 0.5
      else if (pick === 1) lx = -w * 0.5
      else if (pick === 2) ly = h * 0.5
      else if (pick === 3) ly = -h * 0.5
      else if (pick === 4) lz = d * 0.5
      else lz = -d * 0.5
    } else {
      lx = (rand() - 0.5) * w
      ly = (rand() - 0.5) * h
      lz = (rand() - 0.5) * d
    }

    // Rotate around X then Y
    const y1 = ly * cosX - lz * sinX
    const z1 = ly * sinX + lz * cosX
    const x2 = lx * cosY + z1 * sinY
    const z2 = -lx * sinY + z1 * cosY

    pts.push(cx + x2, cy + y1, cz + z2)
  }
}

function finalizePoints(pts, count, rand) {
  const out = new Float32Array(count * 3)
  const total = pts.length / 3
  for (let i = 0; i < count; i++) {
    const idx = i < total ? i * 3 : (((rand() * total) | 0) * 3)
    out[i * 3] = pts[idx]
    out[i * 3 + 1] = pts[idx + 1]
    out[i * 3 + 2] = pts[idx + 2]
  }
  return out
}

function rotateAllY(arr, angle) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i]
    const z = arr[i + 2]
    arr[i] = x * c + z * s
    arr[i + 2] = -x * s + z * c
  }
}

function rotateAllX(arr, angle) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  for (let i = 0; i < arr.length; i += 3) {
    const y = arr[i + 1]
    const z = arr[i + 2]
    arr[i + 1] = y * c - z * s
    arr[i + 2] = y * s + z * c
  }
}

// 0. Hero Name: SUJAN / KHAN
function makeName(count) {
  return sampleCanvas(
    count,
    (g, s) => {
      g.font = '800 122px Syne, Arial Black, sans-serif'
      g.fillText('SUJAN', s * 0.5, s * 0.36, s * 0.92)
      g.fillText('KHAN', s * 0.5, s * 0.65, s * 0.88)
      // Subtle underline bar accent
      g.fillRect(s * 0.18, s * 0.79, s * 0.64, 12)
    },
    101,
    0.26,
    68
  )
}

// 1. About: </>
function makeCode(count) {
  return sampleCanvas(
    count,
    (g, s) => {
      g.lineWidth = 34
      // Left chevron <
      g.beginPath()
      g.moveTo(s * 0.32, s * 0.30)
      g.lineTo(s * 0.12, s * 0.50)
      g.lineTo(s * 0.32, s * 0.70)
      g.stroke()
      // Right chevron >
      g.beginPath()
      g.moveTo(s * 0.68, s * 0.30)
      g.lineTo(s * 0.88, s * 0.50)
      g.lineTo(s * 0.68, s * 0.70)
      g.stroke()
      // Slash /
      g.beginPath()
      g.moveTo(s * 0.56, s * 0.22)
      g.lineTo(s * 0.44, s * 0.78)
      g.stroke()
    },
    202,
    0.35,
    78
  )
}

// 2. 3D T-Shirt silhouette with rounded chest/back volume
function makeTShirt(count) {
  const rand = mulberry32(303)
  const arr = sampleCanvas(
    count,
    (g) => {
      const p = new Path2D(
        'M142 64 Q210 118 278 64 L322 78 L398 158 L338 228 L294 192 L294 362 L126 362 L126 192 L82 228 L22 158 L98 78 Z'
      )
      g.fill(p)
      // Hollow out collar curve slightly for crisp tee look
      g.save()
      g.globalCompositeOperation = 'destination-out'
      g.beginPath()
      g.ellipse(210, 62, 54, 24, 0, 0, Math.PI * 2)
      g.fill()
      g.restore()
      // Subtle graphic stripe across chest
      g.save()
      g.globalCompositeOperation = 'destination-out'
      g.fillRect(156, 178, 108, 10)
      g.restore()
    },
    303,
    0.16,
    82,
    (x, y, side) => {
      // Sculpt realistic fabric depth around torso & sleeves
      const torsoDist = Math.abs(x)
      const curve = Math.max(0, 1 - (torsoDist / 1.45) ** 2)
      const sleeveDrop = Math.max(0, Math.min(1, (y + 1.5) / 2.6))
      return side * (0.28 + curve * 0.34) * (0.72 + sleeveDrop * 0.28)
    }
  )
  // Slight organic pleat / wave on bottom hem
  for (let i = 0; i < arr.length; i += 3) {
    arr[i + 2] += Math.sin(arr[i] * 2.4) * 0.05 + (rand() - 0.5) * 0.04
  }
  rotateAllY(arr, -0.32)
  return arr
}

// 3. 3D Designer Chair (seat, curved backrest, 4 tapered legs, armrests, rails)
function makeChair(count) {
  const rand = mulberry32(404)
  const pts = []

  // Proportions mapped cleanly to [-2.2, 2.2]
  const seatCount = Math.floor(count * 0.28)
  const backCount = Math.floor(count * 0.30)
  const legCount = Math.floor(count * 0.26)
  const armCount = Math.floor(count * 0.16)

  // Seat cushion (soft rounded rectangle)
  pushBox(pts, 0, -0.18, 0.08, 1.9, 0.24, 1.75, seatCount, rand, 0, 0)

  // Slight curved ergonomic backrest
  for (let i = 0; i < backCount; i++) {
    const u = rand() - 0.5 // width
    const v = rand() // height 0..1
    const lx = u * 1.85
    const ly = -0.05 + v * 2.05
    const curve = -0.18 * (1 - 4 * u * u)
    const lean = -v * 0.32
    const thick = (rand() - 0.5) * 0.18
    // Keep top corners subtly rounded
    const cornerCut = Math.abs(u) > 0.42 && v > 0.88 ? 0.12 : 0
    pts.push(lx, ly - cornerCut, -0.78 + curve + lean + thick)
  }

  // 4 tapered legs
  const perLeg = Math.floor(legCount / 4)
  const legCoords = [
    [-0.78, 0.78, -0.08, 0.1],
    [0.78, 0.78, 0.08, 0.1],
    [-0.76, -0.74, -0.08, -0.1],
    [0.76, -0.74, 0.08, -0.1],
  ]
  for (const [bx, bz, tiltX, tiltZ] of legCoords) {
    for (let i = 0; i < perLeg; i++) {
      const t = rand() // 0 top, 1 bottom
      const r = 0.085 - t * 0.03
      const a = rand() * Math.PI * 2
      const px = bx + tiltX * t + Math.cos(a) * r
      const py = -0.26 - t * 1.65
      const pz = bz + tiltZ * t + Math.sin(a) * r
      pts.push(px, py, pz)
    }
  }

  // Crossbar stretchers + armrests
  const perArm = Math.floor(armCount / 4)
  // Left & right armrest top bars
  pushBox(pts, -0.92, 0.62, 0.0, 0.14, 0.11, 1.55, perArm, rand)
  pushBox(pts, 0.92, 0.62, 0.0, 0.14, 0.11, 1.55, perArm, rand)
  // Armrest vertical posts
  pushBox(pts, -0.92, 0.22, 0.66, 0.11, 0.74, 0.12, Math.floor(perArm * 0.5), rand)
  pushBox(pts, 0.92, 0.22, 0.66, 0.11, 0.74, 0.12, Math.floor(perArm * 0.5), rand)
  // Lower crossbar stretchers
  pushBox(pts, 0, -1.2, 0.02, 1.62, 0.08, 0.08, Math.floor(perArm * 0.5), rand)
  pushBox(pts, 0, -1.35, -0.78, 1.6, 0.08, 0.08, Math.floor(perArm * 0.5), rand)

  const arr = finalizePoints(pts, count, rand)
  rotateAllY(arr, -0.58)
  rotateAllX(arr, 0.14)
  return arr
}

// 4. Stacked Balls (5 balanced 3D spherical shells with slight physics wobble)
function makeStackedBalls(count) {
  const rand = mulberry32(505)
  const balls = [
    { x: -0.06, y: -1.72, z: 0.04, r: 0.58 },
    { x: 0.22, y: -0.76, z: -0.08, r: 0.52 },
    { x: -0.18, y: 0.12, z: 0.10, r: 0.46 },
    { x: 0.14, y: 0.92, z: -0.04, r: 0.42 },
    { x: -0.04, y: 1.68, z: 0.06, r: 0.37 },
  ]
  const pts = []
  const weights = balls.map((b) => b.r * b.r)
  const totalW = weights.reduce((a, b) => a + b, 0)

  // Slight floor shadow ring under bottom ball for grounding
  const baseCount = Math.floor(count * 0.06)
  for (let i = 0; i < baseCount; i++) {
    const a = rand() * Math.PI * 2
    const rad = 0.25 + rand() * 0.95
    pts.push(Math.cos(a) * rad, -2.30 + (rand() - 0.5) * 0.04, Math.sin(a) * rad)
  }

  const remaining = count - baseCount
  balls.forEach((b, idx) => {
    const n = Math.floor((weights[idx] / totalW) * remaining)
    for (let i = 0; i < n; i++) {
      // Uniform sphere surface with slight inner shell thickness
      const u = rand() * 2 - 1
      const theta = rand() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const shell = b.r * (0.94 + rand() * 0.08)
      pts.push(b.x + s * Math.cos(theta) * shell, b.y + u * shell, b.z + s * Math.sin(theta) * shell)
    }
  })

  return finalizePoints(pts, count, rand)
}

// 5. Fireworks (3D multi-burst chrysanthemum trails with gravity droop)
function makeFireworks(count) {
  const rand = mulberry32(606)
  const pts = []
  const bursts = [
    { cx: 0, cy: 0.2, cz: 0, radius: 2.15, rays: 34, share: 0.58 },
    { cx: -1.35, cy: 1.15, cz: -0.4, radius: 1.1, rays: 18, share: 0.22 },
    { cx: 1.4, cy: -0.85, cz: 0.35, radius: 0.98, rays: 16, share: 0.20 },
  ]

  for (const b of bursts) {
    const nBurst = Math.floor(count * b.share)
    const perRay = Math.max(8, Math.floor(nBurst / b.rays))
    for (let r = 0; r < b.rays; r++) {
      // Golden spiral directions for even 3D burst distribution
      const phi = Math.acos(1 - (2 * (r + 0.5)) / b.rays)
      const theta = Math.PI * (1 + Math.sqrt(5)) * r
      const dx = Math.sin(phi) * Math.cos(theta)
      const dy = Math.sin(phi) * Math.sin(theta)
      const dz = Math.cos(phi)
      const rayLen = b.radius * (0.82 + rand() * 0.26)

      for (let k = 0; k < perRay; k++) {
        // Denser near bright exploding tips
        const raw = rand()
        const t = Math.pow(raw, 0.55)
        const droop = t * t * 0.42
        const jitter = 0.025 + t * 0.04
        pts.push(
          b.cx + dx * rayLen * t + (rand() - 0.5) * jitter,
          b.cy + dy * rayLen * t - droop + (rand() - 0.5) * jitter,
          b.cz + dz * rayLen * t + (rand() - 0.5) * jitter
        )
      }
    }
  }
  return finalizePoints(pts, count, rand)
}

// 6. Layers (3 floating isometric architectural plates for Experience)
function makeLayers(count) {
  const rand = mulberry32(707)
  const pts = []
  const layersY = [-1.15, 0.0, 1.15]
  const perLayer = Math.floor(count / layersY.length)

  layersY.forEach((ly, idx) => {
    const scale = 1.0 - idx * 0.08
    const half = 1.65 * scale
    const rimCount = Math.floor(perLayer * 0.48)
    const fillCount = perLayer - rimCount

    // Crisp diamond perimeter border with thickness
    for (let i = 0; i < rimCount; i++) {
      const edge = (rand() * 4) | 0
      const t = (rand() - 0.5) * 2
      let lx = 0
      let lz = 0
      if (edge === 0) {
        lx = t * half
        lz = -half
      } else if (edge === 1) {
        lx = t * half
        lz = half
      } else if (edge === 2) {
        lx = -half
        lz = t * half
      } else {
        lx = half
        lz = t * half
      }
      pts.push(lx, ly + (rand() - 0.5) * 0.14, lz)
    }

    // Subtle interior lattice grid
    for (let i = 0; i < fillCount; i++) {
      let lx, lz
      if (rand() < 0.55) {
        // Snap lightly toward grid lines for technical blueprint feel
        const line = ((rand() * 5) | 0) - 2
        lx = (line / 2) * half * 0.85 + (rand() - 0.5) * 0.06
        lz = (rand() - 0.5) * 2 * half * 0.94
      } else {
        const line = ((rand() * 5) | 0) - 2
        lz = (line / 2) * half * 0.85 + (rand() - 0.5) * 0.06
        lx = (rand() - 0.5) * 2 * half * 0.94
      }
      pts.push(lx, ly + (rand() - 0.5) * 0.08, lz)
    }
  })

  const arr = finalizePoints(pts, count, rand)
  rotateAllY(arr, Math.PI * 0.25)
  rotateAllX(arr, 0.46)
  return arr
}

// 7. Contact: HI!
function makeHi(count) {
  return sampleCanvas(
    count,
    (g, s) => {
      g.font = '800 220px Syne, Arial Black, sans-serif'
      g.fillText('HI!', s * 0.5, s * 0.54, s * 0.86)
    },
    808,
    0.34,
    72
  )
}

export function makeShapes(count) {
  return [
    makeName(count),
    makeCode(count),
    makeTShirt(count),
    makeChair(count),
    makeStackedBalls(count),
    makeFireworks(count),
    makeLayers(count),
    makeHi(count),
  ]
}
