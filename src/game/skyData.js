import { ABOUT, EXPERIENCE, PROFILE, PROJECTS } from '../data/portfolio.js'

export const WORLD_RADIUS = 138
export const SOFT_EDGE_RADIUS = 116
export const MIN_ALTITUDE = 4
export const MAX_ALTITUDE = 48
export const LAND_DISTANCE = 19

// 7 scenic floating islands spread widely across the open sky
export const ISLANDS = [
  {
    id: 'about',
    label: 'About',
    title: 'About Me',
    x: 0,
    y: 12,
    z: -48,
    radius: 9.5,
    landOffset: { x: 0, y: 2.35, z: 4.8 },
    kind: 'about',
    data: ABOUT,
  },
  {
    id: 'tshirt',
    label: 'T-shirt',
    title: PROJECTS.tshirt.chapterTitle,
    x: -66,
    y: 18,
    z: -34,
    radius: 9.2,
    landOffset: { x: 0, y: 2.35, z: 5.0 },
    kind: 'project',
    project: PROJECTS.tshirt,
  },
  {
    id: 'chair',
    label: 'Chair',
    title: PROJECTS.chair.chapterTitle,
    x: 68,
    y: 15,
    z: -30,
    radius: 9.2,
    landOffset: { x: 0, y: 2.35, z: 4.9 },
    kind: 'project',
    project: PROJECTS.chair,
  },
  {
    id: 'ballstack',
    label: 'Ball Stack',
    title: PROJECTS.ballstack.chapterTitle,
    x: -54,
    y: 23,
    z: 46,
    radius: 8.8,
    landOffset: { x: 0, y: 2.35, z: 4.6 },
    kind: 'project',
    project: PROJECTS.ballstack,
  },
  {
    id: 'fireworks',
    label: 'Fireworks',
    title: PROJECTS.fireworks.chapterTitle,
    x: 0,
    y: 25,
    z: -98,
    radius: 10.0,
    landOffset: { x: 0, y: 2.4, z: 5.4 },
    kind: 'project',
    project: PROJECTS.fireworks,
  },
  {
    id: 'work',
    label: 'Work',
    title: 'Work Experience',
    x: 60,
    y: 21,
    z: 44,
    radius: 9.6,
    landOffset: { x: 0, y: 2.35, z: 5.0 },
    kind: 'work',
    data: EXPERIENCE,
  },
  {
    id: 'contact',
    label: 'Contact',
    title: 'Contact',
    x: 0,
    y: 17,
    z: 78,
    radius: 9.4,
    landOffset: { x: 0, y: 2.35, z: 5.0 },
    kind: 'contact',
    data: PROFILE,
  },
]

// Generate 30 glowing orbs along scenic flight arcs between islands
export const ORBS = (() => {
  const routes = [
    // Start -> About
    [[0, 14, 14], [0, 12, -48], 3],
    // About -> T-shirt
    [[0, 12, -48], [-66, 18, -34], 4],
    // About -> Chair
    [[0, 12, -48], [68, 15, -30], 4],
    // T-shirt -> Fireworks
    [[-66, 18, -34], [0, 25, -98], 4],
    // Chair -> Fireworks
    [[68, 15, -30], [0, 25, -98], 4],
    // T-shirt -> Ball Stack
    [[-66, 18, -34], [-54, 23, 46], 3],
    // Chair -> Work
    [[68, 15, -30], [60, 21, 44], 3],
    // Ball Stack -> Contact
    [[-54, 23, 46], [0, 17, 78], 2],
    // Work -> Contact
    [[60, 21, 44], [0, 17, 78], 3],
  ]

  const pts = []
  routes.forEach(([a, b, n], rIdx) => {
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1)
      const arcY = Math.sin(t * Math.PI) * 3.2
      const swayX = Math.sin(t * Math.PI + rIdx) * 3.4
      pts.push({
        id: pts.length,
        x: a[0] + (b[0] - a[0]) * t + swayX,
        y: a[1] + (b[1] - a[1]) * t + arcY,
        z: a[2] + (b[2] - a[2]) * t,
      })
    }
  })
  return pts.slice(0, 30)
})()
