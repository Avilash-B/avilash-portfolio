'use client'

import { useEffect, useRef } from 'react'
import { CROWN_CENTER, GROUND, VIEW_H, VIEW_W } from './treeLayout'

interface AtmosphereCanvasProps {
  darkMode: boolean
  isVisible: boolean
  reducedMotion: boolean
  view: { x: number; y: number; k: number }
  accentColor: string | null
  pointerRef: React.RefObject<{ x: number; y: number; active: boolean }>
}

interface Star {
  x: number
  y: number
  r: number
  alpha: number
  phase: number
  speed: number
  depth: number
}

interface Spore {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  phase: number
  life: number
  maxLife: number
  kind: 'gold' | 'cyan' | 'accent'
}

interface Wisp {
  lane: number // -1..1 horizontal spread near trunk
  progress: number // 0 (roots) -> 1 (canopy)
  speed: number
  size: number
  wobblePhase: number
}

const prand = (seed: number) => {
  const s = Math.sin(seed * 91.7 + 43.3) * 43758.5453123
  return s - Math.floor(s)
}

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return [124, 159, 255]
  const n = parseInt(clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const STARS: Star[] = Array.from({ length: 110 }, (_, i) => ({
  x: prand(i * 3 + 1),
  y: prand(i * 3 + 2) * 0.78,
  r: 0.6 + prand(i * 3 + 3) * 1.6,
  alpha: 0.2 + prand(i * 7 + 5) * 0.6,
  phase: prand(i * 11 + 2) * Math.PI * 2,
  speed: 0.6 + prand(i * 13 + 4) * 1.4,
  depth: 0.3 + prand(i * 17 + 6) * 0.7,
}))

const createSpore = (i: number, randomY = true): Spore => ({
  x: prand(i * 19 + 1) * VIEW_W,
  y: randomY ? prand(i * 23 + 2) * (GROUND + 40) : GROUND + 30 + prand(i * 29) * 80,
  vx: (prand(i * 31 + 3) - 0.5) * 12,
  vy: -(8 + prand(i * 37 + 4) * 16),
  r: 1.4 + prand(i * 41 + 5) * 2.8,
  phase: prand(i * 43 + 6) * Math.PI * 2,
  life: randomY ? prand(i * 47 + 7) * 14 : 0,
  maxLife: 10 + prand(i * 53 + 8) * 10,
  kind: i % 5 === 0 ? 'gold' : i % 3 === 0 ? 'accent' : 'cyan',
})

const WISPS: Wisp[] = Array.from({ length: 14 }, (_, i) => ({
  lane: (prand(i * 7 + 1) - 0.5) * 2,
  progress: prand(i * 13 + 3),
  speed: 0.08 + prand(i * 17 + 5) * 0.1,
  size: 2.2 + prand(i * 19 + 7) * 2.5,
  wobblePhase: prand(i * 23 + 9) * Math.PI * 2,
}))

/**
 * Lightweight GPU-friendly HTML5 Canvas layer rendering the celestial
 * atmosphere beneath the SVG Yggdrasil tree:
 * - Twinkling starfield with gentle cursor parallax
 * - Rotating sacred astrolabe / runic rings framing the crown
 * - Drifting golden Erdtree spores & branch-tinted bioluminescent pollen
 * - Rising trunk energy wisps & shimmering Well of Urd water ripples
 */
const AtmosphereCanvas = ({
  darkMode,
  isVisible,
  reducedMotion,
  view,
  accentColor,
  pointerRef,
}: AtmosphereCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const propsRef = useRef({ darkMode, isVisible, reducedMotion, view, accentColor })
  propsRef.current = { darkMode, isVisible, reducedMotion, view, accentColor }
  const drawStaticRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const spores: Spore[] = Array.from({ length: 58 }, (_, i) => createSpore(i, true))
    let width = 1
    let height = 1
    let dpr = 1
    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      if (propsRef.current.reducedMotion) drawStaticRef.current?.()
    }

    resize()
    const ro = new ResizeObserver(resize)
    if (canvas.parentElement) ro.observe(canvas.parentElement)

    const drawFrame = (now: number, scheduleNext = true) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now
      const { darkMode: isDark, isVisible: visible, reducedMotion: rm, view: cam, accentColor: accent } =
        propsRef.current

      if (!rm && visible) {
        elapsed += dt
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      // Compute uniform aspect-fit transform matching SVG preserveAspectRatio="xMidYMid meet"
      const svgScale = Math.min(width / VIEW_W, height / VIEW_H)
      const svgOffX = (width - VIEW_W * svgScale) / 2
      const svgOffY = (height - VIEW_H * svgScale) / 2
      const toScreenX = (vx: number) => svgOffX + (vx * cam.k + cam.x) * svgScale
      const toScreenY = (vy: number) => svgOffY + (vy * cam.k + cam.y) * svgScale

      const ptr = pointerRef.current
      const px = ptr && ptr.active ? (ptr.x - 0.5) * 2 : 0
      const py = ptr && ptr.active ? (ptr.y - 0.5) * 2 : 0

      const [ar, ag, ab] = accent ? hexToRgb(accent) : isDark ? [124, 159, 255] : [79, 130, 220]

      // 1. Soft atmospheric crown nebula bloom
      const cx = toScreenX(CROWN_CENTER.x)
      const cy = toScreenY(CROWN_CENTER.y)
      const bloomR = Math.max(width, height) * 0.48
      const nebGrad = ctx.createRadialGradient(cx, cy, bloomR * 0.05, cx, cy, bloomR)
      if (isDark) {
        nebGrad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${accent ? 0.14 : 0.09})`)
        nebGrad.addColorStop(0.5, 'rgba(56, 42, 112, 0.06)')
        nebGrad.addColorStop(1, 'rgba(6, 9, 20, 0)')
      } else {
        nebGrad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${accent ? 0.16 : 0.1})`)
        nebGrad.addColorStop(0.55, 'rgba(196, 181, 253, 0.08)')
        nebGrad.addColorStop(1, 'rgba(245, 247, 251, 0)')
      }
      ctx.fillStyle = nebGrad
      ctx.fillRect(0, 0, width, height)

      // 2. Twinkling starfield / sunlit motes with subtle depth parallax
      for (const s of STARS) {
        const twinkle = rm ? 0.7 : 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.phase)
        const sx = s.x * width - px * 16 * s.depth
        const sy = s.y * height - py * 10 * s.depth
        ctx.beginPath()
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2)
        if (isDark) {
          ctx.fillStyle = `rgba(218, 232, 255, ${(s.alpha * twinkle * 0.65).toFixed(3)})`
        } else {
          ctx.fillStyle = `rgba(79, 108, 178, ${(s.alpha * twinkle * 0.25).toFixed(3)})`
        }
        ctx.fill()
      }

      // 3. Sacred Yggdrasil Astrolabe / Runic Halo Rings behind the crown
      const ringR1 = 355 * svgScale * cam.k
      const ringR2 = 290 * svgScale * cam.k
      ctx.save()
      ctx.translate(cx, cy)

      // Outer dashed runic circle
      ctx.save()
      ctx.rotate(rm ? 0 : elapsed * 0.025)
      ctx.strokeStyle = isDark
        ? `rgba(${ar}, ${ag}, ${ab}, 0.14)`
        : `rgba(67, 97, 168, 0.16)`
      ctx.lineWidth = 1
      ctx.setLineDash([4, 14])
      ctx.beginPath()
      ctx.arc(0, 0, ringR1, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])

      // Subtle cardinal ticks along outer ring
      const tickCount = 36
      for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * Math.PI * 2
        const major = i % 9 === 0
        const len = major ? 10 : 4
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * (ringR1 - len), Math.sin(a) * (ringR1 - len))
        ctx.lineTo(Math.cos(a) * (ringR1 + len * 0.4), Math.sin(a) * (ringR1 + len * 0.4))
        ctx.strokeStyle = isDark
          ? major
            ? 'rgba(255, 213, 79, 0.32)'
            : 'rgba(148, 175, 255, 0.14)'
          : major
            ? 'rgba(180, 128, 22, 0.35)'
            : 'rgba(67, 97, 168, 0.14)'
        ctx.lineWidth = major ? 1.4 : 0.8
        ctx.stroke()
      }
      ctx.restore()

      // Inner counter-rotating subtle celestial arc
      ctx.save()
      ctx.rotate(rm ? 0.4 : -elapsed * 0.018)
      ctx.strokeStyle = isDark ? 'rgba(255, 213, 79, 0.11)' : 'rgba(180, 128, 22, 0.14)'
      ctx.lineWidth = 0.9
      ctx.beginPath()
      ctx.arc(0, 0, ringR2, -Math.PI * 0.92, -Math.PI * 0.08)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, 0, ringR2, Math.PI * 0.12, Math.PI * 0.88)
      ctx.stroke()
      ctx.restore()

      ctx.restore()

      // 4. Well of Urd horizontal shimmering light reflections below ground
      const groundY = toScreenY(GROUND + 4)
      const wellCx = toScreenX(720)
      const wellRx = 520 * svgScale * cam.k
      const wellRy = 86 * svgScale * cam.k
      const wellGrad = ctx.createRadialGradient(wellCx, groundY + wellRy * 0.25, 4, wellCx, groundY + wellRy * 0.25, wellRx * 0.9)
      if (isDark) {
        wellGrad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.16)`)
        wellGrad.addColorStop(0.45, 'rgba(77, 208, 225, 0.06)')
        wellGrad.addColorStop(1, 'rgba(6, 9, 20, 0)')
      } else {
        wellGrad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.14)`)
        wellGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.06)')
        wellGrad.addColorStop(1, 'rgba(245, 247, 251, 0)')
      }
      ctx.fillStyle = wellGrad
      ctx.beginPath()
      ctx.ellipse(wellCx, groundY + wellRy * 0.35, wellRx, wellRy, 0, 0, Math.PI * 2)
      ctx.fill()

      // Animated water ripple bands
      for (let i = 0; i < 4; i++) {
        const ripplePhase = rm ? i * 0.25 : (elapsed * 0.18 + i * 0.25) % 1
        const rx = (110 + ripplePhase * 340) * svgScale * cam.k
        const ry = (12 + ripplePhase * 42) * svgScale * cam.k
        const ra = (1 - ripplePhase) * (isDark ? 0.18 : 0.14)
        ctx.strokeStyle = isDark
          ? `rgba(124, 185, 255, ${ra.toFixed(3)})`
          : `rgba(59, 130, 246, ${ra.toFixed(3)})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.ellipse(wellCx, groundY + 18 * svgScale * cam.k, rx, ry, 0, 0, Math.PI * 2)
        ctx.stroke()
      }

      // 5. Rising energy wisps ascending from the roots up the trunk
      if (!rm && visible) {
        for (const w of WISPS) {
          w.progress += w.speed * dt
          if (w.progress > 1) w.progress = 0
          const p = w.progress
          const vy = GROUND + 40 - p * 380
          const sway = Math.sin(elapsed * 2 + w.wobblePhase + p * 6) * (10 + p * 42)
          const vx = 720 + w.lane * (32 * (1 - p) + 140 * p * p) + sway
          const wx = toScreenX(vx)
          const wy = toScreenY(vy)
          const alpha = Math.sin(p * Math.PI) * (isDark ? 0.55 : 0.42)
          const wr = w.size * svgScale * cam.k * 2.2
          const wg = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr)
          wg.addColorStop(0, `rgba(255, 224, 130, ${alpha.toFixed(3)})`)
          wg.addColorStop(0.5, `rgba(${ar}, ${ag}, ${ab}, ${(alpha * 0.5).toFixed(3)})`)
          wg.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`)
          ctx.fillStyle = wg
          ctx.beginPath()
          ctx.arc(wx, wy, wr, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // 6. Drifting golden Erdtree pollen & bioluminescent spores
      for (let i = 0; i < spores.length; i++) {
        const sp = spores[i]
        if (!rm && visible) {
          sp.life += dt
          const wind = Math.sin(elapsed * 0.6 + sp.phase) * 14
          sp.x += (sp.vx + wind + px * 8) * dt
          sp.y += sp.vy * dt
          if (sp.life > sp.maxLife || sp.y < -30 || sp.x < -30 || sp.x > VIEW_W + 30) {
            spores[i] = createSpore(i + Math.floor(elapsed * 10), false)
          }
        }
        const fade = Math.sin(Math.min(1, sp.life / sp.maxLife) * Math.PI)
        const sx = toScreenX(sp.x)
        const sy = toScreenY(sp.y)
        const sr = sp.r * Math.max(0.75, svgScale * cam.k * 1.1)
        const alpha = fade * (isDark ? 0.72 : 0.48)
        if (alpha <= 0.01) continue

        let rgb: [number, number, number]
        if (sp.kind === 'gold') rgb = isDark ? [255, 213, 79] : [202, 138, 4]
        else if (sp.kind === 'accent') rgb = [ar, ag, ab]
        else rgb = isDark ? [110, 210, 255] : [37, 99, 235]

        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 3.4)
        sg.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`)
        sg.addColorStop(0.35, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.35).toFixed(3)})`)
        sg.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`)
        ctx.fillStyle = sg
        ctx.beginPath()
        ctx.arc(sx, sy, sr * 3.4, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!rm && scheduleNext) {
        rafId = requestAnimationFrame((t) => drawFrame(t, true))
      }
    }

    drawStaticRef.current = () => drawFrame(performance.now(), false)
    drawFrame(performance.now(), !propsRef.current.reducedMotion)

    return () => {
      cancelAnimationFrame(rafId)
      drawStaticRef.current = null
      ro.disconnect()
    }
  }, [pointerRef, reducedMotion])

  // Redraw static frame when props change under reduced-motion mode
  useEffect(() => {
    if (reducedMotion) drawStaticRef.current?.()
  }, [darkMode, isVisible, reducedMotion, view.x, view.y, view.k, accentColor])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  )
}

export default AtmosphereCanvas
