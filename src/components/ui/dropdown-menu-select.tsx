import { useId, type ComponentProps, type ReactNode } from 'react'

import { Chevron } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Field } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { linkColorClasses } from '@/components/ui/link'
import { formatCount, type CountForms } from '@/lib/number-format'
import { cn } from '@/lib/utils'

type DropdownMenuFieldTriggerProps = Omit<ComponentProps<typeof DropdownMenuTrigger>, 'render'> & {
  icon?: ReactNode
  fullWidth?: boolean
}

export function DropdownMenuFieldTrigger({ icon, fullWidth, className, children, ...props }: DropdownMenuFieldTriggerProps) {
  return (
    <DropdownMenuTrigger {...props} render={<Button variant="ghost"
      className={cn("dropdown-select-trigger", fullWidth && "dropdown-select-trigger-full", className)} />}>
      {icon && <span data-slot="dropdown-field-icon" aria-hidden="true">{icon}</span>}
      <span>{children}</span>
      <Chevron direction="down" data-menu-chevron="" />
    </DropdownMenuTrigger>
  )
}

type DropdownMenuSelectProps = {
  id?: string
  label: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  labelAction?: ReactNode
  icon?: ReactNode
  options: readonly (string | { value: string; label: string; description?: string; disabled?: boolean })[]
  disabled?: boolean
  fullWidth?: boolean
  hideLabel?: boolean
  placeholder?: string
} & (
  | { multiple?: false; value: string; onValueChange: (value: string) => void }
  | { multiple: true; value: readonly string[]; onValueChange: (value: string[]) => void; countForms: CountForms; countSingle?: boolean; allLabel?: string }
)

function DropdownOptionText({ label, description }: { label: string; description?: string }) {
  return (
    <span className="grid min-w-0 gap-(--space-0)">
      <span className="truncate">{label}</span>
      {description && <small className="truncate text-muted-foreground [font:var(--type-12)]">{description}</small>}
    </span>
  )
}

export function DropdownMenuSelect(props: DropdownMenuSelectProps) {
  const { label, labelAction, icon, options, disabled, fullWidth, hideLabel, placeholder = 'Выберите вариант' } = props
  const generatedId = useId()
  const id = props.id ?? generatedId
  const items = options.map((option) => typeof option === 'string' ? { value: option, label: option } : option)
  const selectedValue = props.multiple ? props.value[0] : props.value
  const description = !props.multiple && items.find(item => item.value === selectedValue)?.description
  const allLabel = props.multiple && props.allLabel &&
    (props.value.length === 0 || items.every(({ value }) => props.value.includes(value))) ? props.allLabel : undefined
  const displayValue = allLabel ?? (props.multiple && (props.value.length > 1 || (props.countSingle && props.value.length === 1))
    ? formatCount(props.value.length, props.countForms)
    : items.find(({ value }) => value === selectedValue)?.label ?? selectedValue)

  return (
    <Field className="gap-(--space-4)" data-invalid={props['aria-invalid'] || undefined}>
      <div className={cn(hideLabel && "sr-only")}>
        <Label htmlFor={id} hint={labelAction}>{label}</Label>
      </div>
      <DropdownMenu>
        <DropdownMenuFieldTrigger id={id} icon={icon} fullWidth={fullWidth} disabled={disabled}
          aria-invalid={props['aria-invalid'] || undefined} aria-describedby={props['aria-describedby']}
          aria-label={displayValue ? `${label}: ${displayValue}` : label}>
          {displayValue || <span className="text-(--text-caption)">{placeholder}</span>}
          {description && <span className="ms-(--space-8) text-muted-foreground [font:var(--type-12)]">{description}</span>}
        </DropdownMenuFieldTrigger>
        <DropdownMenuContent className="menu-surface dropdown-select-menu" sideOffset={8}
          collisionAvoidance={{ side: 'flip', align: 'shift', fallbackAxisSide: 'none' }}>
          {props.multiple ? (
            <DropdownMenuGroup aria-label={label}>
              {items.map(({ value, label, description, disabled }) => (
                <DropdownMenuCheckboxItem key={value} disabled={disabled} label={label} checked={props.value.includes(value)}
                  data-with-description={description ? '' : undefined}
                  onCheckedChange={(checked) => props.onValueChange(checked
                    ? [...props.value, value]
                    : props.value.filter((selected) => selected !== value))}>
                  <DropdownOptionText label={label} description={description} />
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          ) : (
            <DropdownMenuRadioGroup aria-label={label} value={props.value} onValueChange={props.onValueChange}>
              {items.map(({ value, label, description, disabled }) => (
                <DropdownMenuRadioItem key={value} disabled={disabled} label={label} value={value} closeOnClick
                  data-with-description={description ? '' : undefined}>
                  <DropdownOptionText label={label} description={description} />
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          )}
          {props.multiple && props.value.length > 0 && (
            <DropdownMenuItem className={linkColorClasses} onClick={() => props.onValueChange([])}>
              Сбросить
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </Field>
  )
}
