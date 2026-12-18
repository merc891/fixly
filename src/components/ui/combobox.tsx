import { Combobox as Primitive } from '@base-ui/react/combobox'
import type { ComponentProps } from 'react'

import { CheckIcon, Chevron } from '@/components/fixly-icon'
import { CheckboxMark } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { linkColorClasses } from '@/components/ui/link'
import { MenuScrollArea } from '@/components/ui/scroll-area'
import { formatCount, type CountForms } from '@/lib/number-format'
import { cn } from '@/lib/utils'

const Combobox = Primitive.Root

function ComboboxInput({ countForms, ...props }: ComponentProps<typeof Primitive.Input> & { countForms?: CountForms }) {
  return (
    <Primitive.InputGroup data-slot="combobox-input-group" className="relative">
      <Primitive.Value>{(selected: unknown) => {
        const summary = countForms && Array.isArray(selected)
          ? selected.length > 1 ? formatCount(selected.length, countForms) : selected[0]
          : undefined
        return (
          <Primitive.Input {...props} render={(inputProps, { open }) => {
            const value = 'value' in inputProps && typeof inputProps.value === 'string' ? inputProps.value : ''
            const selectedLabel = !open && typeof summary === 'string' ? summary : undefined
            return (
              <>
                <Input {...inputProps} clearable={false} placeholder={selectedLabel ?? props.placeholder}
                  data-selection-summary={selectedLabel ? '' : undefined}
                  className={cn('pe-(--space-40) text-ellipsis data-[selection-summary]:placeholder:text-foreground', inputProps.className)} />
                {value && <span className="combobox-value" aria-hidden="true"><span className="truncate">{value}</span></span>}
              </>
            )
          }} />
        )
      }}</Primitive.Value>
      <Primitive.Trigger data-slot="combobox-trigger" className="absolute inset-y-0 end-0 grid w-(--size-40) place-items-center text-(--text-caption)" aria-label="Открыть список">
        <Chevron direction="down" data-menu-chevron="" />
      </Primitive.Trigger>
    </Primitive.InputGroup>
  )
}

function ComboboxContent({ children, emptyLabel = 'Города не найдены' }: Pick<ComponentProps<typeof Primitive.List>, 'children'> & { emptyLabel?: string }) {
  return (
    <Primitive.Portal>
      <Primitive.Positioner align="start" sideOffset={8} className="z-50 w-max min-w-[min(var(--anchor-width),var(--available-width))] max-w-(--available-width)">
        <Primitive.Popup className="menu-surface flex max-h-(--available-height) flex-col overflow-hidden bg-popover text-foreground shadow-lg ring-1 ring-foreground/5">
          <MenuScrollArea>
            <Primitive.Empty className="px-3 py-2 text-sm text-muted-foreground empty:hidden">{emptyLabel}</Primitive.Empty>
            <Primitive.List>{children}</Primitive.List>
            <Primitive.Clear tabIndex={0}
              className={cn('flex min-h-(--control-default) w-full cursor-pointer items-center rounded-(--radius-card) px-(--space-12) [font:var(--type-14)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring', linkColorClasses)}>
              Сбросить
            </Primitive.Clear>
          </MenuScrollArea>
        </Primitive.Popup>
      </Primitive.Positioner>
    </Primitive.Portal>
  )
}

function ComboboxItem({ className, children, checkbox, ...props }: ComponentProps<typeof Primitive.Item> & { checkbox?: boolean }) {
  return (
    <Primitive.Item {...props} data-slot="combobox-item" className={cn('flex items-center outline-hidden', className)}
      render={(itemProps, { selected }) => (
        <div {...itemProps}>
          {checkbox && <CheckboxMark checked={selected} />}
          <span className="min-w-0 flex-1 wrap-anywhere">{children}</span>
          {!checkbox && <Primitive.ItemIndicator data-slot="selection-check" className="shrink-0"><CheckIcon /></Primitive.ItemIndicator>}
        </div>
      )} />
  )
}

export { Combobox, ComboboxContent, ComboboxInput, ComboboxItem }
