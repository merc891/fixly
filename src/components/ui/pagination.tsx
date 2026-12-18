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
    data-active={isActive} variant="ghost" size={size}
    className={cn('h-9 [--button-font:var(--type-14)] button-hover:bg-accent',
      isActive && 'bg-accent text-accent-foreground [--button-font:var(--type-14-semibold)]',
      size === 'icon' && 'w-9', className)} {...props} />
}

function PaginationPrevious({ className, text = 'Назад', ...props }: ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink aria-label="Предыдущая страница" size="default" className={cn('gap-1 px-2 sm:pe-3', className)} {...props}>
      <ChevronLeft data-icon="inline-start" />
      <span className="hidden [font:var(--type-12)] sm:block">{text}</span>
    </PaginationLink>
  )
}

function PaginationNext({ className, text = 'Далее', ...props }: ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink aria-label="Следующая страница" size="default" className={cn('gap-1 px-2 sm:ps-3', className)} {...props}>
      <span className="hidden [font:var(--type-12)] sm:block">{text}</span>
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

function pageNumbers(page: number, count: number) {
  if (count < 6) return Array.from({ length: count }, (_, index) => index + 1)
  if (page <= 3) return [1, 2, 3, 4, 'end', count]
  if (page >= count - 2) return [1, 'start', count - 3, count - 2, count - 1, count]
  return [1, 'start', page - 1, page, page + 1, 'end', count]
}

export function TablePagination({ page, count, onChange }: { page: number; count: number; onChange: (page: number) => void }) {
  if (count <= 1) return null
  return (
    <Pagination>
      <PaginationContent className="min-w-0 flex-wrap justify-center">
        <PaginationItem><PaginationPrevious disabled={page === 1} onClick={() => onChange(page - 1)} /></PaginationItem>
        {pageNumbers(page, count).map((number) => (
          <PaginationItem key={number}>
            {typeof number === 'string' ? <PaginationEllipsis /> : (
              <PaginationLink isActive={page === number} aria-label={`Страница ${number}`} onClick={() => onChange(number)}>{number}</PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem><PaginationNext disabled={page === count} onClick={() => onChange(page + 1)} /></PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

export { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious }
