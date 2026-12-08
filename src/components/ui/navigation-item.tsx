import type { ComponentProps, ReactElement } from 'react'

import { FixlyIcon, type IconName } from '@/components/fixly-icon'
import { NotificationCount } from '@/components/ui/notification-count'

type ItemContent = { icon?: IconName | ReactElement; label: string; count?: number }
type LinkProps = ItemContent & ComponentProps<'a'> & { href: string }
type ActionProps = ItemContent & ComponentProps<'button'> & { href?: never }

export function NavigationItem({ icon, label, count = 0, ...props }: LinkProps | ActionProps) {
  const itemProps = { 'aria-label': label, 'aria-description': count > 0 ? `Непрочитанных: ${count}` : undefined, title: label }
  const content = (
    <>
      {typeof icon === 'string' ? <FixlyIcon name={icon} size="large" /> : icon}
      <span data-navigation-label="">{label}</span>
      <NotificationCount count={count} />
    </>
  )

  if (props.href !== undefined) {
    return <a {...itemProps} {...props} data-navigation-item="">{content}</a>
  }

  return <button type="button" {...itemProps} {...props} data-navigation-item="">{content}</button>
}
