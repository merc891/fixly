import type { ComponentProps } from 'react'

import { Button } from '@/components/ui/button'

type IconButtonProps = Omit<ComponentProps<typeof Button>, 'size' | 'variant'> & {
  size?: 'default' | 'sm'
  variant?: 'secondary' | 'white'
}

export function IconButton({ size = 'default', variant = 'secondary', ...props }: IconButtonProps) {
  return <Button {...props} data-slot="icon-button" data-icon-surface="" size={size === 'sm' ? 'icon-sm' : 'icon'} variant={variant} />
}

export function IconButtonSurface({ children }: Pick<ComponentProps<'span'>, 'children'>) {
  return <span data-slot="icon-button-surface" data-icon-surface="">{children}</span>
}
