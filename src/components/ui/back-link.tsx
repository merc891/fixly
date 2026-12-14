import type { MouseEventHandler } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { IconButton } from '@/components/ui/icon-button'

export function BackLink({ href, label, onClick }: {
  href: string
  label: string
  onClick?: MouseEventHandler<HTMLAnchorElement>
}) {
  return (
    <IconButton nativeButton={false} render={<a href={href} role="link" onClick={onClick} />}
      aria-label={label} data-back-link="" className="focus-visible:outline-2 focus-visible:outline-ring">
      <FixlyIcon name="chevronLeft" size="large" />
    </IconButton>
  )
}
