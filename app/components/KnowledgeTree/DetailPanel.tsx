'use client'

import {
  Box, Chip, Divider, Drawer, IconButton, Link, Typography, useTheme,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import GitHubIcon from '@mui/icons-material/GitHub'
import LaunchIcon from '@mui/icons-material/Launch'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { motion } from 'framer-motion'
import { treeData } from './treeData'

interface DetailPanelProps {
  skillId: string | null
  projectId: string | null
  onClose: () => void
  onSelectSkill: (id: string) => void
  onSelectProject: (id: string) => void
}

const sectionTitleSx = {
  color: 'text.secondary',
  fontSize: '0.66rem',
  letterSpacing: 1.6,
  textTransform: 'uppercase' as const,
  fontFamily: 'monospace',
  mb: 1,
  mt: 2.5,
}

const RadialGauge = ({ value, color, label }: { value: number; color: string; label: string }) => {
  const size = 84
  const stroke = 6
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - Math.min(100, Math.max(0, value)) / 100)

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.12}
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
            transition={{ duration: 0.7, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
          />
        </svg>
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '1.1rem', color, lineHeight: 1 }}>
            {value}%
          </Typography>
          <Typography sx={{ fontFamily: 'monospace', fontSize: '0.58rem', color: 'text.secondary', mt: 0.25 }}>
            mastery
          </Typography>
        </Box>
      </Box>
      <Typography sx={{ color: 'text.secondary', fontSize: '0.8rem', lineHeight: 1.5 }}>
        {label}
      </Typography>
    </Box>
  )
}

/** Theme-aware frosted drawer showing full details of either a skill or a project. */
const DetailPanel = ({ skillId, projectId, onClose, onSelectSkill, onSelectProject }: DetailPanelProps) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const skill = skillId ? treeData.skills[skillId] : null
  const project = !skill && projectId ? treeData.projects.find((p) => p.id === projectId) ?? null : null
  const branch = skill
    ? treeData.branches.find((b) => b.id === skill.branchId)
    : project
      ? treeData.branches.find((b) => b.id === project.branchId)
      : null
  const accent = project
    ? isDark
      ? '#ffd54f'
      : '#b7791f'
    : branch?.color ?? '#4fc3f7'

  const open = Boolean(skill || project)

  // Group project skills by branch for project inspection mode
  const projectSkillsByBranch = project
    ? treeData.branches
        .map((b) => ({
          branch: b,
          skills: project.skills
            .map((sid) => treeData.skills[sid])
            .filter((s) => s && s.branchId === b.id),
        }))
        .filter((g) => g.skills.length > 0)
    : []

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{ zIndex: 1450 }}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 440 },
            background: isDark
              ? 'linear-gradient(180deg, rgba(11, 15, 30, 0.96), rgba(7, 10, 22, 0.96))'
              : 'linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(242, 246, 255, 0.95))',
            backdropFilter: 'blur(26px) saturate(180%)',
            WebkitBackdropFilter: 'blur(26px) saturate(180%)',
            borderLeft: `1px solid ${accent}38`,
            backgroundImage: 'none',
            boxShadow: isDark
              ? `-12px 0 48px rgba(0, 0, 0, 0.55), inset 1px 0 0 ${accent}22`
              : `-12px 0 40px rgba(15, 23, 42, 0.14)`,
            p: 3,
          },
        },
      }}
    >
      {skill && (
        <Box role="region" aria-label={`${skill.name} details`}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
            <Box>
              <Box
                sx={{
                  display: 'inline-block',
                  px: 1,
                  py: 0.25,
                  mb: 1,
                  borderRadius: 1.5,
                  fontSize: '0.68rem',
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  color: isDark ? accent : 'text.primary',
                  backgroundColor: `${accent}1e`,
                  border: `1px solid ${accent}44`,
                }}
              >
                {branch?.name} · {skill.years} {skill.years === 1 ? 'year' : 'years'}
              </Box>
              <Typography
                sx={{
                  color: isDark ? accent : 'text.primary',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  fontSize: '1.65rem',
                  lineHeight: 1.15,
                }}
              >
                {skill.name}
              </Typography>
            </Box>
            <IconButton onClick={onClose} aria-label="Close details" sx={{ color: 'text.secondary' }}>
              <CloseIcon />
            </IconButton>
          </Box>

          <Typography sx={sectionTitleSx}>Overview</Typography>
          <Typography sx={{ color: 'text.primary', opacity: 0.88, fontSize: '0.92rem', lineHeight: 1.55 }}>
            {skill.description}
          </Typography>

          <Typography sx={sectionTitleSx}>Experience & Mastery</Typography>
          <RadialGauge
            value={skill.proficiency}
            color={accent}
            label={`Favorite features: ${skill.favoriteFeatures.join(', ')}.`}
          />

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1.75 }}>
            {skill.favoriteFeatures.map((f) => (
              <Chip
                key={f}
                label={f}
                size="small"
                sx={{
                  fontFamily: 'monospace',
                  fontSize: '0.72rem',
                  color: 'text.primary',
                  backgroundColor: `${accent}16`,
                  border: `1px solid ${accent}38`,
                }}
              />
            ))}
          </Box>

          <Typography sx={sectionTitleSx}>Projects ({skill.projects.length})</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {skill.projects.map((pid) => {
              const p = treeData.projects.find((item) => item.id === pid)
              if (!p) return null
              const gold = isDark ? '#ffd54f' : '#b7791f'
              return (
                <Box
                  key={pid}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectProject(pid)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectProject(pid)
                    }
                  }}
                  sx={{
                    p: 1.5,
                    borderRadius: 2.5,
                    cursor: 'pointer',
                    border: `1px solid ${gold}38`,
                    backgroundColor: isDark ? 'rgba(255,213,79,0.05)' : 'rgba(217,155,38,0.06)',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      borderColor: `${gold}88`,
                      backgroundColor: isDark ? 'rgba(255,213,79,0.1)' : 'rgba(217,155,38,0.12)',
                      transform: 'translateX(3px)',
                    },
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.4 }}>
                    <Typography sx={{ color: gold, fontWeight: 700, fontFamily: 'monospace', fontSize: '0.86rem' }}>
                      {p.name}
                    </Typography>
                    <ArrowForwardIcon sx={{ fontSize: 14, color: gold, opacity: 0.8 }} />
                  </Box>
                  <Typography sx={{ color: 'text.secondary', fontSize: '0.76rem', lineHeight: 1.4 }}>
                    {p.description}
                  </Typography>
                </Box>
              )
            })}
          </Box>

          {skill.architectureNotes && (
            <>
              <Typography sx={sectionTitleSx}>Architecture decisions</Typography>
              <Typography sx={{ color: 'text.primary', opacity: 0.85, fontSize: '0.86rem', lineHeight: 1.55 }}>
                {skill.architectureNotes}
              </Typography>
            </>
          )}

          {(skill.github || skill.liveDemo) && (
            <>
              <Divider sx={{ my: 2.25 }} />
              <Box sx={{ display: 'flex', gap: 2 }}>
                {skill.github && (
                  <Link href={skill.github} target="_blank" rel="noopener" sx={{ color: accent, display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.85rem' }}>
                    <GitHubIcon fontSize="small" /> GitHub
                  </Link>
                )}
                {skill.liveDemo && (
                  <Link href={skill.liveDemo} target="_blank" rel="noopener" sx={{ color: accent, display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.85rem' }}>
                    <LaunchIcon fontSize="small" /> Live demo
                  </Link>
                )}
              </Box>
            </>
          )}

          <Typography sx={sectionTitleSx}>Connected skills</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
            {skill.relatedSkills.map((rid) => {
              const related = treeData.skills[rid]
              if (!related) return null
              const relatedColor = treeData.branches.find((b) => b.id === related.branchId)?.color ?? '#4fc3f7'
              return (
                <Chip
                  key={rid}
                  label={`${related.name} · ${related.years}y`}
                  size="small"
                  onClick={() => onSelectSkill(rid)}
                  sx={{
                    fontFamily: 'monospace',
                    color: isDark ? relatedColor : 'text.primary',
                    borderColor: `${relatedColor}66`,
                    backgroundColor: `${relatedColor}12`,
                    border: '1px solid',
                    '&:hover': { backgroundColor: `${relatedColor}26` },
                  }}
                />
              )
            })}
          </Box>
        </Box>
      )}

      {project && (
        <Box role="region" aria-label={`${project.name} project details`}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
            <Box>
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.75,
                  px: 1,
                  py: 0.25,
                  mb: 1,
                  borderRadius: 1.5,
                  fontSize: '0.68rem',
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  color: accent,
                  backgroundColor: `${accent}1a`,
                  border: `1px solid ${accent}44`,
                }}
              >
                <Box
                  component="span"
                  sx={{ width: 6, height: 6, transform: 'rotate(45deg)', backgroundColor: accent, display: 'inline-block' }}
                />
                Project · {branch?.name}
              </Box>
              <Typography
                sx={{
                  color: accent,
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  fontSize: '1.6rem',
                  lineHeight: 1.15,
                }}
              >
                {project.name}
              </Typography>
            </Box>
            <IconButton onClick={onClose} aria-label="Close details" sx={{ color: 'text.secondary' }}>
              <CloseIcon />
            </IconButton>
          </Box>

          <Typography sx={sectionTitleSx}>Overview</Typography>
          <Typography sx={{ color: 'text.primary', opacity: 0.88, fontSize: '0.92rem', lineHeight: 1.55 }}>
            {project.description}
          </Typography>

          <Typography sx={sectionTitleSx}>
            Technology Stack ({project.skills.length + (project.extraTech?.length ?? 0)} technologies)
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {projectSkillsByBranch.map(({ branch: b, skills }) => (
              <Box key={b.id}>
                <Typography
                  sx={{
                    fontFamily: 'monospace',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    color: isDark ? b.color : 'text.primary',
                    mb: 0.75,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                  }}
                >
                  <Box
                    component="span"
                    sx={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: b.color, boxShadow: `0 0 8px ${b.color}` }}
                  />
                  {b.name}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {skills.map((s) => (
                    <Chip
                      key={s.id}
                      label={`${s.name} · ${s.years}y`}
                      size="small"
                      onClick={() => onSelectSkill(s.id)}
                      sx={{
                        fontFamily: 'monospace',
                        fontSize: '0.72rem',
                        color: isDark ? b.color : 'text.primary',
                        borderColor: `${b.color}55`,
                        backgroundColor: `${b.color}14`,
                        border: '1px solid',
                        '&:hover': { backgroundColor: `${b.color}28` },
                      }}
                    />
                  ))}
                </Box>
              </Box>
            ))}

            {project.extraTech && project.extraTech.length > 0 && (
              <Box>
                <Typography
                  sx={{
                    fontFamily: 'monospace',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    color: 'text.secondary',
                    mb: 0.75,
                  }}
                >
                  Additional Stack
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {project.extraTech.map((tech) => (
                    <Chip
                      key={tech}
                      label={tech}
                      size="small"
                      sx={{
                        fontFamily: 'monospace',
                        fontSize: '0.72rem',
                        color: 'text.primary',
                        borderColor: `${accent}44`,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)',
                        border: '1px solid',
                      }}
                    />
                  ))}
                </Box>
              </Box>
            )}
          </Box>

          {(project.github || project.liveLink) && (
            <>
              <Divider sx={{ my: 2.25 }} />
              <Box sx={{ display: 'flex', gap: 2.5 }}>
                {project.liveLink && (
                  <Link
                    href={project.liveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{
                      color: accent,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5,
                      fontSize: '0.85rem',
                      fontFamily: 'monospace',
                    }}
                  >
                    <LaunchIcon fontSize="small" /> Reference
                  </Link>
                )}
                {project.github && (
                  <Link
                    href={project.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{
                      color: accent,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5,
                      fontSize: '0.85rem',
                      fontFamily: 'monospace',
                    }}
                  >
                    <GitHubIcon fontSize="small" /> GitHub
                  </Link>
                )}
              </Box>
            </>
          )}
        </Box>
      )}
    </Drawer>
  )
}

export default DetailPanel
