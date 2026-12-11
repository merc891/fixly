import { useId, type ComponentProps, type ReactNode } from 'react'

import { Chevron } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Field } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { linkColorClasses } from '@/components/ui/link'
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
  label: string
  labelAction?: ReactNode
  icon?: ReactNode
  options: readonly string[]
  fullWidth?: boolean
  hideLabel?: boolean
  placeholder?: string
} & (
  | { multiple?: false; value: string; onValueChange: (value: string) => void }
  | { multiple: true; value: readonly string[]; onValueChange: (value: string[]) => void }
)

export function DropdownMenuSelect(props: DropdownMenuSelectProps) {
  const { label, labelAction, icon, options, fullWidth, hideLabel, placeholder = 'Выберите вариант' } = props
  const id = useId()
  const displayValue = props.multiple
    ? (props.value.length > 1 ? `Выбрано: ${props.value.length}` : props.value[0])
    : props.value

  return (
    <Field className="gap-(--space-4)">
      <div className={cn("flex items-center gap-(--space-4)", hideLabel && "sr-only")}>
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <DropdownMenu>
        <DropdownMenuFieldTrigger id={id} icon={icon} fullWidth={fullWidth}
          aria-label={displayValue ? `${label}: ${displayValue}` : label}>
          {displayValue || <span className="text-(--text-caption)">{placeholder}</span>}
        </DropdownMenuFieldTrigger>
        <DropdownMenuContent className={cn("menu-surface dropdown-select-menu", fullWidth && "dropdown-select-menu-full")} sideOffset={8}>
          {props.multiple ? (
            <DropdownMenuGroup aria-label={label}>
              {options.map((option) => (
                <DropdownMenuCheckboxItem key={option} label={option} checked={props.value.includes(option)}
                  onCheckedChange={(checked) => props.onValueChange(checked
                    ? [...props.value, option]
                    : props.value.filter((value) => value !== option))}>
                  {option}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuGroup>
          ) : (
            <DropdownMenuRadioGroup aria-label={label} value={props.value} onValueChange={props.onValueChange}>
              {options.map((option) => (
                <DropdownMenuRadioItem key={option} label={option} value={option} closeOnClick>
                  {option}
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
