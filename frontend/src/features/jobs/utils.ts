import type { JobFilters, JobPosting } from './types'

export const DEFAULT_JOB_FILTERS: JobFilters = {
  q: '',
  sector: '',
  sort: 'deadline',
  batch: '',
  qualification: '',
  jobType: '',
  workMode: '',
  category: '',
  hideExpired: true,
}

export function daysLeft(deadlineIso: string, nowMs = Date.now()): number {
  const diff = new Date(deadlineIso).getTime() - nowMs
  return Math.ceil(diff / 86_400_000)
}

export function deadlineBadge(
  deadlineIso: string,
  nowMs = Date.now(),
): { label: string; color: 'error' | 'warning' | 'success' | 'default' } {
  const left = daysLeft(deadlineIso, nowMs)
  if (left < 0) return { label: 'Closed', color: 'default' }
  if (left === 0) return { label: 'Closes today', color: 'error' }
  if (left <= 3) return { label: `${left}d left`, color: 'error' }
  if (left <= 7) return { label: `${left}d left`, color: 'warning' }
  return { label: `${left}d left`, color: 'success' }
}

export function uniqueValues(jobs: readonly JobPosting[], pick: (j: JobPosting) => string[]): string[] {
  const set = new Set<string>()
  for (const job of jobs) {
    for (const val of pick(job)) {
      if (val) set.add(val)
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b))
}

export function filterJobs(
  jobs: readonly JobPosting[],
  filters: JobFilters,
  nowMs = Date.now(),
): JobPosting[] {
  const q = filters.q.trim().toLowerCase()
  const list = jobs.filter((job) => {
    if (filters.hideExpired && new Date(job.deadlineAt).getTime() < nowMs) return false
    if (filters.sector && job.sector !== filters.sector) return false
    if (filters.batch && !job.batches.includes(filters.batch)) return false
    if (filters.qualification && job.qualification !== filters.qualification) return false
    if (filters.jobType && job.jobType !== filters.jobType) return false
    if (filters.workMode && job.workMode !== filters.workMode) return false
    if (filters.category && job.category !== filters.category) return false
    if (q) {
      const hay = [
        job.title,
        job.organization,
        job.category,
        job.location,
        job.qualification,
        job.summary,
        ...job.batches,
        ...job.tags,
      ]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  return [...list].sort((a, b) => {
    if (filters.sort === 'latest') {
      return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
    }
    if (filters.sort === 'featured') {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1
      return new Date(a.deadlineAt).getTime() - new Date(b.deadlineAt).getTime()
    }
    // default: deadline (soonest active deadline first)
    return new Date(a.deadlineAt).getTime() - new Date(b.deadlineAt).getTime()
  })
}
