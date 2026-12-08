import { useState, type ComponentProps } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'

export function parseDateInput(value: string) {
  if (!/^\d{2}\.\d{2}\.\d{4}$/.test(value)) return undefined
  const [day, month, year] = value.split('.').map(Number)
  const date = new Date(2000, 0, 1)
  date.setFullYear(year, month - 1, day)
  if (year > 0 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) return date
}

export function DateInput({ defaultValue, readOnly, disabled, placeholder = 'ДД.ММ.ГГГГ', minDate, maxDate, onDateChange, ...props }: ComponentProps<typeof Input> & { onDateChange?: () => void; minDate?: Date; maxDate?: Date }) {
  const [value, setValue] = useState(String(defaultValue ?? ''))
  const [open, setOpen] = useState(false)

  return (
    <div className="date-input">
      <Input {...props} type="text" inputMode="numeric" placeholder={placeholder} readOnly={readOnly} disabled={disabled}
        value={value}
        onChange={(event) => {
          const digits = event.currentTarget.value.replace(/\D/g, '').slice(0, 8)
          setValue([digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.'))
          onDateChange?.()
        }}
      />
      {readOnly ? <span className="date-input-icon"><FixlyIcon name="calendar" /></span> : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={<Button type="button" variant="ghost" size="icon-sm" className="date-input-trigger" disabled={disabled} />}
            aria-label={props['aria-label'] ? `Открыть календарь: ${props['aria-label']}` : 'Открыть календарь'}
          >
            <FixlyIcon name="calendar" />
          </PopoverTrigger>
          <PopoverContent className="calendar-popover" align="end" initialFocus={false}>
            <PopoverTitle className="sr-only">Выбор даты</PopoverTitle>
            <Calendar selected={parseDateInput(value)} minDate={minDate} maxDate={maxDate} onSelect={(date) => {
              if (!date) return
              setValue([String(date.getDate()).padStart(2, '0'), String(date.getMonth() + 1).padStart(2, '0'), String(date.getFullYear()).padStart(4, '0')].join('.'))
              onDateChange?.()
              setOpen(false)
            }} />
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}
