import type { ComponentProps } from 'react'

import { Button } from '@/components/ui/button'

export function IconButton(props: Omit<ComponentProps<typeof Button>, 'size' | 'variant'>) {
  return <Button {...props} data-slot="icon-button" data-icon-surface="" size="icon" variant="secondary" />
}

export function IconButtonSurface({ children }: Pick<ComponentProps<'span'>, 'children'>) {
  return <span data-slot="icon-button-surface" data-icon-surface="">{children}</span>
}
