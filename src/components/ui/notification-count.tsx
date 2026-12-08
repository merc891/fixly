export function NotificationCount({ count }: { count: number }) {
  if (count <= 0) return null

  return (
    <span data-slot="notification-count" data-typography="percent" aria-hidden="true">
      {count > 99 ? '99+' : count}
    </span>
  )
}
