import type { ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import { CompletionMark } from '@/components/ui/completion-mark'

export function CheckResult({success, children}: {success: boolean; children: ReactNode}) {
  return <div className="flex min-h-(--control-small) items-center gap-(--space-8) rounded-(--radius-card) bg-card px-(--space-12) py-(--space-4) [font:var(--type-12-long)]">
    {success ? <CompletionMark /> : <TriangleAlert aria-hidden="true" className="size-(--size-16) shrink-0 text-destructive" />}
    <span>{children}</span>
  </div>
}
