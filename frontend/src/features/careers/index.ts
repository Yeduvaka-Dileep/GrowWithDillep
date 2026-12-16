/** Public API of the careers feature (the exam calendar). */
export { useExamReminders, useExams } from './hooks/useCareers'
export { careersRoutes } from './routes'
export { selectReminders } from './store/careersSlice'
export type { Exam, ExamPhase } from './types'
export { daysLeft, EXAM_PHASE_LABEL, examPhase, nextExamDate, sortExams } from './utils'
