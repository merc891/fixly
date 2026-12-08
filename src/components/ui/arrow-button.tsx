import type { ComponentProps } from 'react'

import { Chevron } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = Omit<ComponentProps<typeof Button>, 'children' | 'size' | 'variant'> & {
  direction: NonNullable<ComponentProps<typeof Chevron>['direction']>
  'aria-label': string
}

export function ArrowButton({ direction, className, ...props }: Props) {
  return (
    <Button size="icon-sm" variant="secondary" className={cn('arrow-button', className)} {...props}>
      <Chevron direction={direction} />
    </Button>
  )
}
