import { useEffect, useId, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Plus, SlidersHorizontal } from 'lucide-react'

import { Chevron } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { CompactFilterDrawer } from '@/components/ui/compact-filter-drawer'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TablePagination } from '@/components/ui/pagination'
import { SearchSpinner } from '@/components/ui/spinner'
import { Skeleton } from '@/components/ui/skeleton'
import { Toaster, useToast } from '@/components/ui/toast'
import { formatCount } from '@/lib/number-format'
import { useDemoSearch } from '@/lib/use-demo-search'
import '@/styles/flows.css'

import { applyFlowAction, demoFlowIds, flowActionLabels, flowLink, flowListTabKeys, flowListTabs, flowTools, getFlowListTab, rememberDeletedFlowIds, type Flow, type FlowAction, type FlowListTab } from './flows-data'
import { FlowTable, flowColumns, type FlowColumn, type FlowSort } from './flow-table'

const defaultTab = 'active'
const columnKeys = Object.keys(flowColumns) as FlowColumn[]
const flowCountForms = ['поток', 'потока', 'потоков'] as const
const defaultSort: FlowSort = { key: 'date', direction: -1 }
const sortOptions = [
  { label: 'Сначала новые', sort: defaultSort },
  { label: 'Сначала ранние', sort: { key: 'date', direction: 1 } },
  { label: 'Название А–Я', sort: { key: 'name', direction: 1 } },
  { label: 'Название Я–А', sort: { key: 'name', direction: -1 } },
  { label: 'Инструмент А–Я', sort: { key: 'tool', direction: 1 } },
  { label: 'Инструмент Я–А', sort: { key: 'tool', direction: -1 } },
] as const

const collator = new Intl.Collator('ru', { numeric: true })

type FlowListProps = {
  tab: FlowListTab
  onTabChange: (tab: FlowListTab) => void
  flows: Flow[]
  setFlows: Dispatch<SetStateAction<Flow[]>>
  onOpen: (flow: Flow) => void
  onCreate: (trigger: HTMLElement) => void
  onEdit: (flow: Flow, trigger: HTMLElement) => void
  hasHistory: boolean
  flowCreationCount: number
}

export function FlowList(props: FlowListProps) {
  return <Toaster position="center" className="flows-toast-viewport"><FlowListContent {...props} /></Toaster>
}

function FlowListContent({ tab, onTabChange, flows, setFlows, onOpen, onCreate, onEdit, hasHistory, flowCreationCount }: FlowListProps) {
  const toast = useToast()
  const selectionToastId = useId()
  const { query, setQuery, isSearching } = useDemoSearch()
  const [flowFilter, setFlowFilter] = useState<string[]>([])
  const [columns, setColumns] = useState(() => new Set(columnKeys))
  const showLink = tab === 'archive'
  const availableColumns = columnKeys.filter(key =>
    !(tab === 'draft' && key === 'phone') && (key !== 'link' || showLink)
  )
  const visibleColumns = new Set(availableColumns.filter(key => columns.has(key)))
  const [selected, setSelected] = useState<string[]>([])
  const [sort, setSort] = useState(defaultSort)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [confirmation, setConfirmation] = useState<{ action: FlowAction; ids: string[] } | null>(null)
  const actionFocus = useRef<HTMLElement | null>(null)
  const createButton = useRef<HTMLButtonElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const previousCreationCount = useRef(flowCreationCount)

  useEffect(() => {
    if (previousCreationCount.current === flowCreationCount) return
    previousCreationCount.current = flowCreationCount
    toast.close(selectionToastId)
    setSelected([])
    onTabChange(defaultTab)
    setQuery('')
    setFlowFilter([])
    setSort(defaultSort)
    setPage(1)
  }, [flowCreationCount, onTabChange, selectionToastId, setQuery, toast.close])

  const visibleFlows = hasHistory ? flows : flows.filter(({ id }) => !demoFlowIds.has(id))
  const tabFlows = visibleFlows.filter((flow) => getFlowListTab(flow) === tab)
  const search = query.trim().toLocaleLowerCase('ru').replace(/^#(?=\d)/, '')
  const results = tabFlows.filter((flow) =>
    (!flowFilter.length || flowFilter.includes(flow.id)) &&
    (!search || `${flow.name} ${flow.id}`.toLocaleLowerCase('ru').includes(search)))
  const sortValue = (flow: Flow) => sort.key === 'tool' ? flowTools(flow) : flow[sort.key]
  results.sort((a, b) => sort.direction * collator.compare(sortValue(a), sortValue(b)) || Number(b.id) - Number(a.id))
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const rows = results.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const pageIds = rows.map(({ id }) => id)
  const selectedOnPage = pageIds.filter((id) => selected.includes(id)).length
  const allOnPageSelected = rows.length > 0 && selectedOnPage === rows.length
  const isFiltered = Boolean(search || flowFilter.length)
  const mobileSort = sortOptions.find(({ sort: option }) => option.key === sort.key && option.direction === sort.direction)

  function ask(action: FlowAction, ids: string[], trigger: HTMLElement | null = null) {
    actionFocus.current = trigger
    const duplicateSelection = action === 'duplicate' && ids.length === 1 && selected.includes(ids[0])
    setConfirmation({ action, ids: duplicateSelection ? selected : ids })
  }

  function changeSelection(ids: string[]) {
    setSelected(ids)
    if (!ids.length) {
      toast.close(selectionToastId)
      return
    }

    const chosen = visibleFlows.filter(({ id }) => ids.includes(id))
    const archived = chosen.filter(({ status }) => status === 'archive').map(({ id }) => id)
    const unarchived = chosen.filter(({ status }) => status !== 'archive').map(({ id }) => id)
    const drafts = chosen.filter((flow) => getFlowListTab(flow) === 'draft').map(({ id }) => id)
    const actions: { label: string; onClick: () => void }[] = [
      { label: flowActionLabels.duplicate, onClick: () => ask('duplicate', ids) },
    ]
    if (unarchived.length) actions.push({ label: flowActionLabels.archive, onClick: () => ask('archive', unarchived) })
    if (archived.length) actions.push({ label: flowActionLabels.restore, onClick: () => ask('restore', archived) })
    if (drafts.length) actions.push({ label: flowActionLabels.delete, onClick: () => ask('delete', drafts) })

    toast.add({
      id: selectionToastId, type: 'selection', title: `Выбрано: ${ids.length}`, timeout: 0,
      onClose: () => setSelected([]),
      data: {
        closeLabel: 'Снять выбор',
        actions,
      },
    })
  }

  function selectRows(ids: string[], checked: boolean) {
    changeSelection(checked ? [...new Set([...selected, ...ids])] : selected.filter((id) => !ids.includes(id)))
  }

  function resetResults() {
    changeSelection([])
    setPage(1)
  }

  function changeTab(value: FlowListTab) {
    onTabChange(value)
    setFlowFilter([])
    resetResults()
  }

  function toggleColumn(key: FlowColumn, checked: boolean) {
    const next = new Set(columns)
    if (checked) next.add(key)
    else next.delete(key)
    setColumns(next)
  }

  function changeSort(next: FlowSort) {
    setSort(next)
    setPage(1)
  }

  async function copyFlow(flow: Flow, field: 'link' | 'id' = 'link') {
    const value = field === 'id' ? flow.id : flowLink(flow)
    try {
      await navigator.clipboard.writeText(value)
      toast.add({ id: 'flows-feedback', type: 'success', title: field === 'id' ? 'Номер потока скопирован' : 'Ссылка скопирована', timeout: 5000 })
    } catch {
      toast.add({ id: 'flows-feedback', type: 'error', title: field === 'id' ? 'Не удалось скопировать номер потока' : 'Не удалось скопировать ссылку', description: value })
    }
  }

  function confirm() {
    if (!confirmation) return
    const { action, ids } = confirmation
    if (action === 'delete') {
      rememberDeletedFlowIds(ids)
      setFlowFilter((previous) => previous.filter((id) => !ids.includes(id)))
    }
    setFlows((previous) => applyFlowAction(previous, action, ids))
    if (action === 'duplicate' && tab === 'active') {
      changeTab('unfinished')
      setQuery('')
      setSort(defaultSort)
    } else {
      changeSelection([])
      setPage(currentPage)
    }
    setConfirmation(null)
    const title = {
      duplicate: ids.length === 1 ? 'Копия потока создана' : 'Копии потоков созданы',
      archive: ids.length === 1 ? 'Поток архивирован' : 'Потоки архивированы',
      restore: 'Возвращено из архива',
      delete: ids.length === 1 ? 'Черновик удалён' : 'Черновики удалены',
    }[action]
    toast.add({ id: 'flows-feedback', type: 'success', title })
  }

  function finalFocus() {
    return actionFocus.current?.isConnected ? actionFocus.current : createButton.current
  }

  const confirmationFlowName = confirmation?.ids.length === 1
    ? flows.find(({ id }) => id === confirmation.ids[0])?.name
    : undefined
  const confirmationCopy = confirmation && {
    duplicate: [`Дублировать ${formatCount(confirmation.ids.length, flowCountForms)}?`,
      'Номера телефонов в копиях можно подключить при настройке', 'Дублировать'],
    archive: [`Архивировать ${formatCount(confirmation.ids.length, flowCountForms)}?`,
      'Активные потоки перестанут принимать заявки. Их можно будет вернуть из архива', flowActionLabels.archive],
    restore: ['Вернуть из архива?', 'Потоки вернутся к прежнему статусу.', 'Вернуть'],
    delete: [
      confirmation.ids.length === 1 ? 'Удалить поток?' : `Удалить ${formatCount(confirmation.ids.length, flowCountForms)}?`,
      confirmationFlowName
        ? `Черновик «${confirmationFlowName}» будет удалён без возможности восстановления.`
        : confirmation.ids.length === 1
          ? 'Черновик будет удалён без возможности восстановления.'
          : 'Выбранные черновики будут удалены без возможности восстановления.',
      flowActionLabels.delete,
    ],
  }[confirmation.action]

  const flowPicker = (hideLabel = false) => (
    <DropdownMenuSelect label="Потоки" hideLabel={hideLabel} fullWidth multiple
      allLabel="Все потоки" disabled={!tabFlows.length} countForms={flowCountForms} countSingle
      options={tabFlows.map(({ id, name }) => ({ value: id, label: `${name} #${id}` }))}
      value={flowFilter} onValueChange={(ids) => { setFlowFilter(ids); resetResults() }} />
  )

  return (
    <Tabs className="flow-list" value={tab} onValueChange={(value) => changeTab(value as FlowListTab)}>
      <div className="flow-toolbar mobile-sticky-filters" role="group" aria-label="Фильтры и действия">
        <TabsList className="flow-toolbar-tabs" variant="inverted" aria-label="Статус потока" activateOnFocus={false}>
          {flowListTabKeys.map((key) => <TabsTrigger key={key} value={key}>{flowListTabs[key].label}</TabsTrigger>)}
        </TabsList>
        <div className="flow-toolbar-search">
          <Input variant="search" aria-label="Название или ID потока" placeholder="Название или ID" value={query}
            onValueChange={(value) => { setQuery(value); resetResults() }} />
        </div>
        <div className="flow-toolbar-filters">
          <div className="flow-toolbar-flow">{flowPicker(true)}</div>
        </div>
        <div className="flow-toolbar-actions">
          <Button ref={createButton} className="flow-toolbar-create" aria-label="Создать поток" onClick={(event) => onCreate(event.currentTarget)}>
            <Plus data-icon="inline-start" /> <span className="flow-create-label">Создать поток</span>
          </Button>
          <div className="flow-toolbar-compact">
            <CompactFilterDrawer title="Фильтры таблицы"
              active={tab !== defaultTab || flowFilter.length > 0 || sort.key !== defaultSort.key || sort.direction !== defaultSort.direction}
              onReset={() => {
                changeTab(defaultTab)
                setSort(defaultSort)
              }}>
              <DropdownMenuSelect label="Состояние" fullWidth value={tab}
                options={flowListTabKeys.map((value) => ({ value, label: flowListTabs[value].label }))}
                onValueChange={(value) => changeTab(value as FlowListTab)} />
              <DropdownMenuSelect label="Сортировка" fullWidth value={mobileSort?.label ?? ''}
                options={sortOptions.map(({ label }) => label)} onValueChange={(value) => {
                  const next = sortOptions.find(({ label }) => label === value)
                  if (next) changeSort(next.sort)
                }} />
              {flowPicker()}
            </CompactFilterDrawer>
          </div>
          <div className="flow-toolbar-columns">
            <DropdownMenu>
              <DropdownMenuTrigger render={<IconButton />} aria-label="Колонки"><SlidersHorizontal aria-hidden="true" data-fixly-icon="columns" data-icon-size="large" /></DropdownMenuTrigger>
              <DropdownMenuContent className="menu-surface w-max" align="end">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Показывать колонки</DropdownMenuLabel>
                  {availableColumns.map((key) => (
                    <DropdownMenuCheckboxItem key={key} label={flowColumns[key]} checked={columns.has(key)}
                      onCheckedChange={(checked) => toggleColumn(key, checked)}>{flowColumns[key]}</DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <TabsContent value={tab} className="flow-results">
      {!isSearching && rows.length ? (
        <section className="preview-analytics flow-table-panel" aria-label="Результаты">
          <div className="flow-compact-controls">
            <label>
              <Checkbox variant="white" checked={allOnPageSelected} indeterminate={selectedOnPage > 0 && !allOnPageSelected}
                onCheckedChange={() => allOnPageSelected ? changeSelection([]) : selectRows(pageIds, true)} />
              <span>{allOnPageSelected ? 'Снять всё' : 'Выбрать всё'}</span>
            </label>
          </div>
          <FlowTable rows={rows} columns={visibleColumns} selected={selected} sort={sort}
            showSignals={tab === 'active'}
            onSort={changeSort}
            onSelect={selectRows} onSelectPage={(checked) => selectRows(pageIds, checked)} onCopy={copyFlow}
            onCopyId={(flow) => copyFlow(flow, 'id')}
            onOpen={(flow, trigger) => {
              if (getFlowListTab(flow) === 'draft') {
                onEdit(flow, trigger)
                return
              }
              onOpen(flow)
            }} onEdit={onEdit} onAction={ask} />
          <div className="flow-pagination">
            <span className="flow-result-count">Потоков: {results.length}</span>
            <TablePagination page={currentPage} count={pageCount} onChange={setPage} />
            <div className="flow-page-size">
              <span>На странице</span>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button type="button" variant="white" size="sm-regular" />}
                  aria-label={`Потоков на странице: ${pageSize}`}>
                  {pageSize}<Chevron direction="down" data-menu-chevron="" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="menu-surface w-max min-w-(--anchor-width)">
                  <DropdownMenuRadioGroup aria-label="Потоков на странице" value={String(pageSize)}
                    onValueChange={(value) => { setPageSize(Number(value)); setPage(1) }}>
                    {[5, 10, 20].map((size) => (
                      <DropdownMenuRadioItem key={size} value={String(size)} closeOnClick>{size}</DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </section>
      ) : (
        <Card className="flow-empty relative" aria-busy={isSearching || undefined}>
          <CardContent>
            <div className="flow-empty-preview" aria-hidden="true">
              {[1, 2, 3].map((index) => <div key={index}><Skeleton /><Skeleton /><Skeleton /></div>)}
            </div>
            {isSearching && <SearchSpinner />}
            {!isSearching && <div className="flow-empty-message">
              <p className="empty-state-message" role="status">{isFiltered ? 'По заданным фильтрам ничего не найдено' :
                tab === defaultTab && !hasHistory ? 'Создайте первый поток, чтобы принимать заявки' : flowListTabs[tab].empty}</p>
              {isFiltered && <Button onClick={() => { setQuery(''); setFlowFilter([]); resetResults() }}>Сбросить фильтры</Button>}
            </div>}
          </CardContent>
        </Card>
      )}

      </TabsContent>

      <Dialog open={Boolean(confirmation)} onOpenChange={(open) => { if (!open) setConfirmation(null) }}>
        {confirmation && confirmationCopy && <DialogContent finalFocus={finalFocus}
          initialFocus={confirmation.action === 'delete' ? cancelButton : undefined}>
          <DialogHeader>
            <DialogTitle>{confirmationCopy[0]}</DialogTitle>
            <DialogDescription>{confirmationCopy[1]}</DialogDescription>
          </DialogHeader>
          {confirmation.action === 'restore' && (
            <p>{confirmation.ids.length === 1 ? confirmationFlowName : `Выбрано: ${confirmation.ids.length}`}</p>
          )}
          <DialogFooter>
            <DialogClose ref={cancelButton} render={<Button variant="secondary" />}>Отмена</DialogClose>
            <Button onClick={confirm}>{confirmationCopy[2]}</Button>
          </DialogFooter>
        </DialogContent>}
      </Dialog>
    </Tabs>
  )
}
