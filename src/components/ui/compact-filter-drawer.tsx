import type { ReactNode } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerBody, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { IconButton } from '@/components/ui/icon-button'

export function CompactFilterDrawer({ title, active = false, variant, onReset, children }: {
  title: string
  active?: boolean
  variant?: 'white'
  onReset: () => void
  children: ReactNode
}) {
  return (
    <Drawer>
      <DrawerTrigger render={<IconButton className="adaptive-filter-icon" variant={variant} />}
        aria-label={title} title={title} data-filtered={active || undefined}>
        <FixlyIcon name="filter" size="large" />
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader><DrawerTitle>{title}</DrawerTitle></DrawerHeader>
        <DrawerBody><div className="grid gap-(--space-24)">{children}</div></DrawerBody>
        <DrawerFooter>
          <Button variant="secondary" disabled={!active} onClick={onReset}>Сбросить</Button>
          <DrawerClose render={<Button />}>Готово</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
