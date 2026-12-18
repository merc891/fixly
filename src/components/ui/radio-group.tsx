import { useId, type ReactNode } from 'react'
import { Radio as RadioPrimitive } from '@base-ui/react/radio'
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group'

import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export function RadioGroup<Value>({ className, variant, ...props }: RadioGroupPrimitive.Props<Value> & { variant?: 'cards' | 'filled-cards' | 'white-cards' }) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      data-variant={variant}
      className={cn('grid w-full gap-(--space-4)', className)}
      {...props}
    />
  )
}

type RadioGroupItemProps<Value> = RadioPrimitive.Root.Props<Value> & { variant?: 'white' }

export function RadioGroupItem<Value>({ variant, ...props }: RadioGroupItemProps<Value>) {
  return <RadioPrimitive.Root data-slot="radio-group-item" data-variant={variant} {...props} />
}

export function RadioGroupOption<Value>({ children, description, badges, action, ...props }: RadioGroupItemProps<Value> & {
  children: ReactNode; description?: string; badges?: ReactNode; action?: ReactNode
}) {
  const generatedId = useId()
  const id = props.id ?? generatedId
  const titleId = id + '-title'
  const descriptionId = id + '-description'
  const hasDetails = Boolean(description || badges)
  return (
    <div data-slot="radio-group-option" data-variant={hasDetails ? 'with-description' : undefined}>
      <RadioGroupItem
        aria-labelledby={hasDetails && !props['aria-label'] ? titleId : undefined}
        {...props}
        aria-describedby={cn(hasDetails && descriptionId, props['aria-describedby']) || undefined}
        id={id}
      />
      <Label htmlFor={id}>
        {hasDetails ? (
          <>
            <span id={titleId} data-slot="radio-group-option-title">{children}</span>
            <span id={descriptionId} className={badges ? undefined : "supporting-text"} data-slot={badges ? "radio-group-option-badges" : undefined}>{badges ?? description}</span>
          </>
        ) : children}
      </Label>
      {action && <span data-slot="radio-group-option-action">{action}</span>}
    </div>
  )
}
