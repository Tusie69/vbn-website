'use client'

import { TextField, useFormFields } from '@payloadcms/ui'
import type { TextFieldClientComponent } from 'payload'

export const LOCKED_MESSAGE =
  'Đường dẫn này đã được công bố nên không thể thay đổi. Muốn đổi, cần tạo chuyển hướng 301 sang đường dẫn mới (mục Chuyển hướng).'

export const SlugField: TextFieldClientComponent = (props) => {
  const locked = useFormFields(([fields]) => fields.slugLocked?.value === true)
  const field = locked
    ? { ...props.field, admin: { ...props.field.admin, description: LOCKED_MESSAGE } }
    : props.field
  return <TextField {...props} field={field} readOnly={locked} />
}
