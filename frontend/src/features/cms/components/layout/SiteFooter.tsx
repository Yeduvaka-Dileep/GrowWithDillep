import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import FacebookIcon from '@mui/icons-material/Facebook'
import GitHubIcon from '@mui/icons-material/GitHub'
import InstagramIcon from '@mui/icons-material/Instagram'
import LanguageIcon from '@mui/icons-material/Language'
import LinkedInIcon from '@mui/icons-material/LinkedIn'
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import PinterestIcon from '@mui/icons-material/Pinterest'
import RedditIcon from '@mui/icons-material/Reddit'
import TelegramIcon from '@mui/icons-material/Telegram'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import XIcon from '@mui/icons-material/X'
import YouTubeIcon from '@mui/icons-material/YouTube'
import type { ReactNode } from 'react'

import { AppLink, AppText, Box, Container, Divider, Grid, Stack } from '@/components/ui'
import { useAuth } from '@/features/auth'

import type { SiteConfig, SocialPlatform } from '../../types'
import { whatsappUrl } from '../../whatsapp'
import { visibleLinks } from './navUtils'

const YEAR = new Date().getFullYear()

const SOCIAL: Record<SocialPlatform, { label: string; icon: ReactNode }> = {
  youtube: { label: 'YouTube', icon: <YouTubeIcon /> },
  instagram: { label: 'Instagram', icon: <InstagramIcon /> },
  telegram: { label: 'Telegram', icon: <TelegramIcon /> },
  facebook: { label: 'Facebook', icon: <FacebookIcon /> },
  x: { label: 'X', icon: <XIcon /> },
  linkedin: { label: 'LinkedIn', icon: <LinkedInIcon /> },
  whatsapp: { label: 'WhatsApp', icon: <WhatsAppIcon /> },
  pinterest: { label: 'Pinterest', icon: <PinterestIcon /> },
  reddit: { label: 'Reddit', icon: <RedditIcon /> },
  github: { label: 'GitHub', icon: <GitHubIcon /> },
  website: { label: 'Website', icon: <LanguageIcon /> },
}

function ContactLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
      <Box aria-hidden sx={{ display: 'flex' }}>
        {icon}
      </Box>
      {children}
    </Stack>
  )
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const { isAuthenticated } = useAuth()
  const { footer } = config
  return (
    <Box
      component="footer"
      sx={(theme) => ({
        mt: 'auto',
        bgcolor: 'background.paper',
        borderTop: `1px solid ${(theme.vars ?? theme).palette.divider}`,
        py: { xs: 4, md: 6 },
        displayPrint: 'none',
      })}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 4 }}>
            <AppText variant="h6" component="p" sx={{ fontWeight: 800, mb: 1 }}>
              {config.brand.name}
            </AppText>
            <AppText variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {footer.about}
            </AppText>
            <Stack spacing={1}>
              {footer.contactEmail ? (
                <ContactLine icon={<EmailOutlinedIcon fontSize="small" />}>
                  <AppLink to={`mailto:${footer.contactEmail}`} variant="body2">
                    {footer.contactEmail}
                  </AppLink>
                </ContactLine>
              ) : null}
              {footer.phone ? (
                <ContactLine icon={<PhoneOutlinedIcon fontSize="small" />}>
                  <AppLink to={`tel:${footer.phone.replace(/\s/g, '')}`} variant="body2">
                    {footer.phone}
                  </AppLink>
                </ContactLine>
              ) : null}
              {footer.whatsapp.trim() ? (
                <ContactLine icon={<WhatsAppIcon fontSize="small" />}>
                  <AppLink to={whatsappUrl(footer.whatsapp)} variant="body2">
                    Chat on WhatsApp
                  </AppLink>
                </ContactLine>
              ) : null}
              {footer.address ? (
                <ContactLine icon={<PlaceOutlinedIcon fontSize="small" />}>
                  <AppText variant="body2">{footer.address}</AppText>
                </ContactLine>
              ) : null}
            </Stack>
            {footer.social.length > 0 ? (
              <Stack
                component="ul"
                direction="row"
                sx={{ listStyle: 'none', flexWrap: 'wrap', p: 0, m: 0, mt: 2, gap: 0.5 }}
              >
                {footer.social.map((link) => (
                  <li key={link.platform + link.url}>
                    <AppLink
                      to={link.url}
                      aria-label={`${SOCIAL[link.platform].label} (opens in a new tab)`}
                      color="text.secondary"
                      sx={{
                        display: 'flex',
                        p: 1,
                        borderRadius: '50%',
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      {SOCIAL[link.platform].icon}
                    </AppLink>
                  </li>
                ))}
              </Stack>
            ) : null}
          </Grid>
          {footer.columns.map((column) => (
            <Grid key={column.title} size={{ xs: 6, sm: 4, md: 'grow' }}>
              <AppText variant="subtitle2" component="h2" sx={{ mb: 1.5 }}>
                {column.title}
              </AppText>
              <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0 }}>
                {visibleLinks(column.links, isAuthenticated).map((link) => (
                  <li key={link.to}>
                    <AppLink to={link.to} variant="body2" color="text.secondary">
                      {link.label}
                    </AppLink>
                  </li>
                ))}
              </Stack>
            </Grid>
          ))}
        </Grid>
        <Divider sx={{ my: 3 }} />
        <AppText variant="caption" color="text.secondary">
          © {YEAR} {config.brand.name}. All rights reserved.
        </AppText>
      </Container>
    </Box>
  )
}
