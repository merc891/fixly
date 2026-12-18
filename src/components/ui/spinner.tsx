import type { ComponentProps } from 'react'
import { LoaderCircleIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Spinner({ className, ...props }: ComponentProps<'svg'>) {
  return <LoaderCircleIcon strokeWidth={1.5} role="status" aria-hidden={false} aria-label="Загрузка"
    className={cn('size-(--size-24) animate-spin text-(color:--icon-subtle)', className)} {...props} />
}

export function SearchSpinner() {
  return <Spinner aria-label="Идёт поиск" className="search-spinner" />
}
