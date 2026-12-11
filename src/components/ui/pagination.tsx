import type { ComponentProps } from 'react'
import { ChevronLeft, ChevronRight, Ellipsis } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// Base Maia pagination from shadcn/ui, with buttons for in-place results.
function Pagination({ className, ...props }: ComponentProps<'nav'>) {
  return <nav aria-label="Пагинация" data-slot="pagination" className={cn('mx-auto flex w-full justify-center', className)} {...props} />
}

function PaginationContent({ className, ...props }: ComponentProps<'ul'>) {
  return <ul data-slot="pagination-content" className={cn('flex items-center gap-1', className)} {...props} />
}

function PaginationItem(props: ComponentProps<'li'>) {
  return <li data-slot="pagination-item" {...props} />
}

function PaginationLink({ className, isActive, size = 'icon', ...props }: ComponentProps<typeof Button> & { isActive?: boolean }) {
  return <Button type="button" aria-current={isActive ? 'page' : undefined} data-slot="pagination-link"
    data-active={isActive} variant="ghost" outlined={isActive} size={size}
    className={cn('h-9 [--button-font:var(--type-14)]', size === 'icon' && 'w-9', className)} {...props} />
}

function PaginationPrevious({ className, text = 'Назад', ...props }: ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink aria-label="Предыдущая страница" size="default" className={cn('gap-1 px-2 sm:pe-3', className)} {...props}>
      <ChevronLeft data-icon="inline-start" />
      <span className="hidden sm:block">{text}</span>
    </PaginationLink>
  )
}

function PaginationNext({ className, text = 'Далее', ...props }: ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink aria-label="Следующая страница" size="default" className={cn('gap-1 px-2 sm:ps-3', className)} {...props}>
      <span className="hidden sm:block">{text}</span>
      <ChevronRight data-icon="inline-end" />
    </PaginationLink>
  )
}

function PaginationEllipsis({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span aria-hidden="true" data-slot="pagination-ellipsis" className={cn('flex size-9 items-center justify-center [&_svg]:size-4', className)} {...props}>
      <Ellipsis />
    </span>
  )
}

export { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious }
