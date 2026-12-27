export type JobSector = 'govt' | 'private'

export type JobPosting = {
  id: string
  slug: string
  title: string
  organization: string
  sector: JobSector
  category: string
  jobType: string
  workMode: string
  location: string
  batches: string[]
  qualification: string
  experience: string
  salaryText: string
  vacancies: number | null
  applyUrl: string
  summary: string
  description: string
  tags: string[]
  relatedCourseSlug: string | null
  postedAt: string
  deadlineAt: string
  isFeatured: boolean
  status: 'draft' | 'published'
  createdAt: string
  updatedAt: string
}

export type JobSort = 'deadline' | 'latest' | 'featured'

export type JobFilters = {
  q: string
  sector: '' | JobSector
  sort: JobSort
  batch: string
  qualification: string
  jobType: string
  workMode: string
  category: string
  hideExpired: boolean
}
