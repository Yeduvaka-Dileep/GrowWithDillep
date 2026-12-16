/** Test fixture (same data as backend/app/seed/data). */
import type { PromptCategory } from '@/features/prompts/types'

export const MOCK_PROMPT_CATEGORIES: PromptCategory[] = [
  {
    id: 'pc_study',
    name: 'Study & exams',
    emoji: '📚',
  },
  {
    id: 'pc_career',
    name: 'Career & interviews',
    emoji: '💼',
  },
  {
    id: 'pc_writing',
    name: 'Writing',
    emoji: '✍️',
  },
  {
    id: 'pc_coding',
    name: 'Coding',
    emoji: '💻',
  },
  {
    id: 'pc_productivity',
    name: 'Productivity',
    emoji: '⏱️',
  },
  {
    id: 'pc_images',
    name: 'Image generation',
    emoji: '🎨',
  },
]
