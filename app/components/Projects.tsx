import { useState, useRef, useEffect } from 'react'
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Chip,
  Stack,
  Link,
  Fade,
} from "@mui/material"
import { Launch, GitHub } from "@mui/icons-material"
import { useScrollAnimation } from "../hooks/useScrollAnimation"
import { glassSx, glassHoverSx } from "../styles/glass"
import { SITE_CONTAINER_MAX_WIDTH, SITE_CONTAINER_PX } from "../styles/containerLayout"

const Projects = () => {
  const [visibleCards, setVisibleCards] = useState<boolean[]>([])
  const cardRefs = useRef<(HTMLElement | null)[]>([])

  const projects = [
    {
      title: "IDP Agentic Chat",
      description: "Company AI chat for IDP workflows like raising tickets, finding access, and applying leaves over A2A.",
      technologies: ["LangGraph", "LangChain", "LiteLLM", "Next.js", "Python", "A2A Protocol"],
      githubLink: "",
      liveLink: ""
    },
    {
      title: "Patient-Drug Manager",
      description: "",
      image: "/images/project1.jpg",
      technologies: [".NET 8", "C#", "Kafka", "React", "TypeScript", "Docker", "Postgres", "Mongo", "OpenSearch", "AWS" ],
      githubLink: "",
      liveLink: ""
    },
    {
      title: "Portfolio",
      description: "",
      image: "/images/project1.jpg",
      technologies: ["Next.js", "TypeScript", "Node.js", ".NET 8", "C#", "Postgres", "Docker"],
      githubLink: "https://github.com/Avilash-B/avilash-portfolio",
      liveLink: ""
    },
    {
      title: "SKY API",
      description: "",
      //image: "/placeholder.svg?height=200&width=300",
      technologies: [".NET 8", "C#", "Azure", "Cosmos",  "Xunit", "Angular", "SQL server",],
      githubLink: "",
      liveLink: "https://developer.blackbaud.com/skyapi/products/crm"
    },
    {
      title: "CRM for Non-Profit domain",
      description: "",
      //image: "/placeholder.svg?height=200&width=300",
      technologies: [".NET", "C#", "VB.NET", "SQL server","XUnit", "MsTest", "Azure"],
      githubLink: "",
      liveLink: "https://www.blackbaud.com/products/blackbaud-crm"
    },
    {
      title: "Remote meter middleware",
      description: "",
      //image: "/placeholder.svg?height=200&width=300",
      technologies: [".NET Core 3.1", "C#","Docker" ,"Postgres", "Kafka", "Hangfire", "Xunit"],
      githubLink: "",
      liveLink: "https://www.securemeters.com/"
    },
    {
      title: "CRM for OTA",
      description: "",
      //image: "/placeholder.svg?height=200&width=300",
      technologies: [".NET Core 2.2", "C#", "Redis", "SQL server", "RabbitMq", "Nunit", "React"],
      githubLink: "",
      liveLink: "https://www.cheapoair.com/profiles/#/my-account/my-details"
    },
    {
      title: "Abandon Cart tracker",
      description: "",
      //image: "/placeholder.svg?height=200&width=300",
      technologies: [".NET core 2.2", "C#", "Mongo DB", "GTM", "JavaScript","Nunit"],
      githubLink: "",
      liveLink: "https://www.cheapoair.com/"
    },
    {
      title: "Loyalty Rewards",
      description: "",
      //image: "/placeholder.svg?height=200&width=300",
      technologies: [".NET framework", "C#", "SQL server", "Windows Jobs", "Nunit", "Backbone js"],
      githubLink: "",
      liveLink: "https://www.cheapoair.com/profiles/#/my-rewards/redeem"
    }
  ]

  const { ref, isVisible } = useScrollAnimation()

  useEffect(() => {
    setVisibleCards(new Array(projects.length).fill(false))
  }, [projects.length])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const index = parseInt(entry.target.getAttribute('data-index') || '0')
          if (entry.isIntersecting) {
            setVisibleCards(prev => {
              const newVisible = [...prev]
              if (!newVisible[index]) {
                newVisible[index] = true
                return newVisible
              }
              return prev
            })
          }
        })
      },
      { threshold: 0.1, rootMargin: '50px' }
    )

    // Use a timeout to ensure refs are set
    const timeoutId = setTimeout(() => {
      cardRefs.current.forEach((ref) => {
        if (ref) observer.observe(ref)
      })
    }, 100)

    return () => {
      clearTimeout(timeoutId)
      cardRefs.current.forEach((ref) => {
        if (ref) observer.unobserve(ref)
      })
    }
  }, [])

  return (
    <Box
      id="projects"
      component="section"
      sx={{ py: 10, minHeight: '100vh' }}
    >
      <Container maxWidth={SITE_CONTAINER_MAX_WIDTH} sx={{ px: SITE_CONTAINER_PX }}>
        <Fade in={isVisible} timeout={1000}>
          <Box ref={ref}>
            <Typography
              variant="h3"
              component="h2"
              sx={{
                fontWeight: 'bold',
                mb: 4,
                textAlign: 'center',
                color: 'text.primary',
                fontFamily: 'monospace',
              }}
            >
              Projects
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  md: 'repeat(2, 1fr)',
                  lg: 'repeat(3, 1fr)',
                },
                gap: 4,
                justifyItems: 'center',
              }}
            >
              {projects.map((project, index) => (
                <Box
                  key={project.title}
                  ref={(el: HTMLDivElement | null) => {
                    cardRefs.current[index] = el
                  }}
                  data-index={index}
                  sx={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  <Card
                    elevation={3}
                    sx={(theme) => ({
                      ...glassSx(theme),
                      height: 'auto',
                      width: '100%',
                      maxWidth: { xs: 400, lg: '100%' },
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: 4,
                      transform: visibleCards[index]
                        ? 'translateX(0)'
                        : {
                            xs: `translateY(${index % 2 === 0 ? '40px' : '-40px'})`,
                            sm: `translateX(${index % 2 === 0 ? '-60px' : '60px'})`,
                          },
                      opacity: visibleCards[index] ? 1 : 0,
                      transition: `opacity ${300 + index * 80}ms ease-in-out, transform ${300 + index * 80}ms ease-in-out, box-shadow 0.3s ease-in-out, background-color 0.3s ease-in-out, border-color 0.3s ease-in-out`,
                      '&:hover': {
                        transform: visibleCards[index] ? 'translateY(-4px)' : undefined,
                        boxShadow: 6,
                        ...glassHoverSx(theme),
                      },
                    })}
                  >
                  <CardContent 
                    sx={{ 
                      p: 3, 
                      display: 'flex', 
                      flexDirection: 'column', 
                      height: '100%',
                      justifyContent: 'space-between'
                    }}
                  >
                    <Box>
                      <Typography
                        variant="h6"
                        component="h3"
                        sx={{ 
                          fontWeight: 600, 
                          mb: 1,
                          minHeight: '3rem',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontFamily: 'monospace'
                        }}
                      >
                        {project.title}
                      </Typography>

                      {project.description && (
                        <Typography
                          variant="body2"
                          sx={{ 
                            color: 'text.secondary', 
                            mb: 2,
                            minHeight: '2.5rem',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            fontFamily: 'monospace'
                          }}
                        >
                          {project.description}
                        </Typography>
                      )}

                      <Box sx={{ minHeight: '120px', mb: 2 }}>
                        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
                          {project.technologies.map((tech) => (
                            <Chip
                              key={tech}
                              label={tech}
                              size="small"
                              variant="outlined"
                              sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}
                            />
                          ))}
                        </Stack>
                      </Box>
                    </Box>

                    <Stack
                      direction="row"
                      sx={{
                        justifyContent: 'flex-start',
                        alignItems: 'center',
                        gap: 2,
                        mt: 'auto',
                      }}
                    >
                      {project.liveLink && (
                        <Link
                          href={project.liveLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            textDecoration: 'none',
                            color: 'primary.main',
                            fontFamily: 'monospace',
                            '&:hover': {
                              color: 'primary.dark',
                            },
                          }}
                        >
                          <Launch sx={{ fontSize: 16, mr: 0.5 }} />
                          Reference
                        </Link>
                      )}

                      {project.githubLink && (
                        <Link
                          href={project.githubLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            textDecoration: 'none',
                            color: 'primary.main',
                            fontFamily: 'monospace',
                            '&:hover': {
                              color: 'primary.dark',
                            },
                          }}
                        >
                          <GitHub sx={{ fontSize: 16, mr: 0.5 }} />
                          GitHub
                        </Link>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
                </Box>
              ))}
            </Box>
          </Box>
        </Fade>
      </Container>
    </Box>
  )
}

export default Projects

