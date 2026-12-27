export type BlogPost = {
  id: string
  slug: string
  title: string
  excerpt: string
  content?: string
  category: string
  tags: string[]
  authorName: string
  readingMinutes: number
  coverImageUrl: string | null
  relatedCourseSlug: string | null
  relatedJobSector: 'govt' | 'private' | null
  isFeatured: boolean
  status: 'draft' | 'published'
  views: number
  publishedAt: string
  createdAt: string
  updatedAt: string
}
