import { useQuery } from '@tanstack/react-query'

import { api } from '@/api/http'

import type { BlogPost } from '../types'

export const blogKeys = {
  all: ['blog'] as const,
  detail: (slug: string) => ['blog', slug] as const,
}

export function useBlogPosts() {
  return useQuery({
    queryKey: blogKeys.all,
    queryFn: () => api.get<BlogPost[]>('/blog'),
    staleTime: 60_000,
  })
}

export function useBlogPost(slug: string) {
  return useQuery({
    queryKey: blogKeys.detail(slug),
    queryFn: () => api.get<BlogPost>(`/blog/${slug}`),
    enabled: Boolean(slug),
    staleTime: 60_000,
  })
}
