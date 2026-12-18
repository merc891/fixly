import type { ComponentProps } from 'react'

import { ArrowButton } from '@/components/ui/arrow-button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'

function Accordion(props: ComponentProps<typeof Collapsible>) {
  return <Collapsible data-slot="accordion" {...props} />
}

function AccordionHeader({ className, ...props }: ComponentProps<'header'>) {
  return <header className={cn('accordion-header', className)} {...props} />
}

function AccordionTrigger({ open, label, ...props }: Omit<ComponentProps<typeof CollapsibleTrigger>, 'render' | 'children'> & {
  open: boolean
  label: string
}) {
  return <CollapsibleTrigger {...props} render={<ArrowButton direction={open ? 'up' : 'down'} aria-label={label} />} />
}

export { Accordion, AccordionHeader, AccordionTrigger, CollapsibleContent as AccordionContent }
