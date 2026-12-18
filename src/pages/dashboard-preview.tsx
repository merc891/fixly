import { useContentTransition } from '@/lib/use-content-transition'
import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react'

import { BackLink } from '@/components/ui/back-link'
import { Drawer, DrawerContent } from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { DashboardAnalytics } from '@/features/dashboard/dashboard-analytics'
import { dashboardSectionGroups, flowCreationPagePaths, flowSetupPages, getDashboardSection, mobileTypographyPreviewPath, type DashboardSection } from '@/features/dashboard/dashboard-sections'
import { DashboardSidebar, DashboardTopNavigation } from '@/features/dashboard/dashboard-navigation'
import { DashboardSetupDialog, DashboardSetupSteps, type SetupAction, type SetupProgress } from '@/features/dashboard/dashboard-setup'
import { EventsDialog, EventsPanel, TicketDetails, useDashboardEvents } from '@/features/dashboard/events-panel'
import { FinancePanel } from '@/features/dashboard/finance-panel'
import { NewsCarousel } from '@/features/dashboard/news-carousel'
import { FlowCreator } from '@/features/flows/flow-creator'
import { FlowDetail } from '@/features/flows/flow-detail'
import { BasicFlowCreator, Workspace } from '@/features/flows/connection-preview'
import { FlowCreationPage } from '@/features/flows/flow-creation-page'
import { FlowList } from '@/features/flows/flow-list'
import { demoFlows, nextFlowId, type Flow } from '@/features/flows/flows-data'
import { OfferActivity } from '@/features/offers/offer-activity'
import { directoryOffers } from '@/features/offers/offer-catalog'
import { OfferDetail } from '@/features/offers/offer-detail'
import { offerDetailPath, offerGeographyPreviewPath, searchMotionPreviewPath } from '@/features/offers/offer-routes'
import { OfferDirectory } from '@/features/offers/offer-directory'
import { today } from '@/lib/date-format'
import { pagePathname, sitePath } from '@/lib/site-path'

const states = {
  ok: 'Обычная работа',
  moderation: 'Аккаунт на модерации',
  zero_payout: 'Нет денег к выводу',
} as const
const StatisticsReport = lazy(() => import('@/features/statistics/statistics-report').then(({ StatisticsReport }) => ({ default: StatisticsReport })))

type DashboardState = keyof typeof states

function sectionHref(id: DashboardSection['id'], state: DashboardState, params?: Record<string, string | undefined>) {
  const path = id === 'dashboard' && document.documentElement.hasAttribute('data-mobile-typography-preview')
    ? mobileTypographyPreviewPath
    : `/preview/${id}` as const
  const query = new URLSearchParams()
  if (state !== 'ok') query.set('state', state)
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) query.set(key, value)
  }
  return sitePath(`${path}${query.size ? `?${query}` : ''}`)
}

function readState(): DashboardState {
  const state = new URLSearchParams(location.search).get('state')
  return state === 'moderation' || state === 'zero_payout' ? state : 'ok'
}

function readPath() {
  return pagePathname(location.pathname).replace(/\/$/, '')
}

function sampleDraft(id: string): Flow {
  return {id, name:'Директ · ремонт стиральных машин', offer:'Ремонт стиральных машин',
    offers:['Ремонт стиральных машин'], project:'РБТ', scenario:'Компания', source:'Яндекс Директ',
    date:today(), status:'draft', basicsComplete:true, draftProgress:'Не подключён', connection:{customName:true}}
}

export function DashboardPreview() {
  const [pathname, setPathname] = useState(readPath)
  const [search, setSearch] = useState(() => location.search)
  const params = new URLSearchParams(search)
  const section = getDashboardSection(pathname) ?? dashboardSectionGroups[0][0]
  const motionPreview = pathname === searchMotionPreviewPath
  const creating = pathname === '/preview/flows/new' || (pathname === '/preview/flows/connection-preview' && params.has('create'))
  const creationPageMode = pathname === flowCreationPagePaths.inline ? 'inline' : pathname === flowCreationPagePaths.steps ? 'steps' : undefined
  const sectionTitle = motionPreview ? 'Анимации поиска' : section.label
  const isGeographyLink = pathname === offerGeographyPreviewPath
  const offerPath = isGeographyLink ? offerDetailPath('cockroach') : pathname
  const initialOfferTab = params.get('tab') ?? (isGeographyLink ? 'geo' : null)
  const offerDetail = section.id === 'offers'
    ? directoryOffers.find(({ offer, state }) => offerPath === offerDetailPath(offer.id) && (state.kind === 'with-flows' || state.kind === 'available'))
    : undefined
  const activityOffer = section.id === 'leads' || section.id === 'flows'
    ? directoryOffers.find(({ offer, state }) => offer.id === params.get('offer') && state.kind === 'with-flows')
    : undefined
  const selectedTicket = params.get('ticket')
  const isDashboard = section.id === 'dashboard'
  const [state, setState] = useState(readState)
  const content = useContentTransition<HTMLElement>(state)
  const activityOfferHref = activityOffer && offerHref(activityOffer.offer.id)
  const [multipleProjects, setMultipleProjects] = useState(() => new URLSearchParams(location.search).get('state') === 'offers_multiple_projects')
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [setup, setSetup] = useState<{ action: SetupAction; requestedOffer?: string; chooseOffer?: boolean; flowEntry?: Flow } | null>(null)
  const [setupProgress, setSetupProgress] = useState<SetupProgress>({})
  const [flows, setFlows] = useState<Flow[]>(() => {
    try {
      const items: Flow[] = JSON.parse(sessionStorage.getItem('fixly-preview-flows-v1') ?? 'null') ?? [...demoFlows]
      if (pathname === '/preview/flows/1093' && !items.some(item => item.id === '1093')) {
        items.push(sampleDraft('1093'))
      }
      return items
    }
    catch { return [...demoFlows] }
  })
  useEffect(() => { sessionStorage.setItem('fixly-preview-flows-v1', JSON.stringify(flows)) }, [flows])
  const setupVariant = flowSetupPages.find(page => page.path === pathname)?.variant
  const setupKey = setupVariant && 'fixly-flow-setup-' + setupVariant
  const savedSetupId = setupKey && sessionStorage.getItem(setupKey)
  const selectedFlowId = /^\/preview\/flows\/([0-9]+)$/.exec(pathname)?.[1]
  const selectedFlow = setupVariant
    ? flows.find(flow => flow.id === savedSetupId && flow.status === 'draft' && flow.source !== 'Авито') ?? sampleDraft(nextFlowId(flows))
    : flows.find(flow => flow.id === selectedFlowId)
  const [flowCreationCount, setFlowCreationCount] = useState(0)
  const [draftSaveCount, setDraftSaveCount] = useState(0)
  const [creator, setCreator] = useState<{ key: number; draftId: string | null; offerId: string | null } | null>(() =>
    creating ? { key: Date.now(), draftId: params.get('draft'), offerId: params.get('offer') } : null)
  const [creatorOpen, setCreatorOpen] = useState(creating)
  const creatorTrigger = useRef<HTMLElement>(null)
  const setupTrigger = useRef<HTMLElement>(null)
  const inbox = useDashboardEvents(true)
  const [requestedOffers, setRequestedOffers] = useState<ReadonlySet<string>>(() => new Set())
  const moderation = state === 'moderation'

  useEffect(() => {
    const sync = () => {
      setPathname(readPath())
      setSearch(location.search)
      setState(readState())
      setMultipleProjects(new URLSearchParams(location.search).get('state') === 'offers_multiple_projects')
      setMenuOpen(false)
    }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  useEffect(() => {
    document.title = `Fixly · ${selectedFlow?.name ?? offerDetail?.offer.title ?? (isDashboard ? 'Главная' : sectionTitle)}`
  }, [isDashboard, offerDetail, sectionTitle, selectedFlow?.name])

  function offerHref(id: string) {
    return sitePath(`${offerDetailPath(id)}${state === 'ok' ? '' : `?state=${state}`}`)
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const next = getDashboardSection(pagePathname(event.currentTarget.pathname))
    if (!next) return

    event.preventDefault()
    if (event.currentTarget.href !== location.href) history.pushState(null, '', event.currentTarget.href)
    setPathname(readPath())
    setSearch(location.search)
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }

  function openSetup(action: SetupAction, trigger: HTMLElement, requestedOffer?: string) {
    if (action === 'flow') {
      openCreator(undefined, requestedOffer ?? setupProgress.offer, trigger)
      return
    }
    setupTrigger.current = trigger
    setSetup({ action, requestedOffer })
  }

  function openCreator(flow?: Flow, offer?: string, trigger?: HTMLElement) {
    creatorTrigger.current = trigger ?? null
    setCreator({ key: Date.now(), draftId: flow?.id ?? null, offerId: offer ?? null })
    setCreatorOpen(true)
  }

  function showFlow(entry:Flow) {
    history[creating || setupVariant ? 'replaceState' : 'pushState'](null, '', sitePath(`/preview/flows/${entry.id}${state === 'ok' ? '' : '?state='+state}`))
    setPathname(readPath())
    setSearch(location.search)
    window.scrollTo(0,0)
  }
  const editingFlow = setupVariant && selectedFlow?.id === creator?.draftId
    ? selectedFlow
    : flows.find(f => f.id === creator?.draftId)
  function saveSetupEntry(entry: Flow) {
    if (setupKey) sessionStorage.setItem(setupKey, entry.id)
    saveEntry(entry)
    if (entry.status === 'active') showFlow(entry)
  }

  function saveEntry(entry:Flow) {
    setFlows(items => [...items.filter(item => item.id !== entry.id), entry])
  }
  function saveBasics(entry: Flow, previous?: Flow) {
    if (previous && previous.source !== entry.source) {
      sessionStorage.removeItem('fixly-source-settings-'+entry.id)
      sessionStorage.removeItem('fixly-source-settings-'+entry.id+'-extras')
      entry = {...entry,status:'draft', connectedTool:undefined, phones:[], phoneTool:undefined, connection:{comment:entry.connection?.comment, customName:entry.connection?.customName}, draftProgress:entry.basicsComplete ? 'Не подключён' : entry.draftProgress}
    }
    saveEntry(entry)
    return entry
  }
  function finishBasics(entry:Flow) {
    const saved = saveBasics(entry, editingFlow)
    setCreatorOpen(false)
    if (setupKey && saved.source !== 'Авито') sessionStorage.setItem(setupKey, saved.id)
    else showFlow(saved)
  }

  function closeCreator(savedDraft = false) {
    setCreatorOpen(false)
    if (savedDraft) {
      const listHref = sectionHref('flows', state, { status: 'draft' })
      if (location.pathname + location.search !== listHref) {
        history[creating ? 'replaceState' : 'pushState'](null, '', listHref)
      }
      setPathname(readPath())
      setSearch(location.search)
      setDraftSaveCount(count => count + 1)
      window.scrollTo(0, 0)
    } else if (creating) {
      history.replaceState(null, '', sectionHref('flows', state))
      setPathname(readPath())
      setSearch(location.search)
    }
  }

  function saveSetup(value: SetupProgress) {
    const flowEntry = setup?.flowEntry
    const settings = value.flow
    if (!flowEntry) setSetupProgress((previous) => ({ ...previous, ...value }))
    if (!settings) return

    if (flowEntry) {
      setFlows((previous) => previous.map((flow) => flow.id === flowEntry.id ? { ...flow, ...settings } : flow))
    } else {
      const date = today()
      setFlows((previous) => [...previous, { ...settings, id: nextFlowId(previous), date, status: 'active' }])
      setFlowCreationCount((count) => count + 1)
    }
  }

  function createRequestTicket(offer: string | undefined, title: string, description: string) {
    const number = inbox.addTicket(title, description, offer)
    if (offer) setRequestedOffers((previous) => new Set(previous).add(offer))
    return { number, href: sectionHref('tickets', state, { ticket: String(number) }) }
  }

  function changeState(value: DashboardState | 'offers_multiple_projects') {
    const url = new URL(location.href)
    url.searchParams.set('state', value)
    history.replaceState(null, '', url)
    setMultipleProjects(value === 'offers_multiple_projects')
    setState(value === 'offers_multiple_projects' ? 'ok' : value)
  }

  const navigation = {
    activeSection: section.id,
    sectionHref: (id: DashboardSection['id']) => sectionHref(id, state),
    unreadTickets: moderation ? 0 : inbox.unreadTickets,
    onNavigate: navigate,
  }

  return (
    <div className="preview-shell">
      <DashboardSidebar navigation={navigation} collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      <div className="preview-column" data-section={section.id} data-offer-detail={offerDetail ? true : undefined}>
        <DashboardTopNavigation navigation={navigation} state={state} inbox={inbox} menuOpen={menuOpen} onMenuOpenChange={setMenuOpen}
          dashboardPath={isDashboard ? '' : sectionHref('dashboard', state)} title={isDashboard ? 'Главная' : undefined} />
        <main ref={content} className="preview-main" id="main">
          {isDashboard ? (
            <>
              {moderation && <DashboardSetupSteps progress={setupProgress} onAction={openSetup} />}
              <div className="preview-hero">
                <NewsCarousel onIdeaSubmit={(title, description) => createRequestTicket(undefined, title, description)}
                  onWaitlistSubmit={createRequestTicket} onTicketClick={navigate} />
                <EventsPanel moderation={moderation} controller={inbox} />
                <FinancePanel state={state} payoutTail={setupProgress.payoutTail} onPayoutSetup={(trigger) => openSetup('payout', trigger)} />
              </div>
              <DashboardAnalytics moderation={moderation} onCreateFlow={(trigger) => openSetup('flow', trigger)}
                offerHref={offerHref} onNavigate={navigate} />
            </>
          ) : creationPageMode ? (
            <FlowCreationPage key={creationPageMode} mode={creationPageMode} flows={flows} listHref={sectionHref('flows',state)}
              onNavigate={navigate} saveBasics={saveBasics} onSave={saveEntry} onExit={()=>closeCreator(true)}
              onLaunch={entry=>{saveEntry(entry);showFlow(entry)}}/>
          ) : selectedFlowId || setupVariant ? (
            selectedFlow?.basicsComplete && selectedFlow.source === 'Авито' && selectedFlow.status !== 'archive' ? <div className="cp">
              <BackLink href={sectionHref('flows',state,{status:selectedFlow.status})} label="К потокам" onClick={navigate}/>
              <div className="cp-top"><h1>{selectedFlow.name}</h1><Button variant="secondary" onClick={e=>openCreator(selectedFlow,undefined,e.currentTarget)}>Изменить поток</Button></div>
              <Workspace key={selectedFlow.id} flow={selectedFlow} flows={flows} onStatus={(active,connectedTool)=>saveEntry({...selectedFlow,connectedTool,status:active?'active':'draft',draftProgress:active?undefined:'Не подключён'})}/>
            </div> : selectedFlow ? <FlowDetail key={selectedFlow.id + selectedFlow.status} flow={selectedFlow} flows={flows} setupVariant={setupVariant}
              listHref={sectionHref('flows', state, {status:selectedFlow.status === 'draft' ? 'draft' : undefined})} onNavigate={navigate}
              onSave={setupVariant ? saveSetupEntry : (entry) => setFlows(items => items.map(item => item.id === entry.id ? entry : item))}
              onAction={(next) => setFlows(next)}
              onEdit={(trigger) => openCreator(selectedFlow, undefined, trigger)} /> : <p>Поток не найден</p>
          ) : offerDetail ? (
            <OfferDetail key={`${offerPath}:${initialOfferTab ?? ''}`} entry={offerDetail} initialTab={initialOfferTab}
              catalogHref={sectionHref('offers', state)} onNavigate={navigate}
              activityHref={(id, params) => sectionHref(id, state, params)}
              onCreateFlow={(trigger) => openSetup('flow', trigger, offerDetail.offer.id)} onContact={inbox.addTicket} />
          ) : (
            <section className="preview-section-content" data-section={section.id}>
              <header className="back-heading">
                {activityOfferHref && <BackLink href={activityOfferHref} label="Назад к офферу" onClick={navigate} />}
                <h1>{sectionTitle}</h1>
              </header>
              {activityOffer && (section.id === 'leads' || section.id === 'flows') ? (
                <OfferActivity entry={activityOffer} section={section.id} search={params}
                  activityHref={(id, params) => sectionHref(id, state, params)} onNavigate={navigate} />
              ) : section.id === 'flows' ? (
                <FlowList key={`${moderation}:${params.get('status')}:${draftSaveCount}`} flows={flows} setFlows={setFlows}
                  hasHistory={!moderation} flowCreationCount={flowCreationCount}
                  initialStatus={params.get('status') === 'draft' ? 'draft' : 'active'}
                  onOpen={(flow) => {
                    history.pushState(null, '', sitePath(`/preview/flows/${flow.id}${state === 'ok' ? '' : '?state=' + state}`))
                    setPathname(readPath())
                    setSearch(location.search)
                    window.scrollTo(0, 0)
                  }}
                  onCreate={(trigger) => openCreator(undefined, undefined, trigger)}
                  onEdit={(flowEntry, trigger) => {
                    openCreator(flowEntry, undefined, trigger)
                  }} />
              ) : section.id === 'offers' ? (
                <OfferDirectory key={pathname} multipleProjects={multipleProjects} motionPreview={motionPreview} onCreateFlow={(offer, trigger) => openSetup('flow', trigger, offer)}
                  requestedOffers={requestedOffers}
                  onNavigate={navigate}
                  onRequest={createRequestTicket}
                />
              ) : section.id === 'statistics' ? (
                <Suspense fallback={<p role="status">Загрузка…</p>}>
                  <StatisticsReport key={search} hasHistory={!moderation} flowId={params.get('flow') ?? undefined} flowEntry={flows.find((flow) => flow.id === params.get('flow'))} />
                </Suspense>
              ) : section.id === 'tickets' ? (
                <>
                  {selectedTicket && <TicketDetails number={selectedTicket} controller={inbox} backHref={sectionHref('tickets', state)} onNavigate={navigate} />}
                  <EventsDialog label="Открыть тикеты" trigger={<Button />} controller={inbox} moderation={moderation} initialFilter="tickets">Открыть тикеты</EventsDialog>
                </>
              ) : (
                <p>Раздел в разработке</p>
              )}
            </section>
          )}
          {!setupVariant && <div className="preview-state-control">
            <label htmlFor="preview-state">Состояние</label>
            <NativeSelect id="preview-state" className="min-w-0 max-w-full" size="sm" value={section.id === 'offers' && multipleProjects ? 'offers_multiple_projects' : state} onChange={(event) => changeState(event.target.value as DashboardState | 'offers_multiple_projects')}>
              {Object.entries(states).map(([key, label]) => <NativeSelectOption key={key} value={key}>{label}</NativeSelectOption>)}
              {section.id === 'offers' && <NativeSelectOption value="offers_multiple_projects">Офферы, несколько проектов</NativeSelectOption>}
            </NativeSelect>
          </div>}
        </main>
      </div>
      <Drawer open={creatorOpen} onOpenChange={(open) => { if (!open) closeCreator() }}>
        {creator && <DrawerContent finalFocus={creatorTrigger}>
          {(!editingFlow || editingFlow.offers) ? <BasicFlowCreator key={creator.key}
            entry={editingFlow ?? {id:nextFlowId(flows),name:'',source:'',offer:'',date:today(),status:'draft'}}
            offerId={creator.offerId} onSave={saveEntry} onFinish={finishBasics} onExit={closeCreator} /> : <FlowCreator key={creator.key} flows={flows} draftId={creator.draftId} offerId={creator.offerId}
            moderation={moderation}
            onSave={(entry) => setFlows((items) => [...items.filter((item) => item.id !== entry.id), entry])}
            onExit={closeCreator}
            onLaunch={(flow) => {
              setSetupProgress((previous) => ({ ...previous, flow }))
              setFlowCreationCount((count) => count + 1)
            }} />}
        </DrawerContent>}
      </Drawer>
      <DashboardSetupDialog action={setup?.action ?? null} requestedOffer={setup?.requestedOffer} chooseOffer={setup?.chooseOffer}
        flowEntry={setup?.flowEntry} progress={setupProgress} onSave={saveSetup} onClose={() => setSetup(null)} finalFocus={setupTrigger} />
    </div>
  )
}
