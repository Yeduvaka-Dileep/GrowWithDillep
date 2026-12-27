import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined'
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined'
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined'
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined'
import dayjs from 'dayjs'
import { useParams } from 'react-router'

import { PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer } from '@/components/layout'
import {
  AppButton,
  AppChip,
  AppHeading,
  AppPaper,
  AppText,
  Box,
  Divider,
  Grid,
  Stack,
} from '@/components/ui'
import { useDocumentTitle, usePageMeta } from '@/hooks'
import { copyToClipboard } from '@/lib/clipboard'

import { useJob } from '../hooks/useJobs'
import { deadlineBadge } from '../utils'

export function JobDetailPage() {
  const { slug = '' } = useParams()
  const query = useJob(slug)
  const job = query.data

  useDocumentTitle(job ? `${job.title} — ${job.organization}` : 'Job Notification')
  usePageMeta(job ? `${job.title} at ${job.organization}` : 'Job Notification', {
    description: job?.summary,
    canonicalPath: job ? `/jobs/${job.slug}` : undefined,
    jsonLd: job
      ? {
          '@context': 'https://schema.org',
          '@type': 'JobPosting',
          title: job.title,
          description: job.description || job.summary,
          datePosted: job.postedAt,
          validThrough: job.deadlineAt,
          employmentType: job.jobType.toUpperCase(),
          hiringOrganization: {
            '@type': 'Organization',
            name: job.organization,
          },
          jobLocation: {
            '@type': 'Place',
            address: { '@type': 'PostalAddress', addressLocality: job.location, addressCountry: 'IN' },
          },
        }
      : null,
  })

  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''

  return (
    <PageContainer maxWidth="md">
      <Box sx={{ mb: 2 }}>
        <AppButton variant="text" startIcon={<ArrowBackOutlinedIcon />} to="/jobs">
          Back to all jobs
        </AppButton>
      </Box>

      <QueryView query={query} loading={<PageSkeleton variant="detail" />}>
        {(item) => {
          const badge = deadlineBadge(item.deadlineAt)
          return (
            <Stack spacing={3}>
              <AppPaper variant="outlined" sx={{ p: { xs: 2.5, md: 3.5 } }}>
                <Stack spacing={2}>
                  <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                    <AppChip
                      label={item.sector === 'govt' ? 'Government Job' : 'Private Job'}
                      color={item.sector === 'govt' ? 'primary' : 'secondary'}
                    />
                    <AppChip label={item.category} variant="outlined" />
                    <AppChip label={badge.label} color={badge.color} variant="outlined" />
                  </Stack>

                  <Box>
                    <AppHeading level={1} look="h4">
                      {item.title}
                    </AppHeading>
                    <AppText variant="subtitle1" color="text.secondary" sx={{ mt: 0.5 }}>
                      {item.organization} · {item.location} ({item.workMode})
                    </AppText>
                  </Box>

                  <Grid container spacing={2} sx={{ pt: 1 }}>
                    <Grid size={{ xs: 6, sm: 3 }}>
                      <AppText variant="caption" color="text.secondary">
                        Qualification
                      </AppText>
                      <AppText variant="body2" sx={{ fontWeight: 600 }}>
                        {item.qualification}
                      </AppText>
                    </Grid>
                    <Grid size={{ xs: 6, sm: 3 }}>
                      <AppText variant="caption" color="text.secondary">
                        Experience
                      </AppText>
                      <AppText variant="body2" sx={{ fontWeight: 600 }}>
                        {item.experience}
                      </AppText>
                    </Grid>
                    <Grid size={{ xs: 6, sm: 3 }}>
                      <AppText variant="caption" color="text.secondary">
                        Salary / Package
                      </AppText>
                      <AppText variant="body2" sx={{ fontWeight: 600 }}>
                        {item.salaryText || 'As per norms'}
                      </AppText>
                    </Grid>
                    <Grid size={{ xs: 6, sm: 3 }}>
                      <AppText variant="caption" color="text.secondary">
                        Last Date
                      </AppText>
                      <AppText variant="body2" sx={{ fontWeight: 600 }}>
                        {dayjs(item.deadlineAt).format('DD MMM YYYY')}
                      </AppText>
                    </Grid>
                  </Grid>

                  <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                    {item.batches.map((b) => (
                      <AppChip key={b} size="small" label={`Batch ${b}`} variant="outlined" />
                    ))}
                    {item.vacancies ? (
                      <AppChip size="small" label={`${item.vacancies} Vacancies`} color="info" variant="outlined" />
                    ) : null}
                  </Stack>

                  <Divider />

                  <AppText variant="body1" sx={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
                    {item.description || item.summary}
                  </AppText>

                  <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1, pt: 1 }}>
                    <AppButton
                      variant="contained"
                      size="large"
                      onClick={() => window.open(item.applyUrl, '_blank', 'noopener,noreferrer')}
                      endIcon={<OpenInNewOutlinedIcon />}
                    >
                      Apply on Official Portal
                    </AppButton>
                    {item.relatedCourseSlug ? (
                      <AppButton variant="outlined" size="large" to={`/courses/${item.relatedCourseSlug}`}>
                        Prepare with Recommended Course
                      </AppButton>
                    ) : null}
                    <AppButton
                      variant="text"
                      startIcon={<ContentCopyOutlinedIcon />}
                      onClick={() => void copyToClipboard(shareUrl, 'Job link copied!')}
                    >
                      Copy Link
                    </AppButton>
                    <AppButton
                      variant="text"
                      startIcon={<ShareOutlinedIcon />}
                      onClick={() =>
                        window.open(
                          `https://wa.me/?text=${encodeURIComponent(`${item.title} (${item.organization}) - ${shareUrl}`)}`,
                          '_blank',
                          'noopener,noreferrer',
                        )
                      }
                    >
                      Share on WhatsApp
                    </AppButton>
                  </Stack>
                </Stack>
              </AppPaper>
            </Stack>
          )
        }}
      </QueryView>
    </PageContainer>
  )
}
