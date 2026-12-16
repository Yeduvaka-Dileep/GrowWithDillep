/** Public API of the prompts feature (Prompt studio). */
export { useAllPrompts, usePromptCategories } from './hooks/usePrompts'
export { promptsRoutes } from './routes'
export { selectPromptCategories, selectPrompts } from './store/promptsSlice'
export type { AiTool, Prompt, PromptCategory, PromptFormat, PromptStatus } from './types'
export {
  AI_TOOL_LABEL,
  categoryIdFor,
  PROMPT_FORMAT_LABEL,
  promptProblem,
  promptVariables,
} from './utils'
