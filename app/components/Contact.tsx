import { useState } from "react"
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Paper,
  Stack,
  Fade,
  Snackbar,
  Alert
} from "@mui/material"
import { Email, LocationOn } from "@mui/icons-material"
import { useScrollAnimation } from "../hooks/useScrollAnimation"
import { glassSx, glassHoverSx } from "../styles/glass"
import { SITE_CONTAINER_MAX_WIDTH, SITE_CONTAINER_PX } from "../styles/containerLayout"

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  })
  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error"
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prevState) => ({
      ...prevState,
      [name]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL
    
    if (!baseUrl) {
      setToast({
        open: true,
        message: "Configuration error. Please contact the administrator.",
        severity: "error"
      })
      return
    }

    const apiUrl = `${baseUrl}/anonymous/addContactMe`

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        setFormData({ name: "", email: "", message: "" })
        setToast({
          open: true,
          message: "Message sent successfully! I'll get back to you soon.",
          severity: "success"
        })
      } else {
        setToast({
          open: true,
          message: "Failed to send message. Please try again later.",
          severity: "error"
        })
      }
    } catch (error) {
      console.error("Error submitting form:", error)
      setToast({
        open: true,
        message: "Network error. Please check your connection and try again.",
        severity: "error"
      })
    }
  }

  const handleCloseToast = () => {
    setToast(prev => ({ ...prev, open: false }))
  }

  const { ref, isVisible } = useScrollAnimation()

  return (
    <Box
      id="contact"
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
              Contact Me
            </Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  md: '1fr 1fr',
                },
                gap: 4,
                alignItems: 'start',
              }}
            >
              <Box>
                <Typography
                  variant="h5"
                  component="h3"
                  sx={{
                    fontWeight: 600,
                    mb: 2,
                    fontFamily: 'monospace'
                  }}
                >
                  Get in Touch
                </Typography>
                <Typography
                  variant="body1"
                  sx={{
                    color: 'text.secondary',
                    mb: 3,
                    fontFamily: 'monospace'
                  }}
                >
                  I'm always open to new opportunities and collaborations. 
                  Feel free to reach out!
                </Typography>

                <Stack spacing={2}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Email sx={{ color: 'primary.main', mr: 1 }} />
                    <Typography
                      variant="body1"
                      sx={{
                        color: 'text.secondary',
                        fontFamily: 'monospace'
                      }}
                    >
                      avilash.bharti@outlook.com
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <LocationOn sx={{ color: 'primary.main', mr: 1 }} />
                    <Typography
                      variant="body1"
                      sx={{
                        color: 'text.secondary',
                        fontFamily: 'monospace',
                      }}
                    >
                      Delhi, IND
                    </Typography>
                  </Box>
                </Stack>
              </Box>

              <Paper
                elevation={3}
                sx={(theme) => ({
                  ...glassSx(theme),
                  p: 3,
                  borderRadius: 4,
                  transition: 'all 0.3s ease-in-out',
                  width: '100%',
                  height: 'fit-content',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: 4,
                    ...glassHoverSx(theme),
                  },
                })}
              >
                <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
                  <Stack spacing={3} sx={{ width: '100%' }}>
                    <TextField
                      fullWidth
                      id="contact-name"
                      label="Name"
                      name="name"
                      autoComplete="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      variant="outlined"
                    />
                    <TextField
                      fullWidth
                      id="contact-email"
                      label="Email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      variant="outlined"
                    />
                    <TextField
                      fullWidth
                      id="contact-message"
                      label="Message"
                      name="message"
                      autoComplete="off"
                      multiline
                      rows={4}
                      value={formData.message}
                      onChange={handleChange}
                      required
                      variant="outlined"
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      fullWidth
                      sx={{ py: 1.5, fontFamily: 'monospace' }}
                    >
                      Send Message
                    </Button>
                  </Stack>
                </Box>
              </Paper>
            </Box>
          </Box>
        </Fade>
      </Container>

      <Snackbar
        open={toast.open}
        autoHideDuration={6000}
        onClose={handleCloseToast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleCloseToast}
          severity={toast.severity}
          variant="filled"
          sx={{ width: '100%', fontFamily: 'monospace' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  )
}

export default Contact

