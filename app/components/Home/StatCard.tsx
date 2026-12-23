"use client"

import { useRef } from "react"
import { Paper, Typography } from "@mui/material"
import type React from "react"
import { glassSx } from "../../styles/glass"

const paperSx = (theme: import("@mui/material/styles").Theme) => ({
  ...glassSx(theme),
  borderRadius: 3,
  p: { xs: 2.5, md: 'clamp(14px, 2.6vh, 32px)' },
  width: '100%',
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
})

const StatCard = ({
  label,
  value,
  unit,
}: {
  label: string
  value: string
  unit: string
}) => {
  const paperRef = useRef<HTMLDivElement>(null)
  const offset = useRef({ x: 0, y: 0 })
  const pos = useRef({ x: 0, y: 0 })
  const dragging = useRef(false)

  const onMouseDown = (e: React.MouseEvent) => {
    dragging.current = true
    offset.current = { x: e.clientX - pos.current.x, y: e.clientY - pos.current.y }
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
  }

  const onMouseMove = (e: MouseEvent) => {
    if (!dragging.current || !paperRef.current) return
    pos.current = { x: e.clientX - offset.current.x, y: e.clientY - offset.current.y }
    paperRef.current.style.transform = `translate(${pos.current.x}px, ${pos.current.y}px)`
  }

  const onMouseUp = () => {
    dragging.current = false
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)
  }

  return (
    <Paper
      ref={paperRef}
      elevation={3}
      onMouseDown={onMouseDown}
      sx={(theme) => ({
        ...paperSx(theme),
        cursor: 'grab',
        userSelect: 'none',
        '&:active': { cursor: 'grabbing' },
      })}
    >
      <Typography
        variant="body1"
        sx={{
          color: 'secondary.main',
          fontFamily: 'monospace',
          fontSize: { xs: '0.95rem', md: 'clamp(0.8rem, min(1.3vw, 2vh), 1.2rem)' },
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </Typography>
      <Typography
        variant="h3"
        sx={{
          fontFamily: 'monospace',
          fontWeight: 700,
          color: 'warning.main',
          fontSize: { xs: '3rem', md: 'clamp(1.9rem, min(3.6vw, 6.2vh), 4rem)' },
          lineHeight: 1.15,
        }}
      >
        {value}+
      </Typography>
      <Typography
        variant="body2"
        sx={{
          color: 'text.secondary',
          fontFamily: 'monospace',
          fontSize: { xs: '0.95rem', md: 'clamp(0.8rem, min(1.3vw, 2vh), 1.2rem)' },
          whiteSpace: 'nowrap',
        }}
      >
        {unit}
      </Typography>
    </Paper>
  )
}

export default StatCard
