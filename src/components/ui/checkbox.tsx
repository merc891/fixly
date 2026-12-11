import { useId, type ComponentProps, type ReactNode } from 'react'
import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox'

import { CheckIcon } from '@/components/fixly-icon'
import { Label } from '@/components/ui/label'

export function Checkbox({ variant, ...props }: CheckboxPrimitive.Root.Props & { variant?: 'white' }) {
  return (
    <CheckboxPrimitive.Root data-slot="checkbox" data-variant={variant} {...props}>
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator">
        <CheckIcon />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export function CheckboxMark({ checked }: { checked: boolean }) {
  return (
    <span aria-hidden="true" data-slot="checkbox" data-checked={checked || undefined} data-unchecked={!checked || undefined}>
      {checked && <span data-slot="checkbox-indicator"><CheckIcon /></span>}
    </span>
  )
}

export function CheckboxOption({ children, id, ...props }: ComponentProps<typeof Checkbox> & { children: ReactNode }) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <div data-slot="checkbox-option" className="flex items-center gap-(--space-8)">
      <Checkbox variant="white" {...props} id={inputId} />
      <Label htmlFor={inputId}>{children}</Label>
    </div>
  )
}
