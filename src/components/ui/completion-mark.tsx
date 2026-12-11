import { CheckIcon } from '@/components/fixly-icon'

export function CompletionMark() {
  return (
    <span data-slot="completion-mark" aria-hidden="true" className="grid size-(--icon-inline) shrink-0 place-items-center rounded-full bg-(--fixly-green) text-primary-foreground [--fixly-icon-size:var(--icon-badge)]">
      <CheckIcon />
    </span>
  )
}
