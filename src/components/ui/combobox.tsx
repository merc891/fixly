import { Combobox as Primitive } from '@base-ui/react/combobox'
import type { ComponentProps } from 'react'

import { CheckIcon, Chevron } from '@/components/fixly-icon'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const Combobox = Primitive.Root

function ComboboxInput(props: ComponentProps<typeof Primitive.Input>) {
  return (
    <Primitive.InputGroup className="relative">
      <Primitive.Input render={<Input className="pe-(--space-40)" />} {...props} />
      <Primitive.Trigger data-slot="combobox-trigger" className="absolute inset-y-0 end-0 grid w-(--size-40) place-items-center text-(--text-caption)" aria-label="Открыть список">
        <Chevron direction="down" data-menu-chevron="" />
      </Primitive.Trigger>
    </Primitive.InputGroup>
  )
}

function ComboboxContent({ children }: Pick<ComponentProps<typeof Primitive.List>, 'children'>) {
  return (
    <Primitive.Portal>
      <Primitive.Positioner align="start" sideOffset={8} className="z-50 w-(--anchor-width) max-w-(--available-width)">
        <Primitive.Popup className="menu-surface max-h-(--available-height) overflow-y-auto bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/5">
          <Primitive.Empty className="px-3 py-2 text-sm text-muted-foreground empty:hidden">Города не найдены</Primitive.Empty>
          <Primitive.List>{children}</Primitive.List>
        </Primitive.Popup>
      </Primitive.Positioner>
    </Primitive.Portal>
  )
}

function ComboboxItem({ className, children, ...props }: ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item {...props} data-slot="combobox-item" className={cn("flex items-center outline-hidden", className)}>
      <span className="flex-1">{children}</span>
      <Primitive.ItemIndicator><CheckIcon /></Primitive.ItemIndicator>
    </Primitive.Item>
  )
}

export { Combobox, ComboboxContent, ComboboxInput, ComboboxItem }
