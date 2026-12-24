'use client'

import { Box, Chip, Typography, useTheme } from '@mui/material'
import { motion } from 'framer-motion'
import { treeData } from './treeData'
import type { ProjectLeaf, SkillNode } from './treeData'

interface SkillCardProps {
  skill: SkillNode
  branchName: string
  color: string
  x: number
  y: number
}

interface ProjectCardProps {
  project: ProjectLeaf
  branchName: string
  color: string
  x: number
  y: number
}

const ProficiencyRing = ({ value, color, size = 48 }: { value: number; color: string; size?: number }) => {
  const stroke = 4
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - Math.min(100, Math.max(0, value)) / 100)
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.14}
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />
      </svg>
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'monospace',
          fontSize: '0.68rem',
          fontWeight: 700,
          color,
        }}
      >
        {value}%
      </Box>
    </Box>
  )
}

/** Floating liquid-glass preview card shown while hovering a skill node. */
export const SkillCard = ({ skill, branchName, color, x, y }: SkillCardProps) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex: 25,
        pointerEvents: 'none',
        width: 292,
      }}
    >
      <Box
        sx={{
          p: 2,
          borderRadius: 3.5,
          background: isDark
            ? `linear-gradient(155deg, rgba(16, 20, 38, 0.92), rgba(10, 13, 26, 0.88))`
            : `linear-gradient(155deg, rgba(255, 255, 255, 0.92), rgba(242, 246, 255, 0.88))`,
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          border: `1px solid ${color}45`,
          boxShadow: isDark
            ? `0 18px 44px rgba(0, 0, 0, 0.58), 0 0 28px ${color}24, inset 0 1px 0 rgba(255,255,255,0.08)`
            : `0 16px 38px rgba(15, 23, 42, 0.16), 0 0 22px ${color}22, inset 0 1px 0 rgba(255,255,255,0.9)`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, mb: 1.25 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                color: isDark ? color : 'text.primary',
                fontWeight: 700,
                fontFamily: 'monospace',
                fontSize: '1.05rem',
                lineHeight: 1.2,
              }}
            >
              {skill.name}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5, flexWrap: 'wrap' }}>
              <Box
                component="span"
                sx={{
                  px: 0.75,
                  py: 0.15,
                  borderRadius: 1,
                  fontSize: '0.62rem',
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  color: isDark ? color : 'text.primary',
                  backgroundColor: `${color}22`,
                  border: `1px solid ${color}44`,
                }}
              >
                {branchName}
              </Box>
              <Typography sx={{ color: 'text.secondary', fontSize: '0.72rem', fontFamily: 'monospace' }}>
                {skill.years} {skill.years === 1 ? 'yr' : 'yrs'}
              </Typography>
            </Box>
          </Box>
          <ProficiencyRing value={skill.proficiency} color={color} />
        </Box>

        <Typography sx={{ color: 'text.primary', opacity: 0.86, fontSize: '0.78rem', lineHeight: 1.45, mb: 1.25 }}>
          {skill.description}
        </Typography>

        <Typography
          sx={{
            color: 'text.secondary',
            fontSize: '0.6rem',
            letterSpacing: 1.2,
            textTransform: 'uppercase',
            fontFamily: 'monospace',
            mb: 0.5,
          }}
        >
          Highlights
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.25 }}>
          {skill.favoriteFeatures.map((f) => (
            <Chip
              key={f}
              label={f}
              size="small"
              sx={{
                fontSize: '0.64rem',
                height: 20,
                fontFamily: 'monospace',
                color: 'text.primary',
                backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)'}`,
              }}
            />
          ))}
        </Box>

        {skill.projects.length > 0 && (
          <>
            <Typography
              sx={{
                color: 'text.secondary',
                fontSize: '0.6rem',
                letterSpacing: 1.2,
                textTransform: 'uppercase',
                fontFamily: 'monospace',
                mb: 0.4,
              }}
            >
              Used In
            </Typography>
            <Typography sx={{ color: isDark ? '#ffe082' : '#9a6700', fontSize: '0.73rem', fontFamily: 'monospace' }}>
              {skill.projects
                .map((id) => treeData.projects.find((p) => p.id === id)?.name ?? id)
                .join(' · ')}
            </Typography>
          </>
        )}

        <Typography
          sx={{
            mt: 1.1,
            pt: 0.8,
            borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
            fontSize: '0.62rem',
            fontFamily: 'monospace',
            color: 'text.secondary',
            textAlign: 'right',
          }}
        >
          Click to inspect details →
        </Typography>
      </Box>
    </motion.div>
  )
}

/** Floating liquid-glass preview card shown while hovering a project lantern. */
export const ProjectCard = ({ project, branchName, color, x, y }: ProjectCardProps) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const gold = isDark ? '#ffd54f' : '#b7791f'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex: 25,
        pointerEvents: 'none',
        width: 292,
      }}
    >
      <Box
        sx={{
          p: 2,
          borderRadius: 3.5,
          background: isDark
            ? 'linear-gradient(155deg, rgba(22, 18, 12, 0.94), rgba(12, 14, 28, 0.9))'
            : 'linear-gradient(155deg, rgba(255, 252, 240, 0.95), rgba(255, 255, 255, 0.9))',
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          border: `1px solid ${gold}55`,
          boxShadow: isDark
            ? `0 18px 44px rgba(0, 0, 0, 0.6), 0 0 28px rgba(255, 213, 79, 0.18)`
            : `0 16px 38px rgba(15, 23, 42, 0.16), 0 0 22px rgba(217, 155, 38, 0.18)`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
          <Box
            sx={{
              width: 9,
              height: 9,
              transform: 'rotate(45deg)',
              borderRadius: '2px',
              backgroundColor: gold,
              boxShadow: `0 0 10px ${gold}`,
              flexShrink: 0,
            }}
          />
          <Typography
            sx={{
              color: gold,
              fontWeight: 700,
              fontFamily: 'monospace',
              fontSize: '0.98rem',
              lineHeight: 1.2,
            }}
          >
            {project.name}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
          <Box
            component="span"
            sx={{
              px: 0.75,
              py: 0.15,
              borderRadius: 1,
              fontSize: '0.62rem',
              fontFamily: 'monospace',
              color: isDark ? color : 'text.primary',
              backgroundColor: `${color}22`,
              border: `1px solid ${color}44`,
            }}
          >
            {branchName}
          </Box>
          <Typography sx={{ color: 'text.secondary', fontSize: '0.7rem', fontFamily: 'monospace' }}>
            {project.skills.length + (project.extraTech?.length ?? 0)} technologies
          </Typography>
        </Box>

        <Typography sx={{ color: 'text.primary', opacity: 0.86, fontSize: '0.78rem', lineHeight: 1.45, mb: 1.1 }}>
          {project.description}
        </Typography>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.45 }}>
          {[
            ...project.skills.map((sid) => treeData.skills[sid]?.name).filter((n): n is string => Boolean(n)),
            ...(project.extraTech ?? []),
          ]
            .slice(0, 7)
            .map((label) => (
              <Chip
                key={label}
                label={label}
                size="small"
                sx={{
                  fontSize: '0.62rem',
                  height: 19,
                  fontFamily: 'monospace',
                  color: 'text.primary',
                  backgroundColor: isDark ? 'rgba(255,213,79,0.08)' : 'rgba(217,155,38,0.1)',
                  border: `1px solid ${gold}33`,
                }}
              />
            ))}
          {project.skills.length + (project.extraTech?.length ?? 0) > 7 && (
            <Typography sx={{ fontSize: '0.64rem', fontFamily: 'monospace', color: 'text.secondary', alignSelf: 'center', ml: 0.25 }}>
              +{project.skills.length + (project.extraTech?.length ?? 0) - 7} more
            </Typography>
          )}
        </Box>

        <Typography
          sx={{
            mt: 1.1,
            pt: 0.8,
            borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
            fontSize: '0.62rem',
            fontFamily: 'monospace',
            color: 'text.secondary',
            textAlign: 'right',
          }}
        >
          Click to explore stack →
        </Typography>
      </Box>
    </motion.div>
  )
}

export default SkillCard
