import type { ComponentProps } from 'react'
import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer'

import { CloseIcon } from '@/components/fixly-icon'
import { IconButton } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'
import '@/styles/drawer.css'

export function Drawer(props: Omit<DrawerPrimitive.Root.Props, 'swipeDirection'>) {
  return <DrawerPrimitive.Root {...props} swipeDirection="right" />
}

export function DrawerTrigger(props: DrawerPrimitive.Trigger.Props) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />
}

export function DrawerClose(props: DrawerPrimitive.Close.Props) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />
}

export function DrawerContent({ children, ...props }: DrawerPrimitive.Popup.Props) {
  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Backdrop className="fixly-drawer-overlay" data-slot="drawer-overlay" />
      <DrawerPrimitive.Viewport className="fixly-drawer-viewport">
        <DrawerPrimitive.Popup data-slot="drawer-content" {...props}>
          <DrawerClose
            render={<IconButton variant="secondary" size="sm" className="fixly-drawer-close" />}
            aria-label="Закрыть панель"
          >
            <CloseIcon />
          </DrawerClose>
          <DrawerPrimitive.Content className="flex min-h-0 flex-1 flex-col">
            {children}
          </DrawerPrimitive.Content>
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPrimitive.Portal>
  )
}

export function DrawerHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="drawer-header" className={cn('fixly-drawer-header', className)} {...props} />
}

export function DrawerBody({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="drawer-body" className={cn('fixly-drawer-body', className)} {...props} />
}

export function DrawerFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="drawer-footer" className={cn('fixly-drawer-footer', className)} {...props} />
}

export function DrawerTitle(props: DrawerPrimitive.Title.Props) {
  return <DrawerPrimitive.Title data-slot="drawer-title" {...props} />
}

export function DrawerDescription(props: DrawerPrimitive.Description.Props) {
  return <DrawerPrimitive.Description data-slot="drawer-description" {...props} />
}
