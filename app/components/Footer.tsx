import { Box, Container, Typography, Link, Stack } from "@mui/material"
import { glassSx } from "../styles/glass"
import { SITE_CONTAINER_MAX_WIDTH, SITE_CONTAINER_PX } from "../styles/containerLayout"

const Footer = () => {
  return (
    <Box 
      component="footer" 
      sx={(theme) => ({
        ...glassSx(theme),
        borderRadius: 0,
        borderLeft: 'none',
        borderRight: 'none',
        borderBottom: 'none',
        color: 'text.primary',
        py: 4,
      })}
    >
      <Container maxWidth={SITE_CONTAINER_MAX_WIDTH} sx={{ px: SITE_CONTAINER_PX }}>
        <Stack 
          direction={{ xs: 'column', md: 'row' }} 
          spacing={2}
          sx={{
            justifyContent: 'space-between',
            alignItems: 'center',
            pr: { xs: 0, md: 10 },
          }}
        >
          <Typography variant="body2" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>
            &copy; {new Date().getFullYear()} Avilash. All rights reserved.
          </Typography>
          <Stack direction="row" spacing={2}>
            <Link 
              href="https://coolify.avilashbharti.in/" 
              color="inherit" 
              underline="hover"
              sx={{ 
                fontFamily: 'monospace',
                transition: 'color 0.15s ease-in-out',
                '&:hover': { color: 'primary.main' }
              }}
            >
              Self Hosted
            </Link>
          </Stack>
        </Stack>
      </Container>
    </Box>
  )
}

export default Footer

