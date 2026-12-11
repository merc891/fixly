import type { ComponentProps } from 'react'

import { CloseIcon } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type FilterButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'aria-pressed'> & {
  size?: 'default' | 'sm'
  pressed: boolean
  inverted?: boolean
  showClear?: boolean
}

export function FilterButton({ children, className, size = 'default', pressed, inverted = false, showClear = size !== 'sm', ...props }: FilterButtonProps) {
  const isCompact = size === 'sm'
  return (
    <Button
      type="button"
      size={isCompact ? 'sm-regular' : 'default'}
      variant={pressed ? 'dark' : inverted ? 'white' : 'secondary'}
      aria-pressed={pressed}
      endIcon={showClear && pressed ? <CloseIcon /> : undefined}
      className={cn(
        'border-0',
        !isCompact && !pressed && '[--button-font:var(--type-14)]',
        !pressed && 'text-(--icon-navigation-color)',
        className,
      )}
      {...props}
    >
      {children}
    </Button>
  )
}
