import AddIcon from '@mui/icons-material/Add'
import { useFieldArray, type Control } from 'react-hook-form'

import { AppButton, AppText, Stack } from '@/components/ui'

import { newModule, type CourseFormValues } from './courseSchema'
import { ModuleEditor } from './ModuleEditor'

export type CurriculumEditorProps = { control: Control<CourseFormValues> }

/** Modules → lessons, each lesson with its uploaded file. Order here is the order learners see. */
export function CurriculumEditor({ control }: CurriculumEditorProps) {
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'modules',
    keyName: 'key',
  })
  return (
    <Stack spacing={3}>
      {fields.length === 0 ? (
        <AppText color="text.secondary">Add a module to start building the curriculum.</AppText>
      ) : (
        fields.map((field, index) => (
          <ModuleEditor
            key={field.key}
            control={control}
            index={index}
            count={fields.length}
            onRemove={() => remove(index)}
            onMove={(to) => move(index, to)}
          />
        ))
      )}
      <div>
        <AppButton variant="outlined" startIcon={<AddIcon />} onClick={() => append(newModule())}>
          Add module
        </AppButton>
      </div>
    </Stack>
  )
}
