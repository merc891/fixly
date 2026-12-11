import { useId, type ReactNode } from 'react'
import { Radio as RadioPrimitive } from '@base-ui/react/radio'
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group'

import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export function RadioGroup<Value>({ className, variant, ...props }: RadioGroupPrimitive.Props<Value> & { variant?: 'cards' | 'filled-cards' }) {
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

export function RadioGroupOption<Value>({ children, ...props }: RadioGroupItemProps<Value> & { children: ReactNode }) {
  const id = useId()
  return (
    <div data-slot="radio-group-option">
      <RadioGroupItem {...props} id={props.id ?? id} />
      <Label htmlFor={props.id ?? id}>{children}</Label>
    </div>
  )
}
