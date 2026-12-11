import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

export const linkColorClasses = 'text-primary button-hover:text-(--link-hover)'

export function Link({ className, ...props }: ComponentProps<'a'>) {
  return (
    <a
      data-slot="link"
      className={cn(linkColorClasses, 'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring', className)}
      {...props}
    />
  )
}
