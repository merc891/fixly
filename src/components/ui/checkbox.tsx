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

export function CheckboxOption({ children, description, appearance, id, ...props }: ComponentProps<typeof Checkbox> & {
  children: ReactNode
  appearance?: 'white-card'
  description?: string
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const titleId = inputId + '-title'
  const descriptionId = inputId + '-description'
  return (
    <div data-slot="checkbox-option" data-appearance={appearance} data-variant={description ? 'with-description' : undefined} className="flex items-center gap-(--space-8)">
      <Checkbox variant={appearance === 'white-card' ? undefined : 'white'}
        aria-labelledby={description && !props['aria-label'] ? titleId : undefined}
        {...props}
        aria-describedby={[description && descriptionId, props['aria-describedby']].filter(Boolean).join(' ') || undefined}
        id={inputId} />
      <Label htmlFor={inputId}>{description ? <>
        <span id={titleId} data-slot="checkbox-option-title">{children}</span>
        <span id={descriptionId} className="supporting-text">{description}</span>
      </> : children}</Label>
    </div>
  )
}
