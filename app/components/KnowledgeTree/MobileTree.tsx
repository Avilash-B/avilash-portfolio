'use client'

import { Box, Chip, Collapse, IconButton, LinearProgress, Typography, useTheme } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { motion, useReducedMotion } from 'framer-motion'
import { treeData } from './treeData'
import { glassSx } from '../../styles/glass'

interface MobileTreeProps {
  isVisible: boolean
  query: string
  activeBranch: string | null
  collapsed: Set<string>
  onToggleBranch: (id: string) => void
  onSelectSkill: (id: string) => void
  onSelectProject: (id: string) => void
  /**
   * True on narrow viewports: single-column stack threaded by a trunk line.
   * False renders the same collapsible content as a wider desktop card grid.
   */
  compact: boolean
}

/** Collapsible glass list/grid view of the Knowledge Tree for mobile and Simple View. */
const MobileTree = ({
  isVisible,
  query,
  activeBranch,
  collapsed,
  onToggleBranch,
  onSelectSkill,
  onSelectProject,
  compact,
}: MobileTreeProps) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const prefersReducedMotion = useReducedMotion()
  const q = query.trim().toLowerCase()
  const gold = isDark ? '#ffd54f' : '#b7791f'

  const branches = treeData.branches.filter((b) => !activeBranch || b.id === activeBranch)

  return (
    <Box sx={{ position: 'relative', width: '100%', maxWidth: compact ? '100%' : 1140, mx: 'auto', pl: compact ? 3 : 0, pb: 3 }}>
      {compact && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            left: 8,
            top: 0,
            bottom: 0,
            width: 3,
            borderRadius: 2,
            background: 'linear-gradient(to bottom, #f06292, #9575cd, #4dd0e1, #ffd54f)',
            '@keyframes mtPulse': { '0%, 100%': { opacity: 0.5 }, '50%': { opacity: 1 } },
            animation: prefersReducedMotion ? undefined : 'mtPulse 3.5s ease-in-out infinite',
          }}
        />
      )}

      <Typography
        sx={{
          fontFamily: 'monospace',
          fontWeight: 700,
          color: 'text.primary',
          textAlign: compact ? 'left' : 'center',
          fontSize: compact ? '1.15rem' : '1.65rem',
          mb: compact ? 2 : 3,
        }}
      >
        {treeData.trunkTitle}
        <Typography
          component="span"
          sx={{
            display: 'block',
            color: 'text.secondary',
            letterSpacing: 2,
            fontSize: compact ? '0.68rem' : '0.78rem',
            mt: 0.4,
          }}
        >
          {treeData.trunkSubtitle.toUpperCase()}
        </Typography>
      </Typography>

      <Box
        sx={
          compact
            ? undefined
            : {
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
                gap: 2,
              }
        }
      >
        {branches.map((branch, bi) => {
          const isCollapsed = collapsed.has(branch.id)
          const skills = branch.skills
            .map((id) => treeData.skills[id])
            .filter((s) => s && (!q || s.name.toLowerCase().includes(q)))
          const projects = treeData.projects.filter((p) => p.branchId === branch.id)

          return (
            <motion.div
              key={branch.id}
              initial={{ opacity: 0, x: compact ? -16 : 0, y: compact ? 0 : 12 }}
              animate={isVisible ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: compact ? -16 : 0, y: compact ? 0 : 12 }}
              transition={{ delay: prefersReducedMotion ? 0 : bi * 0.08, duration: prefersReducedMotion ? 0 : 0.45 }}
            >
              <Box
                sx={(t) => ({
                  ...glassSx(t),
                  borderRadius: 3.5,
                  p: compact ? 1.75 : 2.25,
                  mb: compact ? 2 : 0,
                  height: compact ? 'auto' : '100%',
                  borderColor: `${branch.color}38`,
                  boxShadow: isDark
                    ? `0 10px 30px rgba(0,0,0,0.35), inset 0 1px 0 ${branch.color}22`
                    : `0 10px 28px rgba(15,23,42,0.08), inset 0 1px 0 rgba(255,255,255,0.8)`,
                })}
              >
                <Box
                  onClick={() => onToggleBranch(branch.id)}
                  role="button"
                  tabIndex={0}
                  aria-expanded={!isCollapsed}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onToggleBranch(branch.id)
                    }
                  }}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}
                >
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      backgroundColor: branch.color,
                      boxShadow: `0 0 10px ${branch.color}`,
                    }}
                  />
                  <Typography
                    sx={{
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      color: isDark ? branch.color : 'text.primary',
                      fontSize: compact ? '0.98rem' : '1.05rem',
                    }}
                  >
                    {branch.name}
                  </Typography>
                  <Typography sx={{ fontFamily: 'monospace', fontSize: '0.68rem', color: 'text.secondary', ml: 0.5 }}>
                    ({skills.length})
                  </Typography>
                  <IconButton
                    size="small"
                    aria-hidden
                    tabIndex={-1}
                    sx={{
                      color: branch.color,
                      ml: 'auto',
                      transform: isCollapsed ? 'rotate(-90deg)' : 'none',
                      transition: 'transform 0.25s',
                    }}
                  >
                    <ExpandMoreIcon fontSize="small" />
                  </IconButton>
                </Box>

                <Collapse in={!isCollapsed}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.85, mt: 1.25 }}>
                    {skills.map((skill) => (
                      <Box
                        key={skill.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectSkill(skill.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onSelectSkill(skill.id)
                          }
                        }}
                        sx={{
                          px: 1.25,
                          py: 0.75,
                          borderRadius: 2,
                          cursor: 'pointer',
                          backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.03)',
                          border: `1px solid ${branch.color}28`,
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            backgroundColor: `${branch.color}18`,
                            borderColor: `${branch.color}66`,
                            transform: 'translateX(2px)',
                          },
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.4 }}>
                          <Typography sx={{ fontFamily: 'monospace', fontSize: '0.76rem', fontWeight: 600, color: 'text.primary' }}>
                            {skill.name}
                          </Typography>
                          <Typography sx={{ fontFamily: 'monospace', fontSize: '0.66rem', color: 'text.secondary' }}>
                            {skill.years}y · {skill.proficiency}%
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={skill.proficiency}
                          sx={{
                            height: 3.5,
                            borderRadius: 2,
                            backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                            '& .MuiLinearProgress-bar': {
                              backgroundColor: branch.color,
                              borderRadius: 2,
                            },
                          }}
                        />
                      </Box>
                    ))}
                  </Box>

                  {projects.length > 0 && (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1.25 }}>
                      {projects.map((p) => (
                        <Chip
                          key={p.id}
                          label={p.name}
                          size="small"
                          clickable
                          onClick={() => onSelectProject(p.id)}
                          icon={
                            <Box
                              component="span"
                              sx={{
                                width: 7,
                                height: 7,
                                ml: 1,
                                transform: 'rotate(45deg)',
                                backgroundColor: gold,
                                boxShadow: `0 0 6px ${gold}`,
                              }}
                            />
                          }
                          sx={{
                            fontFamily: 'monospace',
                            fontSize: '0.7rem',
                            fontStyle: 'italic',
                            fontWeight: 600,
                            color: gold,
                            border: `1px solid ${gold}55`,
                            backgroundColor: isDark ? 'rgba(255,213,79,0.08)' : 'rgba(217,155,38,0.1)',
                            '&:hover': {
                              backgroundColor: isDark ? 'rgba(255,213,79,0.16)' : 'rgba(217,155,38,0.18)',
                            },
                          }}
                        />
                      ))}
                    </Box>
                  )}
                </Collapse>
              </Box>
            </motion.div>
          )
        })}
      </Box>

      {/* Foundational Roots Strip */}
      <Box
        sx={(t) => ({
          ...glassSx(t),
          mt: 2.5,
          p: 1.75,
          borderRadius: 3.5,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: compact ? 'flex-start' : 'center',
          gap: 0.85,
        })}
      >
        <Typography
          sx={{
            fontFamily: 'monospace',
            fontSize: '0.66rem',
            letterSpacing: 1.4,
            textTransform: 'uppercase',
            color: 'text.secondary',
            mr: 0.5,
          }}
        >
          Foundational Roots
        </Typography>
        {treeData.roots.map((root) => (
          <Chip
            key={root.id}
            label={root.name}
            size="small"
            sx={{
              fontFamily: 'monospace',
              fontSize: '0.7rem',
              color: isDark ? '#80deea' : '#0369a1',
              border: `1px solid ${isDark ? 'rgba(77,208,225,0.35)' : 'rgba(3,105,161,0.3)'}`,
              backgroundColor: isDark ? 'rgba(77,208,225,0.08)' : 'rgba(224,242,254,0.6)',
            }}
          />
        ))}
      </Box>
    </Box>
  )
}

export default MobileTree
