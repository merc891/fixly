import { DayPicker, type PropsSingle } from 'react-day-picker'
import { ru } from 'react-day-picker/locale'

import { FixlyIcon } from '@/components/fixly-icon'

const firstDate = new Date('0001-01-01T00:00:00')
const lastDate = new Date(9999, 11, 31)

export function Calendar({ selected, onSelect, minDate = firstDate, maxDate = lastDate }: Pick<PropsSingle, 'selected' | 'onSelect'> & {
  minDate?: Date
  maxDate?: Date
}) {
  return (
    <DayPicker
      mode="single"
      locale={ru}
      selected={selected}
      onSelect={onSelect}
      defaultMonth={selected}
      autoFocus
      showOutsideDays
      startMonth={minDate}
      endMonth={maxDate}
      disabled={{ before: minDate, after: maxDate }}
      className="calendar"
      classNames={{
        nav: 'calendar-nav',
        button_previous: 'calendar-arrow',
        button_next: 'calendar-arrow',
        month_caption: 'calendar-caption',
        month_grid: 'calendar-grid',
        weekday: 'calendar-weekday',
        day_button: 'calendar-day',
      }}
      components={{
        Chevron: ({ orientation }) => <FixlyIcon name={orientation === 'left' ? 'chevronLeft' : 'chevronRight'} size="large" />,
      }}
    />
  )
}
