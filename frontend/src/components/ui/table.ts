/**
 * Data table (table on desktop, cards on phones). A separate entry point from '@/components/ui' so
 * MUI's Table components are downloaded only by pages that show tables (mostly the admin area).
 */
export {
  AppDataTable,
  type AppDataColumn,
  type AppDataSelection,
  type AppDataTableProps,
} from './AppDataTable'
