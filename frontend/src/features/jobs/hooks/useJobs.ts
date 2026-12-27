import { useQuery } from '@tanstack/react-query'

import { api } from '@/api/http'

import type { JobPosting } from '../types'

export const jobKeys = {
  all: ['jobs'] as const,
  detail: (slug: string) => ['jobs', slug] as const,
}

export function useJobs() {
  return useQuery({
    queryKey: jobKeys.all,
    queryFn: () => api.get<JobPosting[]>('/jobs'),
    staleTime: 60_000,
  })
}

export function useJob(slug: string) {
  return useQuery({
    queryKey: jobKeys.detail(slug),
    queryFn: () => api.get<JobPosting>(`/jobs/${slug}`),
    enabled: Boolean(slug),
    staleTime: 60_000,
  })
}
