'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Box, IconButton, Portal, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'
import CenterFocusStrongIcon from '@mui/icons-material/CenterFocusStrong'
import ReplayIcon from '@mui/icons-material/Replay'
import FullscreenIcon from '@mui/icons-material/Fullscreen'
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit'
import CloseIcon from '@mui/icons-material/Close'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { treeData } from './treeData'
import {
  VIEW_W,
  VIEW_H,
  GROUND,
  TRUNK_BASE,
  TRUNK_TOP,
  trunkPath,
  trunkRibbon,
  trunkVeins,
  trunkStriations,
  rootLayouts,
  rootPositions,
  rootSkillMap,
  branchLayouts,
  skillPositions,
  leafPositions,
  connectionPath,
} from './treeLayout'
import AtmosphereCanvas from './AtmosphereCanvas'
import SkillCard, { ProjectCard } from './SkillCard'

interface KnowledgeTreeProps {
  isVisible: boolean
  query: string
  activeBranch: string | null
  collapsed: Set<string>
  onToggleBranch: (id: string) => void
  onSelectSkill: (id: string) => void
  onSelectProject: (id: string) => void
}

interface ViewState {
  x: number
  y: number
  k: number
}

const DEFAULT_VIEW: ViewState = { x: 0, y: 0, k: 1 }
const GOLD_DARK = '#ffd54f'
const GOLD_LIGHT = '#c48a14'

// Teardrop botanical leaf path centered at origin
const LEAF_SHAPE = 'M 0 -10 C 6 -5, 6 5, 0 10 C -6 5, -6 -5, 0 -10 Z'

const clampK = (k: number) => Math.min(3.2, Math.max(0.65, k))

const KnowledgeTree = ({
  isVisible,
  query,
  activeBranch,
  collapsed,
  onToggleBranch,
  onSelectSkill,
  onSelectProject,
}: KnowledgeTreeProps) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const prefersReducedMotion = Boolean(useReducedMotion())
  const highContrast = useMediaQuery('(prefers-contrast: more)')

  const containerRef = useRef<HTMLDivElement>(null)
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false })

  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null)
  const [hoveredLeaf, setHoveredLeaf] = useState<string | null>(null)
  const [hoveredRoot, setHoveredRoot] = useState<string | null>(null)
  const [activeRoot, setActiveRoot] = useState<string | null>(null)
  const [growthKey, setGrowthKey] = useState(0)
  const [hasEntered, setHasEntered] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [skipIntroOnToggle, setSkipIntroOnToggle] = useState(false)

  // Smooth spring camera state (target ref + displayed state)
  const [view, setView] = useState<ViewState>(DEFAULT_VIEW)
  const viewRef = useRef<ViewState>(DEFAULT_VIEW)
  const targetViewRef = useRef<ViewState>(DEFAULT_VIEW)
  const camRafRef = useRef<number | null>(null)

  const gold = isDark ? GOLD_DARK : GOLD_LIGHT
  const barkTop = isDark ? '#323f6b' : '#42517d'
  const barkMid = isDark ? '#1a2240' : '#2b365a'
  const barkBase = isDark ? '#0e1326' : '#1e2742'
  const barkRim = isDark ? 'rgba(154, 182, 255, 0.24)' : 'rgba(255, 255, 255, 0.4)'
  const labelBg = isDark ? 'rgba(9, 13, 28, 0.68)' : 'rgba(255, 255, 255, 0.74)'
  const branchPillBg = isDark ? 'rgba(9, 13, 28, 0.64)' : 'rgba(255, 255, 255, 0.72)'
  const projectPillBg = isDark ? 'rgba(24, 19, 10, 0.72)' : 'rgba(255, 251, 235, 0.76)'
  const labelText = highContrast ? (isDark ? '#fff' : '#000') : isDark ? '#e6eeff' : '#16203a'

  useEffect(() => {
    if (isVisible) setHasEntered(true)
  }, [isVisible])

  const showTree = hasEntered || isVisible
  const animate = showTree && !prefersReducedMotion
  const q = query.trim().toLowerCase()

  // ---------- smooth camera animation helper ----------
  const animateCameraTo = useCallback(
    (next: ViewState, immediate = false) => {
      const clamped = { ...next, k: clampK(next.k) }
      targetViewRef.current = clamped

      if (immediate || prefersReducedMotion) {
        if (camRafRef.current !== null) {
          cancelAnimationFrame(camRafRef.current)
          camRafRef.current = null
        }
        viewRef.current = clamped
        setView(clamped)
        return
      }

      if (camRafRef.current !== null) return

      const step = () => {
        const cur = viewRef.current
        const tgt = targetViewRef.current
        const dx = tgt.x - cur.x
        const dy = tgt.y - cur.y
        const dk = tgt.k - cur.k
        if (Math.abs(dx) < 0.35 && Math.abs(dy) < 0.35 && Math.abs(dk) < 0.002) {
          viewRef.current = tgt
          setView(tgt)
          camRafRef.current = null
          return
        }
        const eased = {
          x: cur.x + dx * 0.2,
          y: cur.y + dy * 0.2,
          k: cur.k + dk * 0.2,
        }
        viewRef.current = eased
        setView(eased)
        camRafRef.current = requestAnimationFrame(step)
      }
      camRafRef.current = requestAnimationFrame(step)
    },
    [prefersReducedMotion],
  )

  useEffect(() => {
    return () => {
      if (camRafRef.current !== null) cancelAnimationFrame(camRafRef.current)
    }
  }, [])

  // Helper to convert client coords to viewBox coords accounting for preserveAspectRatio="xMidYMid meet"
  const clientToViewBox = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current
    if (!el) return { x: VIEW_W / 2, y: VIEW_H / 2, svgScale: 1, offX: 0, offY: 0 }
    const rect = el.getBoundingClientRect()
    const svgScale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H) || 1
    const offX = (rect.width - VIEW_W * svgScale) / 2
    const offY = (rect.height - VIEW_H * svgScale) / 2
    return {
      x: (clientX - rect.left - offX) / svgScale,
      y: (clientY - rect.top - offY) / svgScale,
      svgScale,
      offX,
      offY,
    }
  }, [])

  // ---------- fullscreen preview ----------
  const exitFullscreen = useCallback(() => {
    setSkipIntroOnToggle(true)
    setIsFullscreen(false)
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    }
  }, [])

  const toggleFullscreen = useCallback(() => {
    setSkipIntroOnToggle(true)
    setIsFullscreen((prev) => {
      const next = !prev
      if (typeof document !== 'undefined') {
        if (next && !document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {})
        } else if (!next && document.fullscreenElement) {
          document.exitFullscreen().catch(() => {})
        }
      }
      return next
    })
  }, [])

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen((prev) => {
          if (prev) setSkipIntroOnToggle(true)
          return false
        })
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && !document.fullscreenElement) {
        exitFullscreen()
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isFullscreen, exitFullscreen])

  useEffect(() => {
    if (!isFullscreen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [isFullscreen])

  // ---------- pan / zoom ----------
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      const { x: mouseSvgX, y: mouseSvgY } = clientToViewBox(e.clientX, e.clientY)
      const v = targetViewRef.current
      const newK = clampK(v.k * Math.exp(-e.deltaY * 0.0012))
      const ratio = newK / v.k
      animateCameraTo({
        k: newK,
        x: mouseSvgX - ratio * (mouseSvgX - v.x),
        y: mouseSvgY - ratio * (mouseSvgY - v.y),
      })
    }
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [animateCameraTo, clientToViewBox, isFullscreen])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let active = false
    let lastX = 0
    let lastY = 0
    let moved = false

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      // Don't start drag when clicking HUD buttons
      if ((e.target as HTMLElement)?.closest('[data-kt-hud]')) return
      active = true
      moved = false
      lastX = e.clientX
      lastY = e.clientY
    }
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      pointerRef.current.x = (e.clientX - rect.left) / (rect.width || 1)
      pointerRef.current.y = (e.clientY - rect.top) / (rect.height || 1)
      pointerRef.current.active = true

      if (!active) return
      const svgScale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H) || 1
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return
      if (!moved) {
        moved = true
        try {
          el.setPointerCapture(e.pointerId)
        } catch {}
        setIsDragging(true)
      }
      lastX = e.clientX
      lastY = e.clientY
      const cur = viewRef.current
      animateCameraTo({ x: cur.x + dx / svgScale, y: cur.y + dy / svgScale, k: cur.k }, true)
    }
    const onUp = (e: PointerEvent) => {
      if (!active) return
      active = false
      setIsDragging(false)
      try {
        el.releasePointerCapture(e.pointerId)
      } catch {}
    }
    const onLeave = () => {
      pointerRef.current.active = false
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [animateCameraTo, isFullscreen])

  const focusPoint = (pt: { x: number; y: number }, k = 1.75) => {
    animateCameraTo({
      k,
      x: VIEW_W / 2 - pt.x * k,
      y: VIEW_H / 2 - pt.y * k,
    })
  }

  const zoomBy = (factor: number) => {
    const v = targetViewRef.current
    const newK = clampK(v.k * factor)
    const ratio = newK / v.k
    const cx = VIEW_W / 2
    const cy = VIEW_H / 2
    animateCameraTo({
      k: newK,
      x: cx - ratio * (cx - v.x),
      y: cy - ratio * (cy - v.y),
    })
  }

  const resetView = () => {
    setActiveRoot(null)
    animateCameraTo(DEFAULT_VIEW)
  }

  const replayGrowth = () => {
    setSkipIntroOnToggle(false)
    setGrowthKey((k) => k + 1)
  }

  // ---------- highlight & arc sets ----------
  const focusRootId = hoveredRoot ?? activeRoot

  const { litSkills, litLeaves, litBranches, litRoots, arcs } = useMemo(() => {
    const litSkills = new Set<string>()
    const litLeaves = new Set<string>()
    const litBranches = new Set<string>()
    const litRoots = new Set<string>()
    const arcs: Array<{ key: string; d: string; color: string; dashed?: boolean }> = []

    if (hoveredSkill) {
      const skill = treeData.skills[hoveredSkill]
      if (skill) {
        const bColor = treeData.branches.find((b) => b.id === skill.branchId)?.color ?? '#7c9fff'
        litSkills.add(hoveredSkill)
        litBranches.add(skill.branchId)
        const from = skillPositions[hoveredSkill]

        skill.relatedSkills.forEach((id) => {
          const to = skillPositions[id]
          litSkills.add(id)
          const rb = treeData.skills[id]?.branchId
          if (rb) litBranches.add(rb)
          if (from && to) {
            arcs.push({ key: `sr-${hoveredSkill}-${id}`, d: connectionPath(from, to, 46), color: bColor })
          }
        })

        skill.projects.forEach((pid) => {
          litLeaves.add(pid)
          const to = leafPositions[pid]
          if (from && to) {
            arcs.push({ key: `sl-${hoveredSkill}-${pid}`, d: connectionPath(from, to, 28), color: gold, dashed: true })
          }
        })

        Object.entries(rootSkillMap).forEach(([rid, sids]) => {
          if (sids.includes(hoveredSkill)) litRoots.add(rid)
        })
      }
    } else if (hoveredLeaf) {
      const project = treeData.projects.find((p) => p.id === hoveredLeaf)
      if (project) {
        litLeaves.add(hoveredLeaf)
        litBranches.add(project.branchId)
        const from = leafPositions[hoveredLeaf]
        project.skills.forEach((id) => {
          const to = skillPositions[id]
          litSkills.add(id)
          const sb = treeData.skills[id]?.branchId
          if (sb) litBranches.add(sb)
          if (from && to) {
            arcs.push({ key: `ls-${hoveredLeaf}-${id}`, d: connectionPath(from, to, 34), color: gold })
          }
        })
      }
    } else if (focusRootId) {
      litRoots.add(focusRootId)
      const from = rootPositions[focusRootId]
      const sids = rootSkillMap[focusRootId] ?? []
      sids.forEach((id) => {
        const to = skillPositions[id]
        const s = treeData.skills[id]
        if (!s) return
        litSkills.add(id)
        litBranches.add(s.branchId)
        if (from && to) {
          arcs.push({
            key: `rs-${focusRootId}-${id}`,
            d: `M ${from.x} ${from.y} C ${from.x} ${GROUND - 120}, ${TRUNK_TOP.x} ${TRUNK_TOP.y + 40}, ${to.x} ${to.y}`,
            color: '#4dd0e1',
            dashed: true,
          })
        }
      })
    }

    return { litSkills, litLeaves, litBranches, litRoots, arcs }
  }, [hoveredSkill, hoveredLeaf, focusRootId, gold])

  const hasFocus = litSkills.size > 0 || litLeaves.size > 0 || litRoots.size > 0
  const matchesQuery = (name: string) => !q || name.toLowerCase().includes(q)

  const matchingSkillCount = useMemo(() => {
    return Object.values(treeData.skills).filter((s) => {
      if (activeBranch && s.branchId !== activeBranch) return false
      if (activeRoot && !(rootSkillMap[activeRoot] ?? []).includes(s.id)) return false
      if (q && !s.name.toLowerCase().includes(q)) return false
      return true
    }).length
  }, [activeBranch, activeRoot, q])

  const totalSkills = Object.keys(treeData.skills).length

  const accentColor = useMemo(() => {
    if (hoveredSkill) {
      const b = treeData.skills[hoveredSkill]?.branchId
      return treeData.branches.find((x) => x.id === b)?.color ?? null
    }
    if (hoveredLeaf) return gold
    if (activeBranch) return treeData.branches.find((x) => x.id === activeBranch)?.color ?? null
    if (focusRootId) return '#4dd0e1'
    return null
  }, [hoveredSkill, hoveredLeaf, activeBranch, focusRootId, gold])

  const skillOpacity = (id: string, branchId: string) => {
    const name = treeData.skills[id]?.name ?? ''
    if (activeBranch && branchId !== activeBranch) return 0.12
    if (q && !matchesQuery(name)) return 0.12
    if (hasFocus) return litSkills.has(id) ? 1 : 0.14
    return 1
  }

  // ---------- smart viewport-clamped hover card placement ----------
  const toCardPx = (pt: { x: number; y: number } | undefined) => {
    if (!pt || !containerRef.current) return null
    const rect = containerRef.current.getBoundingClientRect()
    const svgScale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H) || 1
    const offX = (rect.width - VIEW_W * svgScale) / 2
    const offY = (rect.height - VIEW_H * svgScale) / 2
    const sx = offX + (pt.x * view.k + view.x) * svgScale
    const sy = offY + (pt.y * view.k + view.y) * svgScale

    const cardW = 292
    const cardH = 268
    const placeLeft = sx > rect.width * 0.62
    const x = placeLeft ? sx - cardW - 24 : sx + 24
    const y = sy - cardH * 0.42
    return {
      x: Math.min(Math.max(12, x), Math.max(12, rect.width - cardW - 12)),
      y: Math.min(Math.max(12, y), Math.max(12, rect.height - cardH - 12)),
    }
  }

  const cardSkill = hoveredSkill ? treeData.skills[hoveredSkill] : null
  const cardSkillBranch = cardSkill ? treeData.branches.find((b) => b.id === cardSkill.branchId) : null
  const cardSkillPx = hoveredSkill ? toCardPx(skillPositions[hoveredSkill]) : null

  const cardProject = !hoveredSkill && hoveredLeaf ? treeData.projects.find((p) => p.id === hoveredLeaf) ?? null : null
  const cardProjectBranch = cardProject ? treeData.branches.find((b) => b.id === cardProject.branchId) : null
  const cardProjectPx = cardProject ? toCardPx(leafPositions[cardProject.id]) : null

  // ---------- punchy choreographed growth timings (~2.2s total) ----------
  const T = prefersReducedMotion
    ? { roots: 0, trunk: 0, branch: 0, twig: 0, skill: 0, leaf: 0 }
    : { roots: 0.08, trunk: 0.25, branch: 0.58, twig: 1.0, skill: 1.25, leaf: 1.55 }

  const fadeIn = (delay: number, duration = 0.65) => ({
    initial: skipIntroOnToggle ? false : { opacity: 0 },
    animate: showTree ? { opacity: 1 } : { opacity: 0 },
    transition: { delay: animate && !skipIntroOnToggle ? delay : 0, duration: animate && !skipIntroOnToggle ? duration : 0, ease: 'easeOut' as const },
  })

  const drawPath = (delay: number, duration = 0.75) => ({
    initial: skipIntroOnToggle ? false : { pathLength: 0, opacity: 0 },
    animate: showTree ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
    transition: { delay: animate && !skipIntroOnToggle ? delay : 0, duration: animate && !skipIntroOnToggle ? duration : 0, ease: 'easeInOut' as const },
  })

  const popNode = (delay: number) => ({
    initial: skipIntroOnToggle ? false : { scale: 0.2, opacity: 0 },
    animate: showTree ? { scale: 1, opacity: 1 } : { scale: 0.2, opacity: 0 },
    transition: { delay: animate && !skipIntroOnToggle ? delay : 0, duration: animate && !skipIntroOnToggle ? 0.42 : 0, ease: [0.34, 1.56, 0.64, 1] as const },
  })

  const hudGlassSx = {
    backgroundColor: isDark ? 'rgba(10, 14, 28, 0.68)' : 'rgba(255, 255, 255, 0.76)',
    backdropFilter: 'blur(16px) saturate(180%)',
    WebkitBackdropFilter: 'blur(16px) saturate(180%)',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)'}`,
    boxShadow: isDark
      ? '0 8px 28px rgba(0,0,0,0.42)'
      : '0 8px 24px rgba(15,23,42,0.1)',
  }

  return (
    <Portal disablePortal={!isFullscreen}>
    <Box
      ref={containerRef}
      sx={{
        position: isFullscreen ? 'fixed' : 'relative',
        inset: isFullscreen ? 0 : undefined,
        zIndex: isFullscreen ? 1350 : undefined,
        width: isFullscreen ? '100vw' : '100%',
        height: isFullscreen ? '100vh' : '100%',
        minHeight: isFullscreen ? '100vh' : 480,
        borderRadius: isFullscreen ? 0 : 4,
        overflow: 'hidden',
        background: isFullscreen
          ? isDark
            ? 'radial-gradient(ellipse at 50% 24%, rgba(28, 40, 82, 0.96) 0%, rgba(10, 14, 30, 0.98) 55%, rgba(5, 7, 17, 1) 100%)'
            : 'radial-gradient(ellipse at 50% 22%, rgba(219, 234, 254, 0.98) 0%, rgba(238, 242, 255, 0.98) 58%, rgba(224, 231, 255, 1) 100%)'
          : isDark
            ? 'radial-gradient(ellipse at 50% 24%, rgba(28, 40, 82, 0.62) 0%, rgba(10, 14, 30, 0.84) 55%, rgba(5, 7, 17, 0.94) 100%)'
            : 'radial-gradient(ellipse at 50% 22%, rgba(219, 234, 254, 0.68) 0%, rgba(238, 242, 255, 0.76) 58%, rgba(224, 231, 255, 0.82) 100%)',
        border: isFullscreen ? 'none' : `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(71,85,105,0.16)'}`,
        boxShadow: isFullscreen
          ? 'none'
          : isDark
            ? '0 24px 70px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255,255,255,0.08)'
            : '0 24px 60px rgba(30, 41, 82, 0.14), inset 0 1px 0 rgba(255,255,255,0.85)',
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        '@keyframes ktEnergyFlow': {
          to: { strokeDashoffset: -72 },
        },
        '@keyframes ktTrunkPulse': {
          '0%, 100%': { opacity: 0.45, transform: 'scale(0.94)' },
          '50%': { opacity: 0.92, transform: 'scale(1.08)' },
        },
        '@keyframes ktCloudBreathe': {
          '0%, 100%': { opacity: 0.82 },
          '50%': { opacity: 1 },
        },
        '@keyframes ktLanternSway': {
          '0%, 100%': { transform: 'rotate(-2.2deg)' },
          '50%': { transform: 'rotate(2.2deg)' },
        },
      }}
      onDoubleClick={resetView}
      role="application"
      aria-label="Interactive Yggdrasil knowledge tree of skills, foundational roots, and projects"
    >
      {/* Layered HTML5 Canvas atmosphere */}
      <AtmosphereCanvas
        darkMode={isDark}
        isVisible={isVisible}
        reducedMotion={prefersReducedMotion}
        view={view}
        accentColor={accentColor}
        pointerRef={pointerRef}
      />

      {/* Main Panoramic SVG Yggdrasil */}
      <svg
        key={growthKey}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid meet"
        width="100%"
        height="100%"
        style={{ position: 'relative', zIndex: 2, display: 'block' }}
      >
        <defs>
          <linearGradient id="kt-bark-trunk" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={barkBase} />
            <stop offset="48%" stopColor={barkMid} />
            <stop offset="100%" stopColor={barkTop} />
          </linearGradient>
          <linearGradient id="kt-bark-limb" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={barkMid} />
            <stop offset="100%" stopColor={barkTop} />
          </linearGradient>
          <linearGradient id="kt-energy-up" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#4dd0e1" />
            <stop offset="50%" stopColor="#7c9fff" />
            <stop offset="100%" stopColor="#ffd54f" />
          </linearGradient>
          <linearGradient id="kt-horizon" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7c9fff" stopOpacity="0" />
            <stop offset="22%" stopColor="#4dd0e1" stopOpacity="0.4" />
            <stop offset="50%" stopColor="#ffd54f" stopOpacity="0.72" />
            <stop offset="78%" stopColor="#9575cd" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#7c9fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="kt-heart-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff8e1" stopOpacity="0.95" />
            <stop offset="30%" stopColor="#ffd54f" stopOpacity="0.65" />
            <stop offset="68%" stopColor="#7c9fff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#7c9fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="kt-lantern-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff8e1" stopOpacity="0.9" />
            <stop offset="40%" stopColor={gold} stopOpacity="0.55" />
            <stop offset="100%" stopColor={gold} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="kt-root-well" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#4dd0e1" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#7c9fff" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#7c9fff" stopOpacity="0" />
          </radialGradient>
          {treeData.branches.map((b) => (
            <radialGradient key={`cg-${b.id}`} id={`kt-canopy-${b.id}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={b.color} stopOpacity={isDark ? '0.28' : '0.22'} />
              <stop offset="55%" stopColor={b.color} stopOpacity={isDark ? '0.1' : '0.09'} />
              <stop offset="100%" stopColor={b.color} stopOpacity="0" />
            </radialGradient>
          ))}
          <filter id="kt-soft-glow" x="-90%" y="-90%" width="280%" height="280%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="kt-strong-glow" x="-120%" y="-120%" width="340%" height="340%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {/* 1. Canopy Aurora Clouds & Botanical Leaf Silhouettes */}
          {branchLayouts.map((branch, bi) => {
            const dim =
              (activeBranch && activeBranch !== branch.id) ||
              (hasFocus && !litBranches.has(branch.id))
            return (
              <motion.g
                key={`canopy-${branch.id}`}
                {...fadeIn(T.branch + 0.25 + bi * 0.08, 1.0)}
                style={{
                  opacity: dim ? 0.14 : 1,
                  transition: 'opacity 0.4s ease',
                  animation: prefersReducedMotion
                    ? undefined
                    : `ktCloudBreathe ${6 + bi * 0.7}s ease-in-out infinite`,
                }}
              >
                {branch.clouds.map((c, ci) => (
                  <ellipse
                    key={ci}
                    cx={c.cx}
                    cy={c.cy}
                    rx={c.rx}
                    ry={c.ry}
                    transform={`rotate(${c.rot} ${c.cx} ${c.cy})`}
                    fill={`url(#kt-canopy-${branch.id})`}
                  />
                ))}
                {branch.decoLeaves.map((dl, li) => (
                  <path
                    key={li}
                    d={LEAF_SHAPE}
                    fill={branch.color}
                    opacity={isDark ? dl.opacity : dl.opacity * 0.85}
                    transform={`translate(${dl.x} ${dl.y}) rotate(${dl.angle}) scale(${dl.scale})`}
                  />
                ))}
              </motion.g>
            )
          })}

          {/* 2. Ground Horizon & Well of Urd Nexus */}
          <motion.g {...fadeIn(T.roots, 0.7)}>
            <line
              x1={110}
              y1={GROUND}
              x2={1330}
              y2={GROUND}
              stroke="url(#kt-horizon)"
              strokeWidth={1.6}
            />
            <ellipse
              cx={TRUNK_BASE.x}
              cy={GROUND + 4}
              rx={165}
              ry={18}
              fill="url(#kt-root-well)"
            />
          </motion.g>

          {/* 3. Sculpted Tapered Roots (geometry layer - pills render on top in layer 7) */}
          {rootLayouts.map((root, i) => {
            const data = treeData.roots[i]
            const isRootLit = litRoots.has(root.id)
            const rootDim =
              (q && !matchesQuery(data.name)) ||
              (activeBranch && !hasFocus) ||
              (hasFocus && !isRootLit)

            return (
              <g
                key={`root-geo-${root.id}`}
                style={{
                  opacity: rootDim ? 0.2 : 1,
                  transition: 'opacity 0.3s ease',
                }}
              >
                <motion.path
                  d={root.ribbon}
                  fill="url(#kt-bark-trunk)"
                  stroke={isRootLit ? '#4dd0e1' : barkRim}
                  strokeWidth={isRootLit ? 1.2 : 0.8}
                  {...fadeIn(T.roots + i * 0.04, 0.65)}
                />
                {root.tendrils.map((td, ti) => (
                  <motion.path
                    key={ti}
                    d={td}
                    fill="none"
                    stroke={isRootLit ? '#4dd0e1' : barkRim}
                    strokeWidth={1.4}
                    strokeLinecap="round"
                    {...drawPath(T.roots + 0.12 + i * 0.04, 0.55)}
                  />
                ))}
                <motion.path
                  d={root.veinPath}
                  fill="none"
                  stroke={isRootLit ? '#ffd54f' : '#4dd0e1'}
                  strokeWidth={isRootLit ? 2.2 : 1.2}
                  strokeLinecap="round"
                  strokeDasharray="6 24"
                  opacity={isRootLit ? 0.95 : 0.55}
                  style={{
                    animation: prefersReducedMotion ? undefined : 'ktEnergyFlow 3.4s linear infinite',
                  }}
                  {...drawPath(T.roots + 0.05 + i * 0.04, 0.65)}
                />
              </g>
            )
          })}

          {/* 4. Sculpted Tapered Yggdrasil Trunk (geometry layer) */}
          <g>
            <motion.path
              d={trunkRibbon}
              fill="url(#kt-bark-trunk)"
              stroke={barkRim}
              strokeWidth={1}
              {...fadeIn(T.trunk, 0.65)}
            />
            {trunkStriations.map((d, i) => (
              <motion.path
                key={i}
                d={d}
                fill="none"
                stroke={isDark ? 'rgba(186, 206, 255, 0.14)' : 'rgba(255, 255, 255, 0.2)'}
                strokeWidth={0.9}
                strokeLinecap="round"
                {...drawPath(T.trunk + 0.08, 0.7)}
              />
            ))}
            {trunkVeins.map((d, i) => (
              <motion.path
                key={i}
                d={d}
                fill="none"
                stroke="url(#kt-energy-up)"
                strokeWidth={i === 1 ? 3 : 1.7}
                strokeLinecap="round"
                strokeDasharray={i === 1 ? '12 28' : '6 34'}
                opacity={i === 1 ? 0.92 : 0.62}
                style={{
                  animation: prefersReducedMotion
                    ? undefined
                    : `ktEnergyFlow ${2.6 + i * 0.4}s linear infinite`,
                }}
                {...drawPath(T.trunk + 0.05, 0.75)}
              />
            ))}
            {/* Heartwood Crown Nexus */}
            <motion.g {...popNode(T.trunk + 0.35)}>
              <g
                style={{
                  transformOrigin: `${TRUNK_TOP.x}px ${TRUNK_TOP.y + 4}px`,
                  animation: prefersReducedMotion ? undefined : 'ktTrunkPulse 4.2s ease-in-out infinite',
                }}
              >
                <circle
                  cx={TRUNK_TOP.x}
                  cy={TRUNK_TOP.y + 4}
                  r={54}
                  fill="url(#kt-heart-glow)"
                />
              </g>
              <circle
                cx={TRUNK_TOP.x}
                cy={TRUNK_TOP.y + 4}
                r={6.5}
                fill="#fff8e1"
                filter="url(#kt-strong-glow)"
              />
            </motion.g>
          </g>

          {/* 5. Branch Limbs, Decorative Twigs, Skill Twigs & Project Stems (strictly behind all labels) */}
          {branchLayouts.map((branch, bi) => {
            const data = treeData.branches[bi]
            const isCollapsed = collapsed.has(branch.id)
            const branchLit = litBranches.has(branch.id) || activeBranch === branch.id
            const branchDim =
              (activeBranch && activeBranch !== branch.id) ||
              (hasFocus && !litBranches.has(branch.id))

            return (
              <g
                key={`branch-geo-${branch.id}`}
                style={{
                  opacity: branchDim ? 0.16 : 1,
                  transition: 'opacity 0.35s ease',
                }}
              >
                {/* Decorative secondary botanical twigs */}
                {!isCollapsed &&
                  branch.decoTwigs.map((tw, ti) => (
                    <motion.path
                      key={ti}
                      d={tw.ribbon}
                      fill={barkTop}
                      opacity={0.5}
                      {...fadeIn(T.twig + bi * 0.05 + ti * 0.02, 0.45)}
                    />
                  ))}

                {/* Main sculpted tapered limb */}
                <motion.path
                  d={branch.ribbon}
                  fill="url(#kt-bark-limb)"
                  stroke={branchLit ? data.color : barkRim}
                  strokeWidth={branchLit ? 1.3 : 0.85}
                  style={{ transition: 'stroke 0.3s ease' }}
                  {...fadeIn(T.branch + bi * 0.08, 0.6)}
                />
                {/* Luminous inner sap vein */}
                <motion.path
                  d={branch.veinPath}
                  fill="none"
                  stroke={data.color}
                  strokeWidth={branchLit ? 2.8 : 1.7}
                  strokeLinecap="round"
                  strokeDasharray="8 26"
                  opacity={branchLit ? 1 : 0.68}
                  style={{
                    animation: prefersReducedMotion
                      ? undefined
                      : `ktEnergyFlow ${2.8 + bi * 0.35}s linear infinite`,
                  }}
                  {...drawPath(T.branch + bi * 0.08, 0.7)}
                />

                {/* Skill twigs */}
                {!isCollapsed &&
                  branch.skills.map((skill, si) => {
                    const sdata = treeData.skills[skill.id]
                    if (!sdata) return null
                    const lit = litSkills.has(skill.id)
                    const op = skillOpacity(skill.id, branch.id)

                    return (
                      <g
                        key={`twig-${skill.id}`}
                        style={{
                          opacity: op,
                          transition: 'opacity 0.3s ease',
                        }}
                      >
                        <motion.path
                          d={skill.ribbon}
                          fill={lit ? data.color : barkTop}
                          opacity={lit ? 0.85 : 0.72}
                          {...fadeIn(T.twig + bi * 0.05 + si * 0.025, 0.4)}
                        />
                        {lit && !prefersReducedMotion && (
                          <path
                            d={skill.path}
                            fill="none"
                            stroke={data.color}
                            strokeWidth={2}
                            strokeDasharray="4 14"
                            style={{ animation: 'ktEnergyFlow 1.2s linear infinite' }}
                          />
                        )}
                      </g>
                    )
                  })}

                {/* Project lantern stems */}
                {branch.leaves.map((leaf, li) => {
                  const pdata = treeData.projects.find((p) => p.id === leaf.id)
                  if (!pdata) return null
                  const lit = litLeaves.has(leaf.id)
                  const leafDim = hasFocus && !lit

                  return (
                    <g
                      key={`stem-${leaf.id}`}
                      style={{
                        opacity: leafDim ? 0.16 : 1,
                        transition: 'opacity 0.35s ease',
                      }}
                    >
                      <motion.path
                        d={leaf.path}
                        fill="none"
                        stroke={lit ? gold : isDark ? 'rgba(255, 213, 79, 0.4)' : 'rgba(180, 128, 22, 0.45)'}
                        strokeWidth={lit ? 1.9 : 1.2}
                        strokeDasharray={lit ? undefined : '2 3'}
                        {...drawPath(T.leaf + bi * 0.05 + li * 0.06, 0.45)}
                      />
                    </g>
                  )
                })}
              </g>
            )
          })}

          {/* 6. Live Animated Energy Connection Arcs (behind foreground labels) */}
          <AnimatePresence>
            {arcs.map((arc) => (
              <motion.path
                key={arc.key}
                d={arc.d}
                fill="none"
                stroke={arc.color}
                strokeWidth={arc.dashed ? 1.6 : 1.9}
                strokeDasharray={arc.dashed ? '5 8' : '6 6'}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.88 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.36, ease: 'easeOut' }}
                filter="url(#kt-soft-glow)"
                style={{
                  animation: prefersReducedMotion ? undefined : 'ktEnergyFlow 1.6s linear infinite',
                  pointerEvents: 'none',
                }}
              />
            ))}
          </AnimatePresence>

          {/* 7a. Foreground Root Foundation Pills */}
          {rootLayouts.map((root, i) => {
            const data = treeData.roots[i]
            const isRootLit = litRoots.has(root.id)
            const rootDim =
              (q && !matchesQuery(data.name)) ||
              (activeBranch && !hasFocus) ||
              (hasFocus && !isRootLit)
            const rw = Math.max(54, data.name.length * 7.2 + 22)
            const pillX =
              root.labelAlign === 'end'
                ? root.labelPos.x - rw
                : root.labelAlign === 'start'
                  ? root.labelPos.x
                  : root.labelPos.x - rw / 2

            return (
              <g
                key={`root-ui-${root.id}`}
                style={{
                  opacity: rootDim ? 0.2 : 1,
                  transition: 'opacity 0.3s ease',
                }}
              >
                <motion.g
                  {...popNode(T.roots + 0.3 + i * 0.04)}
                  style={{ cursor: 'pointer' }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={activeRoot === root.id}
                  aria-label={`Foundation root: ${data.name}. Hover or click to highlight connected skills.`}
                  onMouseEnter={() => setHoveredRoot(root.id)}
                  onMouseLeave={() => setHoveredRoot(null)}
                  onFocus={() => setHoveredRoot(root.id)}
                  onBlur={() => setHoveredRoot(null)}
                  onClick={(e) => {
                    e.stopPropagation()
                    setActiveRoot((cur) => (cur === root.id ? null : root.id))
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setActiveRoot((cur) => (cur === root.id ? null : root.id))
                    }
                  }}
                >
                  <circle
                    cx={root.tip.x}
                    cy={root.tip.y}
                    r={isRootLit ? 5.5 : 3.8}
                    fill={isRootLit ? '#ffd54f' : '#4dd0e1'}
                    filter={isRootLit ? 'url(#kt-soft-glow)' : undefined}
                  />
                  <rect
                    x={pillX}
                    y={root.labelPos.y - 10}
                    width={rw}
                    height={21}
                    rx={10.5}
                    fill={isRootLit ? (isDark ? 'rgba(18, 42, 62, 0.78)' : 'rgba(224, 242, 254, 0.82)') : labelBg}
                    stroke={isRootLit ? '#4dd0e1' : isDark ? 'rgba(124,159,255,0.32)' : 'rgba(59,130,246,0.34)'}
                    strokeWidth={isRootLit ? 1.4 : 0.9}
                  />
                  <text
                    x={pillX + rw / 2}
                    y={root.labelPos.y + 4.5}
                    textAnchor="middle"
                    fontSize={11}
                    fontFamily="monospace"
                    fontWeight={isRootLit ? 700 : 500}
                    fill={isRootLit ? (isDark ? '#80deea' : '#0369a1') : labelText}
                  >
                    {data.name}
                  </text>
                </motion.g>
              </g>
            )
          })}

          {/* 7b. Engraved Nameplate at Base */}
          <motion.g {...popNode(T.trunk + 0.42)}>
            <rect
              x={TRUNK_BASE.x - 146}
              y={GROUND + 16}
              width={292}
              height={52}
              rx={26}
              fill={labelBg}
              stroke={isDark ? 'rgba(255, 213, 79, 0.34)' : 'rgba(180, 128, 22, 0.35)'}
              strokeWidth={1.1}
            />
            <text
              x={TRUNK_BASE.x}
              y={GROUND + 41}
              textAnchor="middle"
              fontSize={19}
              fontWeight={700}
              fontFamily="monospace"
              fill={isDark ? '#f1f5ff' : '#16203a'}
            >
              {treeData.trunkTitle}
            </text>
            <text
              x={TRUNK_BASE.x}
              y={GROUND + 57}
              textAnchor="middle"
              fontSize={10}
              fontFamily="monospace"
              letterSpacing={1.9}
              fill={isDark ? 'rgba(255, 224, 130, 0.85)' : '#9a6700'}
            >
              {treeData.trunkSubtitle.toUpperCase()}
            </text>
          </motion.g>

          {/* 7c. Foreground Orbital Skill Nodes & Translucent Label Pills */}
          {branchLayouts.map((branch, bi) => {
            const data = treeData.branches[bi]
            const isCollapsed = collapsed.has(branch.id)
            if (isCollapsed) return null
            const branchDim =
              (activeBranch && activeBranch !== branch.id) ||
              (hasFocus && !litBranches.has(branch.id))

            return (
              <g
                key={`skill-ui-group-${branch.id}`}
                style={{
                  opacity: branchDim ? 0.16 : 1,
                  transition: 'opacity 0.35s ease',
                }}
              >
                {branch.skills.map((skill, si) => {
                  const sdata = treeData.skills[skill.id]
                  if (!sdata) return null
                  const lit = litSkills.has(skill.id)
                  const op = skillOpacity(skill.id, branch.id)
                  const ringR = skill.radius + 3.5
                  const circ = 2 * Math.PI * ringR
                  const dashOffset = circ * (1 - sdata.proficiency / 100)
                  const labelY = skill.pos.y + skill.labelOffsetY

                  return (
                    <g
                      key={skill.id}
                      style={{
                        opacity: op,
                        transition: 'opacity 0.3s ease',
                      }}
                    >
                      <motion.g
                        {...popNode(T.skill + bi * 0.06 + si * 0.03)}
                        style={{ cursor: 'pointer' }}
                        tabIndex={0}
                        role="button"
                        aria-label={`${sdata.name}, ${sdata.years} ${sdata.years === 1 ? 'year' : 'years'}, ${sdata.proficiency}% proficiency. Enter for details.`}
                        onMouseEnter={() => setHoveredSkill(skill.id)}
                        onMouseLeave={() => setHoveredSkill(null)}
                        onFocus={() => setHoveredSkill(skill.id)}
                        onBlur={() => setHoveredSkill(null)}
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectSkill(skill.id)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onSelectSkill(skill.id)
                          }
                        }}
                      >
                        {lit && (
                          <circle
                            cx={skill.pos.x}
                            cy={skill.pos.y}
                            r={ringR + 9}
                            fill={data.color}
                            opacity={0.28}
                            filter="url(#kt-strong-glow)"
                          />
                        )}

                        <circle
                          cx={skill.pos.x}
                          cy={skill.pos.y}
                          r={ringR}
                          fill={labelBg}
                          stroke={data.color}
                          strokeOpacity={lit ? 0.35 : 0.22}
                          strokeWidth={2.2}
                        />

                        <circle
                          cx={skill.pos.x}
                          cy={skill.pos.y}
                          r={ringR}
                          fill="none"
                          stroke={data.color}
                          strokeWidth={lit ? 3 : 2.3}
                          strokeLinecap="round"
                          strokeDasharray={circ}
                          strokeDashoffset={dashOffset}
                          transform={`rotate(-90 ${skill.pos.x} ${skill.pos.y})`}
                          filter={lit ? 'url(#kt-soft-glow)' : undefined}
                        />

                        <circle
                          cx={skill.pos.x}
                          cy={skill.pos.y}
                          r={lit ? skill.radius * 0.68 : skill.radius * 0.56}
                          fill={data.color}
                        />
                        <circle
                          cx={skill.pos.x - skill.radius * 0.16}
                          cy={skill.pos.y - skill.radius * 0.16}
                          r={skill.radius * 0.22}
                          fill="#ffffff"
                          opacity={0.85}
                        />

                        <rect
                          x={skill.pos.x - skill.pillW / 2}
                          y={labelY - skill.pillH / 2}
                          width={skill.pillW}
                          height={skill.pillH}
                          rx={11}
                          fill={labelBg}
                          stroke={lit ? data.color : isDark ? `${data.color}55` : `${data.color}70`}
                          strokeWidth={lit ? 1.5 : 0.95}
                        />
                        <text
                          x={skill.pos.x}
                          y={labelY + 3.8}
                          textAnchor="middle"
                          fontSize={11}
                          fontFamily="monospace"
                          fontWeight={lit ? 700 : 600}
                          fill={lit ? (isDark ? data.color : '#0f172a') : labelText}
                        >
                          {sdata.name}
                          <tspan
                            fill={isDark ? 'rgba(203, 213, 255, 0.65)' : 'rgba(51, 65, 85, 0.68)'}
                            fontWeight={400}
                            fontSize={9.5}
                          >
                            {` ${sdata.years}y`}
                          </tspan>
                        </text>
                      </motion.g>
                    </g>
                  )
                })}
              </g>
            )
          })}

          {/* 7d. Foreground Project Golden Seed-Lanterns & Translucent Tag Pills */}
          {branchLayouts.map((branch, bi) => {
            const branchDim =
              (activeBranch && activeBranch !== branch.id) ||
              (hasFocus && !litBranches.has(branch.id))

            return (
              <g
                key={`leaf-ui-group-${branch.id}`}
                style={{
                  opacity: branchDim ? 0.16 : 1,
                  transition: 'opacity 0.35s ease',
                }}
              >
                {branch.leaves.map((leaf, li) => {
                  const pdata = treeData.projects.find((p) => p.id === leaf.id)
                  if (!pdata) return null
                  const lit = litLeaves.has(leaf.id)
                  const leafDim = hasFocus && !lit
                  const lw = Math.max(96, pdata.name.length * 6.8 + 24)

                  return (
                    <g
                      key={leaf.id}
                      style={{
                        opacity: leafDim ? 0.16 : 1,
                        transition: 'opacity 0.35s ease',
                      }}
                    >
                      <motion.g
                        {...popNode(T.leaf + 0.16 + bi * 0.05 + li * 0.06)}
                        style={{ cursor: 'pointer' }}
                        tabIndex={0}
                        role="button"
                        aria-label={`Project: ${pdata.name}. Hover to highlight its technologies, click to explore.`}
                        onMouseEnter={() => setHoveredLeaf(leaf.id)}
                        onMouseLeave={() => setHoveredLeaf(null)}
                        onFocus={() => setHoveredLeaf(leaf.id)}
                        onBlur={() => setHoveredLeaf(null)}
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectProject(leaf.id)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onSelectProject(leaf.id)
                          }
                        }}
                      >
                        <g
                          style={{
                            transformOrigin: `${leaf.anchor.x}px ${leaf.anchor.y}px`,
                            animation: prefersReducedMotion
                              ? undefined
                              : `ktLanternSway ${5.5 + bi * 0.6}s ease-in-out infinite`,
                          }}
                        >
                          <circle
                            cx={leaf.pos.x}
                            cy={leaf.pos.y}
                            r={lit ? 32 : 24}
                            fill="url(#kt-lantern-glow)"
                            opacity={lit ? 1 : 0.72}
                          />
                          <polygon
                            points={`${leaf.pos.x},${leaf.pos.y - 14} ${leaf.pos.x + 11},${leaf.pos.y} ${leaf.pos.x},${leaf.pos.y + 14} ${leaf.pos.x - 11},${leaf.pos.y}`}
                            fill={gold}
                            stroke="#fff8e1"
                            strokeWidth={1.1}
                            filter={lit ? 'url(#kt-strong-glow)' : 'url(#kt-soft-glow)'}
                          />
                          <polygon
                            points={`${leaf.pos.x},${leaf.pos.y - 7} ${leaf.pos.x + 5},${leaf.pos.y} ${leaf.pos.x},${leaf.pos.y + 7} ${leaf.pos.x - 5},${leaf.pos.y}`}
                            fill="#fff8e1"
                            opacity={0.92}
                          />
                          <rect
                            x={leaf.pos.x - lw / 2}
                            y={leaf.pos.y + 18}
                            width={lw}
                            height={21}
                            rx={10.5}
                            fill={projectPillBg}
                            stroke={gold}
                            strokeOpacity={lit ? 0.95 : 0.6}
                            strokeWidth={lit ? 1.5 : 1}
                          />
                          <text
                            x={leaf.pos.x}
                            y={leaf.pos.y + 32}
                            textAnchor="middle"
                            fontSize={10.5}
                            fontFamily="monospace"
                            fontWeight={700}
                            fontStyle="italic"
                            fill={gold}
                          >
                            {pdata.name}
                          </text>
                        </g>
                      </motion.g>
                    </g>
                  )
                })}
              </g>
            )
          })}

          {/* 7e. Topmost Translucent Branch Medallion Labels (always in front of all branches & twigs) */}
          {branchLayouts.map((branch, bi) => {
            const data = treeData.branches[bi]
            const isCollapsed = collapsed.has(branch.id)
            const branchLit = litBranches.has(branch.id) || activeBranch === branch.id
            const branchDim =
              (activeBranch && activeBranch !== branch.id) ||
              (hasFocus && !litBranches.has(branch.id))
            const bw = Math.max(106, data.name.length * 8 + 46)

            return (
              <g
                key={`branch-label-${branch.id}`}
                style={{
                  opacity: branchDim ? 0.16 : 1,
                  transition: 'opacity 0.35s ease',
                }}
              >
                <motion.g
                  {...popNode(T.branch + 0.35 + bi * 0.08)}
                  style={{ cursor: 'pointer' }}
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleBranch(branch.id)
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation()
                    focusPoint(branch.tip, 1.8)
                  }}
                  tabIndex={0}
                  role="button"
                  aria-expanded={!isCollapsed}
                  aria-label={`${data.name} branch (${data.skills.length} skills), ${isCollapsed ? 'collapsed' : 'expanded'}. Click to toggle, double-click to zoom.`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onToggleBranch(branch.id)
                    }
                  }}
                >
                  <circle
                    cx={branch.tip.x}
                    cy={branch.tip.y}
                    r={branchLit ? 9 : 7}
                    fill={data.color}
                    filter="url(#kt-soft-glow)"
                  />
                  <rect
                    x={branch.labelPos.x - bw / 2}
                    y={branch.labelPos.y - 14}
                    width={bw}
                    height={28}
                    rx={14}
                    fill={branchPillBg}
                    stroke={data.color}
                    strokeWidth={branchLit ? 1.8 : 1.3}
                    style={{ filter: `drop-shadow(0 4px 12px ${data.color}38)` }}
                  />
                  <circle cx={branch.labelPos.x - bw / 2 + 13} cy={branch.labelPos.y} r={3.5} fill={data.color} />
                  <text
                    x={branch.labelPos.x - 4}
                    y={branch.labelPos.y + 4.5}
                    textAnchor="middle"
                    fontSize={12.5}
                    fontWeight={700}
                    fontFamily="monospace"
                    fill={isDark ? data.color : '#0f172a'}
                  >
                    {data.name}
                  </text>
                  <text
                    x={branch.labelPos.x + bw / 2 - 14}
                    y={branch.labelPos.y + 3.8}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={700}
                    fontFamily="monospace"
                    fill={isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.68)'}
                  >
                    {isCollapsed ? `+${data.skills.length}` : data.skills.length}
                  </text>
                </motion.g>
              </g>
            )
          })}
        </g>
      </svg>

      {/* Top-Left Live Telemetry Pill */}
      <Box
        data-kt-hud
        sx={{
          ...hudGlassSx,
          position: 'absolute',
          top: 14,
          left: 14,
          zIndex: 15,
          px: 1.5,
          py: 0.65,
          borderRadius: 99,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Box
          sx={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: accentColor ?? '#4dd0e1',
            boxShadow: `0 0 8px ${accentColor ?? '#4dd0e1'}`,
          }}
        />
        <Typography sx={{ fontFamily: 'monospace', fontSize: '0.7rem', fontWeight: 600, color: 'text.primary' }}>
          {activeRoot
            ? `Root: ${treeData.roots.find((r) => r.id === activeRoot)?.name} · ${matchingSkillCount} skills`
            : activeBranch || q
              ? `Showing ${matchingSkillCount} / ${totalSkills} skills`
              : `${treeData.branches.length} domains · ${totalSkills} skills · ${treeData.projects.length} projects`}
        </Typography>
        {activeRoot && (
          <IconButton
            size="small"
            aria-label="Clear root filter"
            onClick={() => setActiveRoot(null)}
            sx={{ p: 0.25, color: 'text.secondary' }}
          >
            <CloseIcon sx={{ fontSize: 13 }} />
          </IconButton>
        )}
      </Box>

      {/* Bottom-Left Subtle Legend */}
      <Box
        data-kt-hud
        sx={{
          ...hudGlassSx,
          position: 'absolute',
          bottom: 14,
          left: 14,
          zIndex: 15,
          px: 1.5,
          py: 0.65,
          borderRadius: 99,
          display: { xs: 'none', sm: 'flex' },
          alignItems: 'center',
          gap: 1.75,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#4dd0e1' }} />
          <Typography sx={{ fontFamily: 'monospace', fontSize: '0.64rem', color: 'text.secondary' }}>
            Roots
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', border: '2px solid #9575cd' }} />
          <Typography sx={{ fontFamily: 'monospace', fontSize: '0.64rem', color: 'text.secondary' }}>
            Skill (ring = mastery)
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
          <Box sx={{ width: 8, height: 8, transform: 'rotate(45deg)', backgroundColor: gold }} />
          <Typography sx={{ fontFamily: 'monospace', fontSize: '0.64rem', color: 'text.secondary' }}>
            Project
          </Typography>
        </Box>
      </Box>

      {/* Bottom-Right Interactive Camera & Fullscreen Controls */}
      <Box
        data-kt-hud
        sx={{
          ...hudGlassSx,
          position: 'absolute',
          bottom: 14,
          right: 14,
          zIndex: 15,
          p: 0.4,
          borderRadius: 99,
          display: 'flex',
          alignItems: 'center',
          gap: 0.25,
        }}
      >
        <Tooltip title="Zoom in">
          <IconButton size="small" aria-label="Zoom in" onClick={() => zoomBy(1.25)} sx={{ color: 'text.primary' }}>
            <AddIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>
        <Typography sx={{ fontFamily: 'monospace', fontSize: '0.66rem', color: 'text.secondary', minWidth: 34, textAlign: 'center' }}>
          {Math.round(view.k * 100)}%
        </Typography>
        <Tooltip title="Zoom out">
          <IconButton size="small" aria-label="Zoom out" onClick={() => zoomBy(0.8)} sx={{ color: 'text.primary' }}>
            <RemoveIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Reset view">
          <IconButton size="small" aria-label="Reset camera view" onClick={resetView} sx={{ color: 'text.primary' }}>
            <CenterFocusStrongIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Replay growth animation">
          <IconButton size="small" aria-label="Replay growth animation" onClick={replayGrowth} sx={{ color: gold }}>
            <ReplayIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Preview in fullscreen'}>
          <IconButton
            size="small"
            aria-label={isFullscreen ? 'Exit fullscreen preview' : 'Preview tree in fullscreen'}
            aria-pressed={isFullscreen}
            onClick={toggleFullscreen}
            sx={{ color: isFullscreen ? '#4dd0e1' : 'text.primary' }}
          >
            {isFullscreen ? <FullscreenExitIcon sx={{ fontSize: 19 }} /> : <FullscreenIcon sx={{ fontSize: 19 }} />}
          </IconButton>
        </Tooltip>
      </Box>

      {/* Floating Glass Skill / Project Preview Cards */}
      <AnimatePresence>
        {cardSkill && cardSkillBranch && cardSkillPx && (
          <SkillCard
            key={`sc-${cardSkill.id}`}
            skill={cardSkill}
            branchName={cardSkillBranch.name}
            color={cardSkillBranch.color}
            x={cardSkillPx.x}
            y={cardSkillPx.y}
          />
        )}
        {cardProject && cardProjectBranch && cardProjectPx && (
          <ProjectCard
            key={`pc-${cardProject.id}`}
            project={cardProject}
            branchName={cardProjectBranch.name}
            color={cardProjectBranch.color}
            x={cardProjectPx.x}
            y={cardProjectPx.y}
          />
        )}
      </AnimatePresence>
    </Box>
    </Portal>
  )
}

export default KnowledgeTree
