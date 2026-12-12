import { useRef, useState, type ReactNode } from 'react'

import { DashboardSetupDialog, DashboardSetupSteps, type SetupAction, type SetupProgress } from '@/features/dashboard/dashboard-setup'
import { EventsPanel } from '@/features/dashboard/events-panel'
import { NewsCarousel } from '@/features/dashboard/news-carousel'
import { DialogExample, DrawerExample, SheetExample } from './component-examples'
import { GeographyFiltersExample } from './pattern-examples'
import { sitePath } from '@/lib/site-path'

export function ViewportExamples({ desktop, mobile, heading: Heading = 'h2' }: { desktop: ReactNode; mobile: ReactNode; heading?: 'h2' | 'h3' }) {
  return (
    <div className="catalog-viewport-examples">
      <section className="catalog-viewport-demo">
        <Heading>Десктопный вариант</Heading>
        {desktop}
      </section>
      <section className="catalog-viewport-demo">
        <Heading>Мобильный вариант</Heading>
        {mobile}
      </section>
    </div>
  )
}

export function SetupStepsExample() {
  const [action, setAction] = useState<SetupAction | null>(null)
  const [progress, setProgress] = useState<SetupProgress>({})
  const trigger = useRef<HTMLElement>(null)

  return (
    <div className="catalog-setup-steps">
      <DashboardSetupSteps progress={progress} onAction={(next, element) => {
        trigger.current = element
        setAction(next)
      }} />
      <DashboardSetupDialog
        action={action}
        progress={progress}
        onSave={(value) => setProgress((previous) => ({ ...previous, ...value }))}
        onClose={() => setAction(null)}
        finalFocus={trigger}
      />
    </div>
  )
}

const mobileExamples = {
  carousel: { label: 'Carousel', height: 380, render: () => <NewsCarousel basePath={sitePath('/preview/dashboard')} /> },
  'carousel-compact': { label: 'Carousel Compact', height: 330, render: () => <NewsCarousel compact section="offers" basePath={sitePath('/preview/dashboard')} /> },
  'event-cards': { label: 'Event Cards', height: 380, render: () => <div className="px-(--space-16)"><EventsPanel /></div> },
  'geography-filters': { label: 'Фильтры географии оффера', height: 360, render: () => <GeographyFiltersExample /> },
  'setup-steps': { label: 'Первые шаги', height: 360, render: () => <SetupStepsExample /> },
  dialog: { label: 'Dialog', height: 340, render: () => <DialogExample defaultOpen /> },
  drawer: { label: 'Drawer', height: 560, render: () => <DrawerExample /> },
  sheet: { label: 'Sheet', height: 320, render: () => <SheetExample defaultOpen /> },
} as const

type MobileExample = keyof typeof mobileExamples

export function MobileExampleFrame({ name }: { name: MobileExample }) {
  const { label, height } = mobileExamples[name]
  return (
    <iframe
      className="catalog-mobile-frame"
      title={`${label} · мобильный вариант`}
      src={sitePath(`/design-system/preview?example=${name}`)}
      width={390}
      height={height}
      loading="lazy"
    />
  )
}

export function CatalogMobilePreview() {
  const name = new URLSearchParams(location.search).get('example') ?? ''
  const example = Object.hasOwn(mobileExamples, name) ? mobileExamples[name as MobileExample] : undefined
  return <main>{example?.render()}</main>
}
