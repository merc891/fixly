import { cn } from '@/lib/utils'

export function CarouselPagination({ labels, active, onSelect, controls, label, className }: {
  labels: readonly string[]
  active: number
  onSelect: (index: number) => void
  controls?: string
  label: string
  className?: string
}) {
  if (labels.length < 2) return null

  return (
    <div className={cn('carousel-pagination', className)} role="group" aria-label={label}>
      {labels.map((item, index) => (
        <button type="button" key={item} aria-label={item} aria-controls={controls} aria-current={index === active} onClick={() => onSelect(index)} />
      ))}
    </div>
  )
}
