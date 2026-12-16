import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'

import { AppButton, notify } from '@/components/ui'
import { useAuth } from '@/features/auth'
import { downloadXlsx, type XlsxSheet } from '@/lib/xlsx'

import { exportName } from '../../exports'

export type ExportExcelButtonProps = {
  /** File name without date or extension, e.g. "orders". */
  name: string
  /** Built on click, from what the screen shows (filters applied). */
  sheets: () => XlsxSheet[]
  disabled?: boolean
}

/** "Export to Excel" for reports and stats. Shown to the admin and co-admins (`reports.export`). */
export function ExportExcelButton({ name, sheets, disabled }: ExportExcelButtonProps) {
  const { can } = useAuth()
  if (!can('reports.export')) return null
  return (
    <AppButton
      variant="outlined"
      startIcon={<FileDownloadOutlinedIcon />}
      disabled={disabled}
      onClick={() => {
        downloadXlsx(exportName(name), sheets())
        notify.success('Excel file downloaded.')
      }}
    >
      Export to Excel
    </AppButton>
  )
}
