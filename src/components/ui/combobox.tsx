import { Combobox as Primitive } from '@base-ui/react/combobox'
import type { ComponentProps } from 'react'

import { CheckIcon, Chevron } from '@/components/fixly-icon'
import { CheckboxMark } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { linkColorClasses } from '@/components/ui/link'
import { cn } from '@/lib/utils'

const Combobox = Primitive.Root

function ComboboxInput(props: ComponentProps<typeof Primitive.Input>) {
  return (
    <Primitive.InputGroup data-slot="combobox-input-group" className="relative">
      <Primitive.Input {...props} render={(inputProps) => {
        const value = 'value' in inputProps && typeof inputProps.value === 'string' ? inputProps.value : ''
        return (
          <>
            <Input {...inputProps} className={cn('pe-(--space-40) text-ellipsis', inputProps.className)} />
            {value && <span className="combobox-value" aria-hidden="true"><span className="truncate">{value}</span></span>}
          </>
        )
      }} />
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
        <Primitive.Popup className="menu-surface max-h-(--available-height) overflow-y-auto bg-popover text-foreground shadow-lg ring-1 ring-foreground/5">
          <Primitive.Empty className="px-3 py-2 text-sm text-muted-foreground empty:hidden">{emptyLabel}</Primitive.Empty>
          <Primitive.List>{children}</Primitive.List>
          <Primitive.Clear tabIndex={0}
            className={cn('flex min-h-(--control-default) w-full cursor-pointer items-center rounded-(--radius-card) px-(--space-12) [font:var(--type-14)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring', linkColorClasses)}>
            Сбросить
          </Primitive.Clear>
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
