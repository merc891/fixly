import type { ComponentProps } from 'react'
import { Toast as ToastPrimitive } from '@base-ui/react/toast'
import { CircleX, Info, LoaderCircle, TriangleAlert } from 'lucide-react'

import { CloseIcon, FixlyIcon } from '@/components/fixly-icon'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import '@/styles/toast.css'

type ToastData = {
  actions?: readonly { label: string; onClick: () => void }[]
  closeLabel?: string
}

const toastIcons = {
  info: Info,
  warning: TriangleAlert,
  error: CircleX,
  loading: LoaderCircle,
}

export const useToast = () => ToastPrimitive.useToastManager<ToastData>()

function ToastList() {
  const { toasts } = useToast()
  return toasts.map((item) => {
    const Icon = toastIcons[item.type as keyof typeof toastIcons]
    const isSelection = item.type === 'selection'
    const hasActions = Boolean(item.actionProps || item.data?.actions?.length)
    const closeLabel = item.data?.closeLabel ?? 'Закрыть уведомление'

    return (
      <ToastPrimitive.Root key={item.id} toast={item} className="floating-alert-motion" data-slot="toast" data-tone={item.type}
        swipeDirection={isSelection ? [] : ['down', 'right']}>
        <ToastPrimitive.Content data-slot={isSelection ? 'toast-content' : 'alert'}
          render={isSelection ? undefined : <Alert variant="success" role="presentation" className="toast-notice" />}>
          {item.type === 'success' && <span className="toast-notice-icon"><FixlyIcon name="check" /></span>}
          {Icon && <Icon aria-hidden="true" data-slot="toast-icon" />}
          <div className="toast-text">
            <ToastPrimitive.Title data-slot="toast-title" render={isSelection ? undefined : <AlertTitle />} />
            <ToastPrimitive.Description data-slot="toast-description" render={isSelection ? undefined : <AlertDescription />} />
          </div>
          {hasActions && (
            <div className="toast-actions">
              {item.actionProps && <ToastPrimitive.Action render={<Button variant="secondary" size="sm" />} />}
              {item.data?.actions?.map(({ label, onClick }) => (
                <Button key={label} type="button" variant="secondary" size="sm" onClick={onClick}>{label}</Button>
              ))}
            </div>
          )}
          {isSelection || hasActions ? (
            <ToastPrimitive.Close data-slot="toast-close" aria-hidden={false} aria-label={closeLabel}
              render={<Button variant="ghost" size="icon-sm" />}>
              <CloseIcon />
            </ToastPrimitive.Close>
          ) : (
            <ToastPrimitive.Close aria-hidden={false} aria-label={closeLabel} className="toast-notice-dismiss" />
          )}
        </ToastPrimitive.Content>
      </ToastPrimitive.Root>
    )
  })
}

export function Toaster({ children, className, position = 'end', ...props }: ComponentProps<typeof ToastPrimitive.Provider> & {
  className?: string
  position?: 'end' | 'center'
}) {
  return (
    <ToastPrimitive.Provider {...props}>
      {children}
      <ToastPrimitive.Portal>
        <ToastPrimitive.Viewport data-slot="toast-viewport" data-position={position} className={className}
          aria-label="Уведомления (F6)">
          <ToastList />
        </ToastPrimitive.Viewport>
      </ToastPrimitive.Portal>
    </ToastPrimitive.Provider>
  )
}
