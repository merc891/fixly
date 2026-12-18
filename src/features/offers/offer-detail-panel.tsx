import { useId, type ReactNode } from 'react'

import { Card, CardContent } from '@/components/ui/card'

export function DetailPanel({ id, title, children, boxed = true, titleAfter, headerAction }: { id?: string; title: string; children: ReactNode; boxed?: boolean; titleAfter?: ReactNode; headerAction?: ReactNode }) {
  const heading = useId()

  return (
    <section id={id} aria-labelledby={heading} className="grid min-w-0 gap-(--panel-heading-gap)">
      <header className="flex flex-wrap items-baseline gap-(--space-8)">
        <h2 id={heading} className="[font:var(--type-16)] text-heading">{title}</h2>
        {titleAfter}
        {headerAction && <div className="ml-auto flex items-center">{headerAction}</div>}
      </header>
      {boxed ? (
        <Card size="sm" className="min-w-0 rounded-(--radius-panel)">
          <CardContent>{children}</CardContent>
        </Card>
      ) : children}
    </section>
  )
}
