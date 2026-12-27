import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined'
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined'
import BusinessCenterOutlinedIcon from '@mui/icons-material/BusinessCenterOutlined'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined'
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined'
import dayjs from 'dayjs'

import {
  AppButton,
  AppCard,
  AppChip,
  AppText,
  Box,
  CardActions,
  CardContent,
  Divider,
  Stack,
  alpha,
} from '@/components/ui'

import type { JobPosting } from '../types'
import { deadlineBadge } from '../utils'

export type JobCardProps = {
  job: JobPosting
  nowMs?: number
}

export function JobCard({ job, nowMs }: JobCardProps) {
  const badge = deadlineBadge(job.deadlineAt, nowMs)
  const isGovt = job.sector === 'govt'

  return (
    <AppCard
      variant="outlined"
      sx={(theme) => ({
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderColor: job.isFeatured ? alpha(theme.palette.primary.main, 0.45) : 'divider',
        transition: 'transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          borderColor: 'primary.main',
          boxShadow: theme.shadows[4],
        },
      })}
    >
      <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
          <AppChip
            size="small"
            icon={isGovt ? <AccountBalanceOutlinedIcon /> : <BusinessCenterOutlinedIcon />}
            label={isGovt ? 'Government' : 'Private'}
            color={isGovt ? 'primary' : 'secondary'}
            variant="filled"
          />
          <AppChip size="small" label={job.category} variant="outlined" />
          <Box sx={{ flexGrow: 1 }} />
          <AppChip
            size="small"
            icon={<AccessTimeOutlinedIcon />}
            label={badge.label}
            color={badge.color}
            variant="outlined"
          />
        </Stack>

        <Box>
          <AppText variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.35 }}>
            {job.title}
          </AppText>
          <AppText variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.25 }}>
            {job.organization}
          </AppText>
        </Box>

        <AppText variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
          {job.summary}
        </AppText>

        <Stack spacing={0.75} sx={{ mt: 'auto', pt: 0.5 }}>
          <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              <LocationOnOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <AppText variant="caption" color="text.secondary">
                {job.location} · {job.workMode}
              </AppText>
            </Stack>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              <SchoolOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <AppText variant="caption" color="text.secondary">
                {job.qualification}
              </AppText>
            </Stack>
          </Stack>

          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
            {job.batches.slice(0, 4).map((b) => (
              <AppChip key={b} size="small" label={`Batch ${b}`} variant="outlined" />
            ))}
            {job.salaryText ? (
              <AppChip size="small" label={job.salaryText} color="success" variant="outlined" />
            ) : null}
          </Stack>
        </Stack>
      </CardContent>

      <Divider />
      <CardActions sx={{ px: 2, py: 1.25, justifyContent: 'space-between', gap: 1 }}>
        <AppText variant="caption" color="text.secondary">
          Last date: {dayjs(job.deadlineAt).format('DD MMM YYYY')}
        </AppText>
        <Stack direction="row" spacing={1}>
          <AppButton size="small" variant="text" to={`/jobs/${job.slug}`}>
            Details
          </AppButton>
          <AppButton
            size="small"
            variant="contained"
            onClick={() => window.open(job.applyUrl, '_blank', 'noopener,noreferrer')}
            endIcon={<OpenInNewOutlinedIcon fontSize="small" />}
          >
            Apply
          </AppButton>
        </Stack>
      </CardActions>
    </AppCard>
  )
}
