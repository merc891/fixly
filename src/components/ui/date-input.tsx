import { Popover } from '@base-ui/react/popover'
import { useState, type ComponentProps } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'

const dayAndMonth = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })
const monthNames = Array.from({ length: 12 }, (_, index) =>
  dayAndMonth.formatToParts(new Date(2000, index, 1)).find(({ type }) => type === 'month')?.value,
)

export function parseDateInput(value: string) {
  const text = value.trim().toLowerCase()
  const numeric = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text)
  const words = /^(\d{1,2})\s+([а-яё]+)\s+(\d{4})$/.exec(text)
  const parts = numeric ?? words
  if (!parts) return undefined
  const day = Number(parts[1])
  const month = words ? monthNames.indexOf(parts[2]) + 1 : Number(parts[2])
  const year = Number(parts[3])
  const date = new Date(2000, 0, 1)
  date.setFullYear(year, month - 1, day)
  if (year > 0 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) return date
}

export function dateInputToISO(date: Date) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatInputDate(date: Date) {
  return `${dayAndMonth.format(date)} ${String(date.getFullYear()).padStart(4, '0')}`
}

export function DateInput({ defaultValue, readOnly, disabled, placeholder = 'День месяц год', minDate, maxDate, onDateChange, onBlur, ...props }: ComponentProps<'input'> & { onDateChange?: (date: Date | undefined) => void; minDate?: Date; maxDate?: Date }) {
  const [value, setValue] = useState(() => {
    const text = String(defaultValue ?? '')
    const date = parseDateInput(text)
    return date ? formatInputDate(date) : text
  })
  const [open, setOpen] = useState(false)

  return (
    <div className="date-input">
      <Input {...props} type="text" placeholder={placeholder} readOnly={readOnly} disabled={disabled}
        value={value}
        onBlur={(event) => {
          const date = parseDateInput(event.currentTarget.value)
          if (date) setValue(formatInputDate(date))
          onBlur?.(event)
        }}
        onChange={(event) => {
          const text = event.currentTarget.value
          const digits = text.replace(/\D/g, '').slice(0, 8)
          const next = /^[\d.]*$/.test(text) ? [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.') : text
          setValue(next)
          onDateChange?.(parseDateInput(next))
        }}
      />
      {readOnly ? <span className="date-input-icon"><FixlyIcon name="calendar" /></span> : (
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger
            render={<Button type="button" variant="ghost" size="icon-sm" className="date-input-trigger" disabled={disabled} />}
            aria-label={props['aria-label'] ? `Открыть календарь: ${props['aria-label']}` : 'Открыть календарь'}
          >
            <FixlyIcon name="calendar" />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner align="end" sideOffset={4} className="isolate z-50">
              <Popover.Popup
                className="calendar-popover w-72 max-w-[calc(100vw_-_2rem)] origin-(--transform-origin) rounded-xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/5 outline-hidden duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
                initialFocus={false}
              >
                <Popover.Title className="sr-only">Выбор даты</Popover.Title>
                <Calendar selected={parseDateInput(value)} minDate={minDate} maxDate={maxDate} onSelect={(date) => {
                  if (!date) return
                  setValue(formatInputDate(date))
                  onDateChange?.(date)
                  setOpen(false)
                }} />
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      )}
    </div>
  )
}
