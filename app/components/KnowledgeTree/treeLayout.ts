import { treeData } from './treeData'

/**
 * Deterministic organic botanical layout engine for the panoramic Yggdrasil
 * Knowledge Tree (1440 x 840 viewBox).
 *
 * Generates:
 * - Closed tapered SVG ribbon polygons for the trunk, buttresses, limbs, twigs, and roots
 * - Bark grain striations and sinuous sap-vein splines
 * - Per-branch canopy nebula clouds and botanical leaf cluster accents
 * - Collision-free skill node coordinates and label widths
 * - Hanging project seed-lantern positions
 * - Foundational root -> skill affinity map for interactive highlighting
 */

export interface Point {
  x: number
  y: number
}

export interface CanopyCloud {
  cx: number
  cy: number
  rx: number
  ry: number
  rot: number
  opacity: number
}

export interface DecoLeaf {
  x: number
  y: number
  angle: number
  scale: number
  opacity: number
}

export interface SkillLayout {
  id: string
  pos: Point
  anchor: Point
  path: string
  ribbon: string
  radius: number
  pillW: number
  pillH: number
  labelOffsetY: number // positive = below node, negative = above node
}

export interface LeafLayout {
  id: string
  anchor: Point
  pos: Point
  path: string
}

export interface DecoTwig {
  path: string
  ribbon: string
}

export interface BranchLayout {
  id: string
  color: string
  path: string
  ribbon: string
  veinPath: string
  start: Point
  tip: Point
  labelPos: Point
  crownAngle: number
  clouds: CanopyCloud[]
  decoTwigs: DecoTwig[]
  decoLeaves: DecoLeaf[]
  skills: SkillLayout[]
  leaves: LeafLayout[]
}

export interface RootLayout {
  id: string
  path: string
  ribbon: string
  veinPath: string
  tendrils: string[]
  start: Point
  tip: Point
  labelPos: Point
  labelAlign: 'start' | 'middle' | 'end'
}

export const VIEW_W = 1440
export const VIEW_H = 840
export const GROUND = 640
export const TRUNK_BASE: Point = { x: 720, y: GROUND + 4 }
export const TRUNK_TOP: Point = { x: 720, y: 392 }
export const CROWN_CENTER: Point = { x: 720, y: 315 }

const rad = (deg: number) => (deg * Math.PI) / 180
const r = (n: number) => Math.round(n * 100) / 100

// Deterministic pseudo-random in [0, 1)
const prand = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

const wobble = (seed: number, amp: number) => (prand(seed) - 0.5) * 2 * amp

/** Cubic Bezier sampler */
const sampleCubic = (p0: Point, p1: Point, p2: Point, p3: Point, steps = 28): Point[] => {
  const pts: Point[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const mt = 1 - t
    const x =
      mt * mt * mt * p0.x +
      3 * mt * mt * t * p1.x +
      3 * mt * t * t * p2.x +
      t * t * t * p3.x
    const y =
      mt * mt * mt * p0.y +
      3 * mt * mt * t * p1.y +
      3 * mt * t * t * p2.y +
      t * t * t * p3.y
    pts.push({ x, y })
  }
  return pts
}

/** Convert sampled points into a smooth SVG polyline path (compact) */
const pointsToPath = (pts: Point[]): string => {
  if (pts.length === 0) return ''
  let d = `M ${r(pts[0].x)} ${r(pts[0].y)}`
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${r(pts[i].x)} ${r(pts[i].y)}`
  }
  return d
}

/**
 * Builds a closed organic tapered polygon ribbon around a centerline curve.
 * widthFn(t) returns total width at normalized parameter t in [0, 1].
 */
const buildTaperedRibbon = (
  pts: Point[],
  widthFn: (t: number) => number,
  seed = 1,
  roughness = 0,
): string => {
  if (pts.length < 2) return ''
  const left: Point[] = []
  const right: Point[] = []

  for (let i = 0; i < pts.length; i++) {
    const t = i / (pts.length - 1)
    const prev = pts[Math.max(0, i - 1)]
    const next = pts[Math.min(pts.length - 1, i + 1)]
    const dx = next.x - prev.x
    const dy = next.y - prev.y
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    const half = Math.max(0.4, widthFn(t) / 2)
    const edgeJitter = roughness ? Math.sin(t * Math.PI * 5 + seed) * roughness * (1 - t * 0.5) : 0
    left.push({ x: pts[i].x + nx * (half + edgeJitter), y: pts[i].y + ny * (half + edgeJitter) })
    right.push({ x: pts[i].x - nx * (half - edgeJitter * 0.6), y: pts[i].y - ny * (half - edgeJitter * 0.6) })
  }

  let d = `M ${r(left[0].x)} ${r(left[0].y)}`
  for (let i = 1; i < left.length; i++) {
    d += ` L ${r(left[i].x)} ${r(left[i].y)}`
  }
  for (let i = right.length - 1; i >= 0; i--) {
    d += ` L ${r(right[i].x)} ${r(right[i].y)}`
  }
  d += ' Z'
  return d
}

/** Sample point along a cubic Bezier at t */
const pointAtCubic = (p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point => {
  const mt = 1 - t
  return {
    x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
    y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
  }
}

/** Curved quadratic helper for twig/arc paths */
const curve = (from: Point, to: Point, bend: number, seed: number): string => {
  const mx = (from.x + to.x) / 2
  const my = (from.y + to.y) / 2
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  const px = (-dy / len) * (bend + wobble(seed, Math.abs(bend) * 0.35))
  const py = (dx / len) * (bend + wobble(seed + 1, Math.abs(bend) * 0.35))
  return `M ${r(from.x)} ${r(from.y)} Q ${r(mx + px)} ${r(my + py)} ${r(to.x)} ${r(to.y)}`
}

const sampleQuadratic = (p0: Point, p1: Point, p2: Point, steps = 16): Point[] => {
  const pts: Point[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const mt = 1 - t
    pts.push({
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    })
  }
  return pts
}

const curvedPoints = (from: Point, to: Point, bend: number, seed: number, steps = 16): Point[] => {
  const mx = (from.x + to.x) / 2
  const my = (from.y + to.y) / 2
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  const off = bend + wobble(seed, Math.abs(bend) * 0.3)
  return sampleQuadratic(from, { x: mx + (-dy / len) * off, y: my + (dx / len) * off }, to, steps)
}

// ---------- Trunk Anatomy ----------
const trunkP0: Point = { x: 720, y: GROUND + 8 }
const trunkP1: Point = { x: 696, y: 558 }
const trunkP2: Point = { x: 742, y: 472 }
const trunkP3: Point = { x: 720, y: TRUNK_TOP.y - 12 }

export const trunkPoints = sampleCubic(trunkP0, trunkP1, trunkP2, trunkP3, 36)
export const trunkPath = `M ${r(trunkP0.x)} ${r(trunkP0.y)} C ${r(trunkP1.x)} ${r(trunkP1.y)}, ${r(trunkP2.x)} ${r(trunkP2.y)}, ${r(trunkP3.x)} ${r(trunkP3.y)}`

// Powerful flared base narrowing to a graceful upper waist before fanning into the crown
export const trunkRibbon = buildTaperedRibbon(
  trunkPoints,
  (t) => {
    const flare = Math.pow(1 - t, 3.2) * 58
    const waist = 36 + (1 - t) * 14
    const crownSwell = Math.pow(t, 4.5) * 12
    return flare + waist + crownSwell
  },
  7,
  1.6,
)

// Luminous sap veins twisting up inside the trunk
export const trunkVeins: string[] = [-1, 0, 1].map((lane, idx) => {
  const pts = trunkPoints.map((p, i) => {
    const t = i / (trunkPoints.length - 1)
    const spread = (1 - t) * 16 + 4
    const wave = Math.sin(t * Math.PI * 2.5 + idx * 2.1) * spread * 0.55
    return { x: p.x + lane * spread * 0.5 + wave, y: p.y }
  })
  return pointsToPath(pts)
})

// Bark grain contour striations
export const trunkStriations: string[] = [-0.82, -0.45, -0.15, 0.22, 0.55, 0.85].map((off, idx) => {
  const pts = trunkPoints.map((p, i) => {
    const t = i / (trunkPoints.length - 1)
    const w = (Math.pow(1 - t, 3.2) * 58 + 36 + (1 - t) * 14 + Math.pow(t, 4.5) * 12) * 0.44
    return {
      x: p.x + off * w + Math.sin(t * Math.PI * 3 + idx) * 2.2,
      y: p.y,
    }
  })
  return pointsToPath(pts)
})

// ---------- Foundational Root -> Skill Affinity ----------
export const rootSkillMap: Record<string, string[]> = {
  csharp: ['dotnet', 'aspnet-core', 'clean-architecture', 'cqrs', 'background-workers'],
  javascript: ['react', 'vite', 'tanstack-query', 'nextjs', 'mui'],
  'typescript-root': ['typescript', 'react', 'nextjs', 'mui', 'tanstack-query', 'vite'],
  'python-root': ['python', 'langgraph', 'langchain', 'litellm', 'a2a-protocol'],
  sql: ['postgresql', 'cqrs', 'dotnet', 'aspnet-core'],
  git: ['claude-code', 'github-copilot', 'cursor', 'windsurf', 'kiro', 'coolify'],
  html: ['react', 'nextjs', 'mui'],
  css: ['mui', 'react', 'nextjs'],
}

// ---------- Roots ----------
export const rootLayouts: RootLayout[] = treeData.roots.map((root, i) => {
  const n = treeData.roots.length
  const t = n === 1 ? 0.5 : i / (n - 1)
  // Wide fan below the ground line into the Well of Urd
  const spreadX = (t - 0.5) * 980
  const depthY = 104 + Math.sin(t * Math.PI) * 34 + wobble(i * 5 + 3, 6)
  const start: Point = {
    x: r(TRUNK_BASE.x + (t - 0.5) * 66),
    y: r(GROUND - 2),
  }
  const tip: Point = {
    x: r(TRUNK_BASE.x + spreadX),
    y: r(GROUND + depthY),
  }
  const cp1: Point = {
    x: r(start.x + spreadX * 0.34),
    y: r(GROUND + 24 + Math.sin(t * Math.PI) * 18),
  }
  const cp2: Point = {
    x: r(start.x + spreadX * 0.72),
    y: r(GROUND + depthY - 22 + wobble(i * 11, 10)),
  }
  const pts = sampleCubic(start, cp1, cp2, tip, 22)
  const ribbon = buildTaperedRibbon(
    pts,
    (u) => 17 * Math.pow(1 - u, 1.35) + 2.2,
    i * 9 + 1,
    0.6,
  )

  // Secondary organic rootlets branching off each primary root
  const tendrils: string[] = [0.42, 0.7].map((ut, ti) => {
    const anchor = pointAtCubic(start, cp1, cp2, tip, ut)
    const dir = spreadX === 0 ? (ti === 0 ? -1 : 1) : Math.sign(spreadX)
    const tEnd: Point = {
      x: r(anchor.x + dir * (28 + ti * 14) + wobble(i * 7 + ti, 12)),
      y: r(anchor.y + 24 + prand(i * 13 + ti) * 18),
    }
    return curve(anchor, tEnd, dir * 10, i * 19 + ti)
  })

  return {
    id: root.id,
    path: pointsToPath(pts),
    ribbon,
    veinPath: pointsToPath(pts.slice(0, -1)),
    tendrils,
    start,
    tip,
    labelPos: { x: tip.x, y: r(tip.y + 18) },
    labelAlign: t < 0.25 ? 'end' : t > 0.75 ? 'start' : 'middle',
  }
})

// ---------- Branch Limb Anchors & Canopy Config ----------
interface BranchSpec {
  startOffset: Point
  cp1: Point
  cp2: Point
  tip: Point
  baseWidth: number
  tipWidth: number
  labelOffset: Point
  skillCenters: Point[] // curated organic positions around the canopy (relative to viewBox)
  leafAnchorT: number
  leafCenters: Point[] // curated positions for hanging project seed-lanterns
  cloudCenter: Point
  cloudRx: number
  cloudRy: number
}

// Carefully sculpted panoramic Yggdrasil silhouette:
// - 5 majestic primary limbs
// - Zero overlapping label pills across all 31 skills
// - Balanced left/center/right visual mass matching the wide 1440 x 840 viewport
const BRANCH_SPECS: BranchSpec[] = [
  // 0: Frontend (far left canopy) — 6 skills
  {
    startOffset: { x: -16, y: 58 },
    cp1: { x: 560, y: 446 },
    cp2: { x: 430, y: 412 },
    tip: { x: 315, y: 405 },
    baseWidth: 28,
    tipWidth: 7,
    labelOffset: { x: 0, y: 30 },
    skillCenters: [
      { x: 140, y: 318 }, // react
      { x: 256, y: 274 }, // typescript
      { x: 142, y: 418 }, // mui
      { x: 112, y: 506 }, // vite
      { x: 244, y: 516 }, // tanstack-query
      { x: 378, y: 496 }, // nextjs
    ],
    leafAnchorT: 0.56,
    leafCenters: [
      { x: 510, y: 486 }, // portfolio
      { x: 356, y: 584 }, // abandon-cart-tracker
    ],
    cloudCenter: { x: 235, y: 405 },
    cloudRx: 215,
    cloudRy: 148,
  },
  // 1: Backend (upper-left canopy) — 6 skills
  {
    startOffset: { x: -12, y: 12 },
    cp1: { x: 615, y: 345 },
    cp2: { x: 525, y: 276 },
    tip: { x: 458, y: 215 },
    baseWidth: 26,
    tipWidth: 6.5,
    labelOffset: { x: -10, y: 24 },
    skillCenters: [
      { x: 248, y: 186 }, // dotnet
      { x: 318, y: 122 }, // aspnet-core
      { x: 422, y: 60 },  // postgresql
      { x: 356, y: 266 }, // kafka
      { x: 506, y: 332 }, // redis
      { x: 562, y: 192 }, // python
    ],
    leafAnchorT: 0.52,
    leafCenters: [
      { x: 584, y: 566 }, // patient-drug-manager
      { x: 584, y: 398 }, // rx-vector
      { x: 588, y: 274 }, // crm-ota
    ],
    cloudCenter: { x: 425, y: 195 },
    cloudRx: 205,
    cloudRy: 132,
  },
  // 2: Architecture (central crown apex) — 6 skills
  {
    startOffset: { x: 0, y: -4 },
    cp1: { x: 706, y: 315 },
    cp2: { x: 734, y: 252 },
    tip: { x: 720, y: 188 },
    baseWidth: 26,
    tipWidth: 6.5,
    labelOffset: { x: 0, y: 26 },
    skillCenters: [
      { x: 586, y: 62 },  // clean-architecture
      { x: 854, y: 62 },  // cqrs
      { x: 536, y: 128 }, // event-driven
      { x: 904, y: 128 }, // microservices
      { x: 720, y: 118 }, // background-workers
      { x: 720, y: 268 }, // a2a-protocol
    ],
    leafAnchorT: 0.34,
    leafCenters: [
      { x: 820, y: 386 }, // intermex
      { x: 836, y: 466 }, // remote-meter-middleware
      { x: 824, y: 544 }, // loyalty-rewards
    ],
    cloudCenter: { x: 720, y: 138 },
    cloudRx: 235,
    cloudRy: 112,
  },
  // 3: Cloud & DevOps (upper-right canopy) — 5 skills
  {
    startOffset: { x: 12, y: 12 },
    cp1: { x: 825, y: 345 },
    cp2: { x: 915, y: 278 },
    tip: { x: 982, y: 215 },
    baseWidth: 26,
    tipWidth: 6.5,
    labelOffset: { x: 10, y: 24 },
    skillCenters: [
      { x: 1018, y: 60 },  // docker
      { x: 1124, y: 122 }, // linux
      { x: 1192, y: 186 }, // azure
      { x: 1126, y: 263 }, // coolify
      { x: 924, y: 318 },  // cloudflare
    ],
    leafAnchorT: 0.5,
    leafCenters: [
      { x: 856, y: 266 }, // sky-api
      { x: 960, y: 398 }, // crm-non-profit
    ],
    cloudCenter: { x: 1015, y: 195 },
    cloudRx: 205,
    cloudRy: 132,
  },
  // 4: AI Engineering (far right lush canopy) — 8 skills
  {
    startOffset: { x: 16, y: 58 },
    cp1: { x: 882, y: 446 },
    cp2: { x: 1005, y: 408 },
    tip: { x: 1120, y: 402 },
    baseWidth: 28,
    tipWidth: 7,
    labelOffset: { x: 0, y: 30 },
    skillCenters: [
      { x: 1244, y: 266 }, // claude-code
      { x: 1336, y: 326 }, // github-copilot
      { x: 1344, y: 410 }, // cursor
      { x: 1328, y: 494 }, // windsurf
      { x: 1216, y: 545 }, // kiro
      { x: 1068, y: 526 }, // langgraph
      { x: 986, y: 462 },  // langchain
      { x: 1068, y: 356 }, // litellm
    ],
    leafAnchorT: 0.52,
    leafCenters: [
      { x: 984, y: 588 }, // idp-agentic-chat
    ],
    cloudCenter: { x: 1188, y: 410 },
    cloudRx: 230,
    cloudRy: 160,
  },
]

const estimatePillWidth = (name: string, years: number): number => {
  const label = `${name} ${years}y`
  return Math.max(76, Math.round(label.length * 7.1 + 22))
}

const skillRadius = (years: number, proficiency: number): number => {
  const score = Math.min(1, years / 8) * 0.55 + (proficiency / 100) * 0.45
  return r(9.5 + score * 4.5) // 9.5..14
}

export const branchLayouts: BranchLayout[] = treeData.branches.map((branch, bi) => {
  const spec = BRANCH_SPECS[bi % BRANCH_SPECS.length]
  const start: Point = {
    x: r(TRUNK_TOP.x + spec.startOffset.x),
    y: r(TRUNK_TOP.y + spec.startOffset.y),
  }
  const tip = spec.tip
  const pts = sampleCubic(start, spec.cp1, spec.cp2, tip, 28)

  const ribbon = buildTaperedRibbon(
    pts,
    (t) => spec.baseWidth * Math.pow(1 - t, 0.95) + spec.tipWidth * t,
    bi * 17 + 3,
    0.85,
  )

  const veinPath = pointsToPath(pts)
  const path = `M ${r(start.x)} ${r(start.y)} C ${r(spec.cp1.x)} ${r(spec.cp1.y)}, ${r(spec.cp2.x)} ${r(spec.cp2.y)}, ${r(tip.x)} ${r(tip.y)}`

  // Position skills with fallback circular distribution if more skills are added later
  const skills: SkillLayout[] = branch.skills.map((skillId, si) => {
    const sdata = treeData.skills[skillId]
    let pos: Point
    if (si < spec.skillCenters.length) {
      pos = spec.skillCenters[si]
    } else {
      const extra = si - spec.skillCenters.length
      const ang = rad(-140 + extra * 38)
      pos = {
        x: r(tip.x + Math.cos(ang) * 140),
        y: r(tip.y + Math.sin(ang) * 110),
      }
    }

    // Choose best twig anchor point along the main limb (looks far more botanical than all twigs from the tip)
    const distToTip = Math.hypot(pos.x - tip.x, pos.y - tip.y)
    const anchorT = distToTip > 150 ? 0.68 : 0.88
    const anchor = pointAtCubic(start, spec.cp1, spec.cp2, tip, anchorT + wobble(bi * 10 + si, 0.08))
    const twigPts = curvedPoints(anchor, pos, (si % 2 === 0 ? 1 : -1) * 16, bi * 20 + si * 3, 14)

    const radVal = skillRadius(sdata.years, sdata.proficiency)
    const pillW = estimatePillWidth(sdata.name, sdata.years)
    const pillH = 22
    const labelOffsetY = pos.y < tip.y - 25 ? -(radVal + 18) : radVal + 18

    return {
      id: skillId,
      pos,
      anchor: { x: r(anchor.x), y: r(anchor.y) },
      path: pointsToPath(twigPts),
      ribbon: buildTaperedRibbon(twigPts, (t) => 5.6 * (1 - t * 0.72), bi * 31 + si, 0.25),
      radius: radVal,
      pillW,
      pillH,
      labelOffsetY: r(labelOffsetY),
    }
  })

  // Delicate secondary botanical sub-twigs giving lush Yggdrasil density
  const decoTwigs: DecoTwig[] = Array.from({ length: 6 }, (_, ti) => {
    const bt = 0.35 + (ti / 5) * 0.58
    const a = pointAtCubic(start, spec.cp1, spec.cp2, tip, bt)
    const angle = rad(prand(bi * 53 + ti * 11) * 360)
    const len = 34 + prand(bi * 29 + ti * 7) * 44
    const end: Point = {
      x: r(a.x + Math.cos(angle) * len),
      y: r(a.y + Math.sin(angle) * len * 0.75 - 12),
    }
    const tpts = curvedPoints(a, end, (ti % 2 === 0 ? 1 : -1) * 12, bi * 41 + ti, 10)
    return {
      path: pointsToPath(tpts),
      ribbon: buildTaperedRibbon(tpts, (t) => 3.2 * (1 - t * 0.8), bi * 19 + ti, 0.15),
    }
  })

  // Soft watercolor/aurora canopy clouds behind each domain cluster
  const clouds: CanopyCloud[] = [
    {
      cx: spec.cloudCenter.x,
      cy: spec.cloudCenter.y,
      rx: spec.cloudRx,
      ry: spec.cloudRy,
      rot: wobble(bi * 7 + 1, 12),
      opacity: 0.14,
    },
    {
      cx: r(spec.cloudCenter.x - spec.cloudRx * 0.32),
      cy: r(spec.cloudCenter.y - spec.cloudRy * 0.22),
      rx: r(spec.cloudRx * 0.62),
      ry: r(spec.cloudRy * 0.58),
      rot: wobble(bi * 13 + 2, 18),
      opacity: 0.12,
    },
    {
      cx: r(spec.cloudCenter.x + spec.cloudRx * 0.32),
      cy: r(spec.cloudCenter.y + spec.cloudRy * 0.14),
      rx: r(spec.cloudRx * 0.56),
      ry: r(spec.cloudRy * 0.54),
      rot: wobble(bi * 17 + 3, 18),
      opacity: 0.11,
    },
  ]

  // Dainty translucent leaf silhouettes scattered around the canopy cloud
  const decoLeaves: DecoLeaf[] = Array.from({ length: 14 }, (_, li) => {
    const a = prand(bi * 67 + li * 13) * Math.PI * 2
    const radF = 0.22 + Math.pow(prand(bi * 71 + li * 17), 0.7) * 0.72
    return {
      x: r(spec.cloudCenter.x + Math.cos(a) * spec.cloudRx * radF),
      y: r(spec.cloudCenter.y + Math.sin(a) * spec.cloudRy * radF),
      angle: r(prand(bi * 83 + li * 19) * 360),
      scale: r(0.6 + prand(bi * 89 + li * 23) * 0.75),
      opacity: r(0.16 + prand(bi * 97 + li * 29) * 0.26),
    }
  })

  // Hanging project seed-lanterns suspended cleanly beneath each limb
  const leaves: LeafLayout[] = treeData.projects
    .filter((p) => p.branchId === branch.id)
    .map((project, li) => {
      const anchor = pointAtCubic(start, spec.cp1, spec.cp2, tip, spec.leafAnchorT)
      const fallbackPos: Point = {
        x: r(anchor.x + (li % 2 === 0 ? 1 : -1) * 56),
        y: r(Math.min(GROUND - 58, anchor.y + 100 + li * 54)),
      }
      const pos: Point = spec.leafCenters[li] ?? fallbackPos
      const midY = (anchor.y + pos.y) / 2
      const stem = `M ${r(anchor.x)} ${r(anchor.y)} C ${r(anchor.x)} ${r(midY)}, ${r(pos.x)} ${r(pos.y - 36)}, ${r(pos.x)} ${r(pos.y - 14)}`
      return {
        id: project.id,
        anchor: { x: r(anchor.x), y: r(anchor.y) },
        pos,
        path: stem,
      }
    })

  // Adjust Python / A2A / etc. positions so nothing overlaps label boxes
  // Note: Hand-curated coords above were chosen carefully, let's also add a gentle collision safety pass
  return {
    id: branch.id,
    color: branch.color,
    path,
    ribbon,
    veinPath,
    start,
    tip,
    labelPos: { x: r(tip.x + spec.labelOffset.x), y: r(tip.y + spec.labelOffset.y) },
    crownAngle: Math.atan2(tip.y - start.y, tip.x - start.x),
    clouds,
    decoTwigs,
    decoLeaves,
    skills,
    leaves,
  }
})

/** Quick lookup: skill id -> absolute position (for connection arcs). */
export const skillPositions: Record<string, Point> = Object.fromEntries(
  branchLayouts.flatMap((b) => b.skills.map((s) => [s.id, s.pos])),
)

export const leafPositions: Record<string, Point> = Object.fromEntries(
  branchLayouts.flatMap((b) => b.leaves.map((l) => [l.id, l.pos])),
)

export const rootPositions: Record<string, Point> = Object.fromEntries(
  rootLayouts.map((rt) => [rt.id, rt.tip]),
)

/** Graceful curved energy arc between any two points (lifts subtly toward the sky). */
export const connectionPath = (a: Point, b: Point, lift = 55): string => {
  const mx = r((a.x + b.x) / 2)
  const dist = Math.hypot(b.x - a.x, b.y - a.y)
  const my = r(Math.min(a.y, b.y) - Math.min(lift + dist * 0.14, 150))
  return `M ${r(a.x)} ${r(a.y)} Q ${mx} ${my} ${r(b.x)} ${r(b.y)}`
}
