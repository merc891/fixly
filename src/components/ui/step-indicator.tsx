import { cn } from '@/lib/utils'
import { CheckIcon } from '@/components/fixly-icon'

export function StepIndicator({ number, complete = false, variant = 'white' }: { number: number; complete?: boolean; variant?: 'white' | 'muted' }) {
  return (
    <span data-slot="step-indicator" data-complete={complete || undefined}
      className={cn('grid size-(--size-24) shrink-0 place-items-center rounded-full text-foreground [font:var(--type-percent)] data-[complete]:text-(--text-caption)', variant === 'muted' ? 'bg-muted' : 'bg-card')}>
      {complete ? <><CheckIcon /><span className="sr-only">Выполнено</span></> : number}
    </span>
  )
}
