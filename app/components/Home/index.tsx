"use client"

import { useState, useEffect, useCallback, useLayoutEffect, useRef } from "react"
import { Box, Container, Fade, Grid, Stack } from "@mui/material"
import { useScrollAnimation } from "../../hooks/useScrollAnimation"
import { SITE_CONTAINER_MAX_WIDTH, SITE_CONTAINER_PX } from "../../styles/containerLayout"
import ProfileCard from "./ProfileCard"
import StatCard from "./StatCard"
import BioCards from "./BioCards"

const Home: React.FC = () => {
  const { ref, isVisible } = useScrollAnimation()
  const carrerKickOff = new Date("2019-07-01")
  const birthday = new Date("1995-08-27")
  const [age, setAge] = useState("")
  const [experience, setExperience] = useState("")
  const [showSides, setShowSides] = useState(false)
  const handleSignatureComplete = useCallback(() => setShowSides(true), [])

  const gridContainerRef = useRef<HTMLDivElement>(null)
  const profileItemRef = useRef<HTMLDivElement>(null)
  const [centerOffset, setCenterOffset] = useState(0)

  useLayoutEffect(() => {
    const container = gridContainerRef.current
    const item = profileItemRef.current
    if (!container || !item) return
    const containerCenter = container.offsetWidth / 2
    const itemCenter = item.offsetLeft + item.offsetWidth / 2
    setCenterOffset(containerCenter - itemCenter)
  }, [])

  useEffect(() => {
    const calculateAge = () => {
      const now = new Date()
      return (( now.getTime() - birthday.getTime()) / (1000 * 60 * 60 * 24 * 365.25)).toFixed(8)
    }
    const calculateExperience = () => {
      const now = new Date()
      return ((now.getTime() - carrerKickOff.getTime()) / (1000 * 60 * 60 * 24 * 365.25)).toFixed()
    }
    const timer = setInterval(() => {
      setAge(calculateAge())
      setExperience(calculateExperience())
    }, 100)
    return () => clearInterval(timer)
  }, [])

  const slideStyle = (direction: "left" | "right"): React.CSSProperties => ({
    opacity: showSides ? 1 : 0,
    transform: showSides
      ? "translateX(0)"
      : direction === "left" ? "translateX(-60px)" : "translateX(60px)",
    transition: "opacity 0.7s ease, transform 0.7s ease",
  })

  return (
    <Box
      id="home"
      component="section"
      sx={(theme) => ({
        minHeight: '100vh',
        pt: { xs: 10, md: 'clamp(92px, 10vh, 108px)' },
        pb: { xs: 6, md: '80px' },
        [theme.breakpoints.up(1700)]: {
          pb: 'clamp(40px, 5vh, 64px)',
        },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      })}
    >
      <Container
        maxWidth={SITE_CONTAINER_MAX_WIDTH}
        sx={{ position: 'relative', zIndex: 10, px: SITE_CONTAINER_PX }}
      >
        <Fade in={isVisible} timeout={1000}>
          <Box ref={ref}>
            <Grid
              container
              spacing={{ xs: 2, md: 2, lg: 3 }}
              ref={gridContainerRef}
              sx={(theme) => ({
                alignItems: 'stretch',
                flexWrap: { xs: "wrap", md: "nowrap" },
                minHeight: {
                  md: 'min(calc(100vh - clamp(92px, 10vh, 108px) - 80px), 740px)',
                },
                [theme.breakpoints.up(1700)]: {
                  minHeight: 'min(calc(100vh - clamp(92px, 10vh, 108px) - clamp(40px, 5vh, 64px)), 740px)',
                },
              })}
            >
              <Grid
                size={{ xs: 12, md: 2.6, lg: 2.4 }}
                ref={profileItemRef}
                sx={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}
                style={{
                  transform: showSides ? "translateX(0)" : `translateX(${centerOffset}px)`,
                  transition: showSides ? "transform 0.7s ease" : "none",
                }}
              >
                <ProfileCard onComplete={handleSignatureComplete} />
              </Grid>

              <Grid
                size={{ xs: 12, md: 2.2, lg: 2 }}
                sx={{ minWidth: 0 }}
                style={slideStyle("left")}
              >
                <Stack sx={{ height: '100%', gap: { xs: 2, md: 'clamp(12px, 2vh, 22px)' } }}>
                  <StatCard label="Experience" value={experience} unit="years" />
                  <StatCard label="Projects" value="20" unit="delivered" />
                  <StatCard label="Clients" value="10" unit="worked with" />
                </Stack>
              </Grid>

              <Grid
                size={{ xs: 12, md: 7.2, lg: 7.6 }}
                sx={{ minWidth: 0 }}
                style={slideStyle("right")}
              >
                <BioCards age={age} />
              </Grid>
            </Grid>
          </Box>
        </Fade>
      </Container>
    </Box>
  )
}

export default Home
