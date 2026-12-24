'use client'

import { useState } from 'react'
import {
  Box,
  Chip,
  Container,
  Fade,
  InputAdornment,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import AccountTreeIcon from '@mui/icons-material/AccountTree'
import ViewAgendaIcon from '@mui/icons-material/ViewAgenda'
import { treeData } from './treeData'
import { DISABLE_TREE_VIEW } from './config'
import { useScrollAnimation } from '../../hooks/useScrollAnimation'
import { SITE_CONTAINER_MAX_WIDTH, SITE_CONTAINER_PX } from '../../styles/containerLayout'
import KnowledgeTree from './KnowledgeTree'
import MobileTree from './MobileTree'
import DetailPanel from './DetailPanel'

/**
 * "The Knowledge Tree" — an interactive panoramic Yggdrasil visualization of
 * skills, foundational roots, domains and projects. Data-driven from treeData.ts.
 */
const KnowledgeTreeSection = () => {
  const { ref, isVisible } = useScrollAnimation()
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))

  const [disableTreeView, setDisableTreeView] = useState(DISABLE_TREE_VIEW)
  const useListLayout = disableTreeView || isMobile

  const [query, setQuery] = useState('')
  const [activeBranch, setActiveBranch] = useState<string | null>(null)
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null)
  const [selectedProject, setSelectedProject] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const toggleBranch = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const handleSelectSkill = (id: string) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    setSelectedProject(null)
    setSelectedSkill(id)
  }

  const handleSelectProject = (id: string) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    setSelectedSkill(null)
    setSelectedProject(id)
  }

  const treeProps = {
    isVisible,
    query,
    activeBranch,
    collapsed,
    onToggleBranch: toggleBranch,
    onSelectSkill: handleSelectSkill,
    onSelectProject: handleSelectProject,
  }

  return (
    <Box
      id="knowledge-tree"
      component="section"
      sx={{
        height: useListLayout ? 'auto' : '100vh',
        minHeight: '100vh',
        pt: { xs: 10, md: '82px' },
        pb: useListLayout ? 4 : 1.5,
        display: 'flex',
        flexDirection: 'column',
        overflow: useListLayout ? 'visible' : 'hidden',
      }}
    >
      <Container
        maxWidth={SITE_CONTAINER_MAX_WIDTH}
        sx={{
          height: useListLayout ? 'auto' : '100%',
          display: 'flex',
          flexDirection: 'column',
          px: SITE_CONTAINER_PX,
        }}
      >
        <Fade in={isVisible} timeout={800} style={{ height: useListLayout ? 'auto' : '100%' }}>
          <Box
            ref={ref}
            sx={{ height: useListLayout ? 'auto' : '100%', display: 'flex', flexDirection: 'column' }}
          >
            {!disableTreeView && (
              <Typography
                sx={{
                  textAlign: 'center',
                  color: 'text.secondary',
                  mb: 0.9,
                  fontFamily: 'monospace',
                  fontSize: '0.78rem',
                  letterSpacing: 0.4,
                  flexShrink: 0,
                }}
              >
                A living Yggdrasil of engineering craft — roots, branches, and the projects they bore.
              </Typography>
            )}

            {/* Glass toolbar: view toggle + search + branch filters */}
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 0.9,
                mb: 1.25,
                justifyContent: 'center',
                alignItems: 'center',
                flexShrink: 0,
              }}
            >
              {!isMobile && (
                <Tooltip
                  title={
                    disableTreeView
                      ? 'Switch to the interactive Yggdrasil tree'
                      : 'Switch to a simple card list view'
                  }
                >
                  <Chip
                    icon={
                      disableTreeView ? (
                        <AccountTreeIcon sx={{ fontSize: 16 }} />
                      ) : (
                        <ViewAgendaIcon sx={{ fontSize: 16 }} />
                      )
                    }
                    label={disableTreeView ? 'Tree View' : 'Simple View'}
                    size="small"
                    clickable
                    onClick={() => setDisableTreeView((prev) => !prev)}
                    aria-pressed={disableTreeView}
                    sx={{
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      fontSize: '0.74rem',
                      height: 32,
                      px: 0.5,
                      color: disableTreeView ? (isDark ? '#0b0e1c' : '#fff') : isDark ? '#93c5fd' : '#1d4ed8',
                      backgroundColor: disableTreeView
                        ? isDark
                          ? '#7c9fff'
                          : '#2563eb'
                        : isDark
                          ? 'rgba(124,159,255,0.12)'
                          : 'rgba(37,99,235,0.08)',
                      border: `1px solid ${isDark ? 'rgba(124,159,255,0.5)' : 'rgba(37,99,235,0.4)'}`,
                      backdropFilter: 'blur(12px)',
                      '& .MuiChip-icon': { color: 'inherit' },
                      '&:hover': {
                        backgroundColor: disableTreeView
                          ? isDark
                            ? '#8fb0ff'
                            : '#1d4ed8'
                          : isDark
                            ? 'rgba(124,159,255,0.22)'
                            : 'rgba(37,99,235,0.16)',
                      },
                    }}
                  />
                </Tooltip>
              )}

              <TextField
                id="skills-search"
                name="skills-search"
                size="small"
                placeholder="Search skills or roots…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                slotProps={{
                  htmlInput: { 'aria-label': 'Search skills or roots', autoComplete: 'off' },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ fontSize: 16 }} />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{
                  width: { xs: '100%', sm: 215 },
                  '& .MuiInputBase-root': {
                    height: 32,
                    borderRadius: 99,
                    fontFamily: 'monospace',
                    fontSize: '0.74rem',
                    backgroundColor: isDark ? 'rgba(14, 18, 34, 0.55)' : 'rgba(255, 255, 255, 0.68)',
                    backdropFilter: 'blur(12px)',
                  },
                }}
              />

              {treeData.branches.map((branch) => {
                const active = activeBranch === branch.id
                return (
                  <Tooltip
                    key={branch.id}
                    title={active ? 'Show all domains' : `Focus ${branch.name}`}
                  >
                    <Chip
                      label={branch.name}
                      size="small"
                      clickable
                      onClick={() => setActiveBranch((cur) => (cur === branch.id ? null : branch.id))}
                      sx={{
                        fontFamily: 'monospace',
                        fontSize: '0.72rem',
                        fontWeight: active ? 700 : 500,
                        height: 30,
                        color: active ? '#0b0e1c' : isDark ? branch.color : 'text.primary',
                        backgroundColor: active
                          ? branch.color
                          : isDark
                            ? `${branch.color}16`
                            : `${branch.color}1c`,
                        border: `1px solid ${active ? branch.color : `${branch.color}55`}`,
                        backdropFilter: 'blur(10px)',
                        boxShadow: active ? `0 0 14px ${branch.color}66` : 'none',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          backgroundColor: active ? branch.color : `${branch.color}2e`,
                        },
                      }}
                    />
                  </Tooltip>
                )
              })}
            </Box>

            {/* Full-width panoramic interactive canvas or responsive card list */}
            <Box
              sx={
                useListLayout
                  ? { width: '100%' }
                  : {
                      flex: 1,
                      minHeight: 0,
                      width: '100%',
                      display: 'flex',
                      alignItems: 'stretch',
                      justifyContent: 'stretch',
                    }
              }
            >
              {useListLayout ? (
                <MobileTree {...treeProps} compact={isMobile} />
              ) : (
                <KnowledgeTree {...treeProps} />
              )}
            </Box>

            {!useListLayout && (
              <Typography
                sx={{
                  textAlign: 'center',
                  color: 'text.secondary',
                  mt: 0.75,
                  fontFamily: 'monospace',
                  fontSize: '0.67rem',
                  flexShrink: 0,
                }}
              >
                scroll to zoom · drag to pan · click a root to trace · click a branch to collapse · double-click a branch to focus · click any skill or lantern to inspect
              </Typography>
            )}
          </Box>
        </Fade>
      </Container>

      <DetailPanel
        skillId={selectedSkill}
        projectId={selectedProject}
        onClose={() => {
          setSelectedSkill(null)
          setSelectedProject(null)
        }}
        onSelectSkill={handleSelectSkill}
        onSelectProject={handleSelectProject}
      />
    </Box>
  )
}

export default KnowledgeTreeSection
