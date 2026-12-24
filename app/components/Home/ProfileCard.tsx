"use client"

import { useCallback, useState } from "react"
import Image from "next/image"
import { Box, Fade, Stack } from "@mui/material"
import { LinkedIn, GitHub, Instagram, FileDownload } from "@mui/icons-material"
import SocialLink from "./SocialLink"
import SignatureText from "./SignatureText"
import KoFiButton from "./KoFiButton"

const ProfileCard = ({ onComplete }: { onComplete?: () => void }) => {
  const [signatureDone, setSignatureDone] = useState(false)
  const handleComplete = useCallback(() => {
    setSignatureDone(true)
    onComplete?.()
  }, [onComplete])

  return (
  <Stack sx={{ flex: 1, height: '100%', minHeight: 0, justifyContent: 'center', gap: { xs: 2, md: 'clamp(10px, 2vh, 22px)' } }}>
    <Box sx={{ display: 'flex', justifyContent: 'center', flex: { md: 1 }, minHeight: { md: 0 } }}>
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: { xs: 190, sm: 210, md: '100%' },
          aspectRatio: { xs: '353 / 466', md: 'auto' },
          height: { md: '100%' },
          minHeight: { md: 200 },
          borderRadius: '28px',
          p: '2px',
          background: 'linear-gradient(135deg, #1e3a8a, #581c87, #0e7490)',
          boxShadow: (theme) =>
            theme.palette.mode === 'dark'
              ? '0 12px 40px rgba(88, 28, 135, 0.35)'
              : '0 12px 40px rgba(124, 174, 236, 0.35)',
          transition: 'transform 0.3s ease-in-out',
          '&:hover': { transform: 'scale(1.05)' },
        }}
      >
        <Box sx={{ position: 'relative', width: '100%', height: '100%', borderRadius: '25px', overflow: 'hidden' }}>
          <Image
            src="/images/avilash-2.jpg"
            alt="Avilash"
            fill
            sizes="(max-width: 600px) 190px, (max-width: 900px) 210px, 320px"
            style={{ objectFit: 'cover', objectPosition: 'top' }}
            priority
          />
        </Box>
      </Box>
    </Box>

    <Box sx={{ color: 'text.primary', flexShrink: 0 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'center', gap: { xs: 1.2, md: 'clamp(4px, 0.8vw, 12px)' } }}>
        <SocialLink href="https://www.linkedin.com/in/avilashbharti" icon={<LinkedIn />} label="LinkedIn" />
        <SocialLink href="https://github.com/avilash-b" icon={<GitHub />} label="GitHub" />
        <SocialLink href="https://www.instagram.com/avilash_bharti" icon={<Instagram />} label="Instagram" />
        <SocialLink href="/docs/resume.pdf" icon={<FileDownload />} label="Download Resume" download />
      </Stack>
      <Box sx={{ mt: { xs: 1, md: 'clamp(5px, 1.1vh, 12px)' } }}>
        <SignatureText onComplete={handleComplete} />
      </Box>
      <Fade in={signatureDone} timeout={600}>
        <Box
          sx={{
            mt: { xs: 1.5, md: 'clamp(6px, 1.4vh, 14px)' },
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: signatureDone ? 'auto' : 'none',
          }}
        >
          <KoFiButton />
        </Box>
      </Fade>
    </Box>
  </Stack>
  )
}

export default ProfileCard
