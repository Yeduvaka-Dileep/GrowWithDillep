import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import { InputAdornment, TextField, type TextFieldProps } from '@mui/material'
import { useState } from 'react'

import { AppIconButton } from './AppIconButton'

export type AppPasswordFieldProps = Omit<TextFieldProps, 'type' | 'select' | 'multiline'>

/**
 * Password input with an eye button that shows or hides what was typed. It starts hidden, and the
 * browser's password manager keeps working. Use `FormPasswordField` inside react-hook-form forms.
 */
export function AppPasswordField({ slotProps, disabled, ...rest }: AppPasswordFieldProps) {
  const [isVisible, setVisible] = useState(false)
  return (
    <TextField
      {...rest}
      disabled={disabled}
      type={isVisible ? 'text' : 'password'}
      slotProps={{
        ...slotProps,
        input: {
          ...slotProps?.input,
          endAdornment: (
            <InputAdornment position="end">
              <AppIconButton
                edge="end"
                aria-label={isVisible ? 'Hide password' : 'Show password'}
                aria-pressed={isVisible}
                disabled={disabled}
                onClick={() => setVisible((visible) => !visible)}
                // Keeps the cursor (and the phone keyboard) in the field.
                onMouseDown={(event) => event.preventDefault()}
              >
                {isVisible ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </AppIconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  )
}
