import { useContentTransition } from '@/lib/use-content-transition'
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'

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
import { PhoneAlerts } from '@/features/flows/phone-alerts'
import { FlowCreator } from '@/features/flows/flow-creator'
import { FlowDetail } from '@/features/flows/flow-detail'
import { BasicFlowCreator } from '@/features/flows/connection-preview'
import { FlowCreationPage } from '@/features/flows/flow-creation-page'
import { FlowList } from '@/features/flows/flow-list'
import { AvitoAccounts } from '@/features/flows/avito-accounts'
import { AvitoContext, accountFlows, accountStorage, assignedAds, demoAccounts, listings, loadAccounts, loadAvitoFlow, saveAvitoSelection, type AvitoAccount } from '@/features/flows/avito-data'
import { syncPhoneDirectory } from '@/features/flows/phone-pool'
import { loadActiveChannels, normalizeStoredFlow, releaseExpiredLines, demoFlows, replaceVerificationFlows, flowListTabKeys, getFlowListTab, nextFlowId, snippetSilenceLimit, type Flow, type FlowListTab } from '@/features/flows/flows-data'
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

const flowStorage = 'fixly-preview-flows-v1'
const verificationFlowsStorage = 'fixly-verification-flows-v1'

// Локальные копии восстановленных потоков дополняют список в новых вкладках.
// Сохранённые в текущей вкладке изменения всегда имеют приоритет.
function includeRecoveredFlows(items: Flow[]): Flow[] {
  if (!import.meta.env.DEV) return items
  const recovered: Flow[] = []
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith('fixly-local-restore-')) continue
      const flow: Flow | null = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (flow?.status === 'active' && key === 'fixly-local-restore-' + flow.id &&
          !items.some(item => item.id === flow.id)) recovered.push(flow)
    }
  } catch { /* Хранилище браузера может быть недоступно. */ }
  return recovered.length ? [...items, ...recovered] : items
}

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
  const flowListTab = flowListTabKeys.find(tab => tab === params.get('status')) ?? 'active'
  const editFlowParameters = params.get('edit') === 'parameters'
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
  const [accounts,setAccounts] = useState(() => {
    const saved = loadAccounts()
    const sample = demoAccounts[0]
    return sessionStorage.getItem(verificationFlowsStorage) || saved.some(account => account.id === sample.id)
      ? saved
      : [...saved, sample]
  })
  useEffect(() => {sessionStorage.setItem(accountStorage,JSON.stringify(accounts))}, [accounts])
  const [flows, setFlows] = useState<Flow[]>(() => {
    try {
      const saved: Flow[] | null = JSON.parse(sessionStorage.getItem(flowStorage) ?? 'null')
      const version = sessionStorage.getItem(verificationFlowsStorage)
      const items = !saved ? demoFlows : version ? saved : replaceVerificationFlows(saved)
      return includeRecoveredFlows(items).map(flow => {
        const stored = normalizeStoredFlow(loadAvitoFlow(flow, accounts))
        return loadActiveChannels(releaseExpiredLines(stored, Date.now()), version === '1')
      })
    }
    catch { return [...demoFlows] }
  })
  useEffect(() => {
    const deadlines = flows.flatMap(flow => flow.status === 'draft'
      ? flow.connection?.lines?.flatMap(line => line.expires ? [line.expires] : []) ?? [] : [])
    if (!deadlines.length) return
    const timer = window.setTimeout(() => {
      const now = Date.now()
      setFlows(items => items.map(flow => releaseExpiredLines(flow, now)))
    }, Math.max(0, Math.min(...deadlines) - Date.now()))
    return () => window.clearTimeout(timer)
  }, [flows])
  useEffect(() => {
    syncPhoneDirectory(flows)
    sessionStorage.setItem(flowStorage, JSON.stringify(flows))
    sessionStorage.setItem(verificationFlowsStorage, '2')
  }, [flows])
  const setupVariant = flowSetupPages.find(page => page.path === pathname)?.variant
  const setupKey = setupVariant && 'fixly-flow-setup-' + setupVariant
  const savedSetupId = setupKey && sessionStorage.getItem(setupKey)
  const selectedFlowId = /^\/preview\/flows\/([0-9]+)$/.exec(pathname)?.[1]
  const selectedFlow = setupVariant
    ? flows.find(flow => flow.id === savedSetupId && flow.status === 'draft' && flow.source !== 'Авито') ?? sampleDraft(nextFlowId(flows))
    : flows.find(flow => flow.id === selectedFlowId)
  const [flowCreationCount, setFlowCreationCount] = useState(0)
  const [draftSaveCount, setDraftSaveCount] = useState(0)
  const [creator, setCreator] = useState<{ key: number; draftId: string | null; offerId: string | null; avitoAccount?:string } | null>(() =>
    creating ? { key: Date.now(), draftId: params.get('draft'), offerId: params.get('offer') } : null)
  const [creatorOpen, setCreatorOpen] = useState(creating)
  const creatorTrigger = useRef<HTMLElement>(null)
  const setupTrigger = useRef<HTMLElement>(null)
  const [lastCheck, setLastCheck] = useState(Date.now)
  useEffect(() => {
    const now = Date.now()
    const deadlines = flows.flatMap(flow => flow.connection?.snippetVisits ? [flow.connection.snippetVisits.last + snippetSilenceLimit] : [])
    const next = Math.min(...deadlines.filter(time => time > now))
    if (Number.isFinite(next)) {
      const timer = window.setTimeout(() => setLastCheck(Date.now()), next - now + 1)
      return () => window.clearTimeout(timer)
    }
  }, [flows, lastCheck])
  const inbox = useDashboardEvents(true, flows)
  const [requestedOffers, setRequestedOffers] = useState<ReadonlySet<string>>(() => new Set())
  const moderation = state === 'moderation'

  const changeFlowListTab = useCallback((tab: FlowListTab) => {
    const url = new URL(location.href)
    if (tab === 'active') url.searchParams.delete('status')
    else url.searchParams.set('status', tab)
    history.replaceState(history.state, '', url)
    setSearch(url.search)
  }, [])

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

  function openCreator(flow?: Flow, offer?: string, trigger?: HTMLElement, avitoAccount?:string) {
    if (flow && (flow.status === 'active' || getFlowListTab(flow) === 'unfinished')) {
      showFlow(flow, true)
      return
    }
    creatorTrigger.current = trigger ?? null
    setCreator({ key: Date.now(), avitoAccount, draftId: flow?.id ?? null, offerId: offer ?? null })
    setCreatorOpen(true)
  }

  const showFlow = useCallback((entry: Flow, editParameters = false) => {
    const query = new URLSearchParams()
    if (state !== 'ok') query.set('state', state)
    if (editParameters) {
      query.set('tab', 'parameters')
      query.set('edit', 'parameters')
    }
    history[creating || setupVariant || selectedFlowId === entry.id ? 'replaceState' : 'pushState'](null, '', sitePath(`/preview/flows/${entry.id}${query.size ? '?' + query : ''}`))
    setPathname(readPath())
    setSearch(location.search)
    window.scrollTo(0, 0)
  }, [creating, setupVariant, selectedFlowId, state])

  function endParametersEdit() {
    if (!editFlowParameters) return
    const url = new URL(location.href)
    url.searchParams.delete('edit')
    history.replaceState(history.state, '', url)
    setSearch(url.search)
  }
  const editingFlow = setupVariant && selectedFlow?.id === creator?.draftId
    ? selectedFlow
    : flows.find(f => f.id === creator?.draftId)
  const redirectParametersEditor = creating && creatorOpen && editingFlow && getFlowListTab(editingFlow) === 'unfinished'
  useEffect(() => {
    if (!redirectParametersEditor || !editingFlow) return
    showFlow(editingFlow, true)
    setCreatorOpen(false)
  }, [redirectParametersEditor, editingFlow, showFlow])
  function saveSetupEntry(entry: Flow) {
    if (setupKey) sessionStorage.setItem(setupKey, entry.id)
    saveEntry(entry)
    if (entry.status === 'active') showFlow(entry)
  }

  function updateAccount(account:AvitoAccount, remove = false) {
    setAccounts(previous => {
      if (remove) return previous.filter(item => item.id !== account.id)
      if (!previous.some(item => item.id === account.id)) return [...previous,account]
      return previous.map(item => item.id === account.id ? account : item)
    })
    setFlows(previous => previous.map(item => {
      if (item.connection?.avitoAccount !== account.id) return item
      const changes = remove ? {avitoAccount:undefined,avitoAds:[],avitoAll:false} : {}
      return {...item, connection:{...item.connection,...changes,avitoConnected:!remove && !account.offline}}
    }))
  }

  function prepareDemoListings(account: AvitoAccount, flow: Flow) {
    const linked = accountFlows(flows, account)
    const taken = new Set(linked.flatMap(item => assignedAds(item, account)))
    if (linked.some(item => item.connection?.avitoAll)) return
    if (taken.size > 0 && taken.size < account.count) return
    const count = Math.max(account.count, taken.size + (taken.size > 0 ? 1 : 3), 6)
    const prepared = {...account, count}
    updateAccount(prepared)
    if (taken.size > 0) return

    const free = listings(prepared).filter(ad => !taken.has(ad.id))
    const occupiedIds = [free[0].id, free[2].id]
    setFlows(items => [...items, {
      id:nextFlowId(items), name:account.name + ' · сервис', date:today(),
      source:'Авито', offer:flow.offer, scenario:flow.scenario, status:'active', basicsComplete:true,
      connection:{avitoAccount:account.id, avitoConnected:true, avitoAds:occupiedIds},
    }])
  }

  function saveFlow(items:Flow[], entry:Flow) {
    const account = accounts.find(item => item.id === entry.connection?.avitoAccount)
    if (account && entry.source === 'Авито' && entry.connection?.avitoAds) {
      return saveAvitoSelection(items,entry,account)
    }
    return items.map(item => item.id === entry.id ? entry : item)
  }

  function saveEntry(entry:Flow) {
    setFlows(items => {
      const updated = items.filter(item => item.id !== entry.id)
      return saveFlow([...updated,entry],entry)
    })
  }
  function saveBasics(entry: Flow, previous?: Flow) {
    if (previous && previous.source !== entry.source) {
      sessionStorage.removeItem('fixly-source-settings-'+entry.id)
      sessionStorage.removeItem('fixly-source-settings-'+entry.id+'-extras')
      const basicsComplete = previous.status === 'active' || entry.basicsComplete
      entry = {...entry,status:'draft', basicsComplete, connectedTool:undefined, phones:[], phoneTool:undefined, signals:undefined,
        connection:{comment:entry.connection?.comment, customName:entry.connection?.customName},
        draftProgress:basicsComplete ? 'Не подключён' : entry.draftProgress}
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

  function flowListHref(tab: FlowListTab = 'active') {
    return sectionHref('flows', state, { status: tab === 'active' ? undefined : tab })
  }

  function closeCreator(tab?: FlowListTab) {
    setCreatorOpen(false)
    if (tab) {
      const listHref = flowListHref(tab)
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
      setFlows((previous) => [...previous, { ...settings, id: nextFlowId(previous), date, status: 'active', demoStatistics: false }])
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
    <AvitoContext.Provider value={{accounts,updateAccount,prepareDemoListings}}>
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
            <FlowCreationPage key={creationPageMode} mode={creationPageMode} flows={flows} listHref={flowListHref()} unfinishedListHref={flowListHref('unfinished')}
              onNavigate={navigate} saveBasics={saveBasics} onSave={saveEntry} onExit={tab => closeCreator(tab ?? 'unfinished')}
              onLaunch={entry=>{saveEntry(entry);showFlow(entry)}}/>
          ) : selectedFlowId || setupVariant ? (
            selectedFlow ? <FlowDetail key={selectedFlow.id + selectedFlow.status + (params.get('tool') ?? '')} flow={selectedFlow} flows={flows} setupVariant={setupVariant}
              snippetSettings={params.get('tool') === 'snippet'} phoneSettings={params.get('tool') === 'phone'}
              initialTab={(['additional','parameters','connection','statistics'] as const).find(tab => tab === params.get('tab'))}
              initialParametersEdit={editFlowParameters} onEndParametersEdit={endParametersEdit}
              listHref={flowListHref(getFlowListTab(selectedFlow))} onNavigate={navigate}
              onSave={setupVariant ? saveSetupEntry : entry => {
                if (selectedFlow.status === 'draft' && entry.status === 'active') showFlow(entry)
                if (entry.source !== selectedFlow?.source && (entry.source === 'Авито' || selectedFlow?.source === 'Авито')) saveBasics(entry,selectedFlow)
                else setFlows(items => saveFlow(items,entry))
              }}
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
                <FlowList key={`${moderation}:${draftSaveCount}`} flows={flows} setFlows={setFlows}
                  hasHistory={!moderation} flowCreationCount={flowCreationCount}
                  tab={flowListTab} onTabChange={changeFlowListTab}
                  onOpen={showFlow}
                  onCreate={(trigger) => openCreator(undefined, undefined, trigger)}
                  onEdit={(flowEntry, trigger) => {
                    openCreator(flowEntry, undefined, trigger)
                  }} />
              ) : section.id === 'avito' ? (
                <AvitoAccounts initialAccount={params.get('account')} flows={flows} onSave={entry => setFlows(items => saveFlow(items,entry))} onNavigate={navigate}
                  onCreate={(account,trigger) => openCreator(undefined,undefined,trigger,account.id)}/>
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
      <PhoneAlerts flows={flows} viewedFlowId={selectedFlow?.id} onSave={entry => setFlows(items => saveFlow(items,entry))}/>
      <Drawer open={creatorOpen && !redirectParametersEditor} onOpenChange={(open) => { if (!open) closeCreator() }}>
        {creator && <DrawerContent finalFocus={creatorTrigger}>
          {(!editingFlow || editingFlow.status === 'draft' || editingFlow.source === 'Авито' || editingFlow.offers) ? <BasicFlowCreator key={creator.key}
            entry={editingFlow ?? {id:nextFlowId(flows),name:'',source:creator.avitoAccount ? 'Авито' : '',offer:'',date:today(),status:'draft',
              connection:creator.avitoAccount ? {avitoPreferred:creator.avitoAccount} : undefined}}
            offerId={creator.offerId} editingDraft={editingFlow?.status === 'draft'}
            onSave={saveEntry} onFinish={finishBasics} onExit={closeCreator} /> : <FlowCreator key={creator.key} flows={flows} draftId={creator.draftId} offerId={creator.offerId}
            moderation={moderation}
            onSave={(entry) => setFlows((items) => [...items.filter((item) => item.id !== entry.id), entry])}
            onExit={() => closeCreator()}
            onLaunch={(flow) => {
              setSetupProgress((previous) => ({ ...previous, flow }))
              setFlowCreationCount((count) => count + 1)
            }} />}
        </DrawerContent>}
      </Drawer>
      <DashboardSetupDialog action={setup?.action ?? null} requestedOffer={setup?.requestedOffer} chooseOffer={setup?.chooseOffer}
        flowEntry={setup?.flowEntry} progress={setupProgress} onSave={saveSetup} onClose={() => setSetup(null)} finalFocus={setupTrigger} />
    </div>
    </AvitoContext.Provider>
  )
}
