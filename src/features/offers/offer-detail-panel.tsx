import { useId, type ReactNode } from 'react'

import { Card, CardContent } from '@/components/ui/card'

export function DetailPanel({ id, title, children, boxed = true }: { id?: string; title: string; children: ReactNode; boxed?: boolean }) {
  const heading = useId()

  return (
    <section id={id} aria-labelledby={heading} className="grid min-w-0 gap-(--space-16)">
      <header className="flex flex-wrap items-baseline gap-(--space-8)">
        <h2 id={heading} className="[font:var(--type-16)] text-heading">{title}</h2>
      </header>
      {boxed ? (
        <Card size="sm" className="min-w-0 rounded-(--radius-panel)">
          <CardContent>{children}</CardContent>
        </Card>
      ) : children}
    </section>
  )
}
