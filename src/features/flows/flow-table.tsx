import { Copy, Ellipsis, UserRound } from 'lucide-react'
import { useRef } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { SortableTableHead, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHeader } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatDate } from '@/lib/date-format'

import { flowActionLabels, flowTools, signalLabels, type Flow, type FlowAction } from './flows-data'

export const flowColumns = { date: 'Дата', scenario: 'Сценарий', tool: 'Инструмент', phone: 'Телефон', link: 'Ссылка' } as const
export type FlowColumn = keyof typeof flowColumns
export type FlowSortKey = 'date' | 'name' | 'tool'
export type FlowSort = { key: FlowSortKey; direction: 1 | -1 }

const empty = <span className="text-muted-foreground">—</span>

function FlowSignals({ flow }: { flow: Flow }) {
  if (flow.status !== 'archive' && flow.signals?.length) {
    return <div className="flow-signals">
      {flow.signals.map((signal) => (
        <Badge key={signal} className="flow-signal" variant={signal === 'phone' || signal === 'risk' ? 'destructive' : 'secondary'}>
          {signalLabels[signal]}
        </Badge>
      ))}
    </div>
  }
  return flow.status === 'active' ? <Badge className="flow-signal-ok" variant="secondary">В порядке</Badge> : empty
}

function FlowScenario({ scenario }: { scenario: Flow['scenario'] }) {
  if (!scenario) return empty
  return (
    <>
      <span className="flow-scenario-label">{scenario}</span>
      <Tooltip>
        <TooltipTrigger render={<Button type="button" className="flow-scenario-icon" variant="ghost" size="icon-sm" />}
          aria-label={scenario}>
          {scenario === 'Компания' ? <FixlyIcon name="company" /> :
            <UserRound aria-hidden="true" data-fixly-icon="user" data-icon-size="inline" />}
        </TooltipTrigger>
        <TooltipContent>{scenario}</TooltipContent>
      </Tooltip>
    </>
  )
}

const flowStatusLabels = { active: 'Подключён', draft: 'Незавершённый', archive: 'В архиве' } as const

export function FlowTable({ rows, columns, selected, sort, showStatus, onSort, onSelect, onSelectPage, onCopy, onOpen, onEdit, onAction }: {
  rows: Flow[]
  columns: ReadonlySet<FlowColumn>
  selected: readonly string[]
  sort: FlowSort
  showStatus: boolean
  onSort: (sort: FlowSort) => void
  onSelect: (ids: string[], checked: boolean) => void
  onSelectPage: (checked: boolean) => void
  onCopy: (flow: Flow) => void
  onOpen: (flow: Flow, trigger: HTMLElement) => void
  onEdit: (flow: Flow, trigger: HTMLElement) => void
  onAction: (action: FlowAction, ids: string[], trigger: HTMLElement | null) => void
}) {
  const pageCount = rows.filter(({ id }) => selected.includes(id)).length

  function sortHeading(key: FlowSortKey, label: string) {
    return (
      <SortableTableHead direction={sort.key === key ? sort.direction : undefined}
        onSort={(direction) => onSort({ key, direction })}>{label}</SortableTableHead>
    )
  }

  return (
    <Table aria-label="Список потоков" className="flow-table" rowStyle="cards" mobileLayout="cards" data-selecting={selected.length > 0 || undefined}>
      <TableHeader>
        <TableRow>
          <TableHead scope="col" className="flow-select-cell">
            <Checkbox variant="white" aria-label="Выбрать все потоки на странице" checked={pageCount === rows.length}
              indeterminate={pageCount > 0 && pageCount < rows.length} onCheckedChange={onSelectPage} />
          </TableHead>
          {sortHeading('name', 'Название')}
          {columns.has('date') && sortHeading('date', flowColumns.date)}
          {columns.has('scenario') && <TableHead scope="col">{flowColumns.scenario}</TableHead>}
          {columns.has('tool') && sortHeading('tool', flowColumns.tool)}
          {columns.has('phone') && <TableHead scope="col">{flowColumns.phone}</TableHead>}
          {columns.has('link') && <TableHead scope="col">{flowColumns.link}</TableHead>}
          <TableHead scope="col">Сигналы</TableHead>
          <TableHead scope="col" className="flow-actions-cell"><span className="sr-only">Действия</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody role="rowgroup">
        {rows.map((flow) => (
          <TableRow key={flow.id} role="row" className="hover:bg-transparent" data-state={selected.includes(flow.id) ? 'selected' : undefined}
            onClick={({ target, currentTarget }) => {
              if (!(target instanceof Element) || !currentTarget.contains(target) ||
                target.closest('a, button, input, [role="checkbox"]')) return
              const trigger = currentTarget.querySelector<HTMLButtonElement>('.flow-name-button')
              if (trigger) onOpen(flow, trigger)
            }}>
            <TableCell role="cell" className="flow-select-cell">
              <Checkbox aria-label={`Выбрать поток «${flow.name}»`} checked={selected.includes(flow.id)}
                onCheckedChange={(checked) => onSelect([flow.id], checked)} />
            </TableCell>
            <TableRowHeader role="rowheader" className="flow-name-cell">
              <button type="button" className="flow-name-button" onClick={(event) => onOpen(flow, event.currentTarget)}>
                {flow.name}
              </button>
              <span className="flow-id">
                #{flow.id}{showStatus && ` · ${flowStatusLabels[flow.status]}`}
                {flow.status === 'draft' && flow.draftProgress && ` · ${flow.draftProgress}`}
              </span>
            </TableRowHeader>
            {columns.has('date') && <TableCell role="cell" mobileLabel={flowColumns.date}>
              <time className="flow-date" dateTime={flow.date}>{formatDate(flow.date)}</time>
            </TableCell>}
            {columns.has('scenario') && <TableCell role="cell" mobileLabel={flowColumns.scenario}><FlowScenario scenario={flow.scenario} /></TableCell>}
            {columns.has('tool') && <TableCell role="cell" mobileLabel={flowColumns.tool}>{flowTools(flow)}</TableCell>}
            {columns.has('phone') && <TableCell role="cell" mobileLabel={flowColumns.phone}>
              {flow.phones?.length ? (
                <div className="flow-phone">
                  <span>{flow.phones[0]}</span>
                  {flow.phones.length > 1 && <Tooltip>
                    <TooltipTrigger render={<Button type="button" variant="secondary" size="xs" />}
                      aria-label={flow.phones.slice(1).join(', ')}>+{flow.phones.length - 1}</TooltipTrigger>
                    <TooltipContent>{flow.phones.slice(1).join(', ')}</TooltipContent>
                  </Tooltip>}
                </div>
              ) : empty}
            </TableCell>}
            {columns.has('link') && <TableCell role="cell" mobileLabel={flowColumns.link}>
              {flow.status === 'draft' ? <span className="text-muted-foreground">После запуска</span> : (
                <>
                <Button type="button" variant="link" className="flow-copy-text h-auto p-0 [--button-font:var(--type-14)]" aria-label={`Копировать ссылку потока «${flow.name}»`} onClick={() => onCopy(flow)}>Копировать</Button>
                <Tooltip>
                  <TooltipTrigger render={<Button type="button" variant="ghost" size="icon-sm" className="flow-copy-icon" />}
                    aria-label={`Копировать ссылку потока «${flow.name}»`} onClick={() => onCopy(flow)}>
                    <Copy aria-hidden="true" data-fixly-icon="copy" data-icon-size="inline" />
                  </TooltipTrigger>
                  <TooltipContent>Копировать ссылку</TooltipContent>
                </Tooltip>
                </>
              )}
            </TableCell>}
            <TableCell role="cell" mobileLabel="Сигналы"><FlowSignals flow={flow} /></TableCell>
            <TableCell role="cell" className="flow-actions-cell">
              <FlowMenu flow={flow} selected={selected.includes(flow.id)}
                onSelect={(checked) => onSelect([flow.id], checked)} onEdit={onEdit} onAction={onAction} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function FlowMenu({ flow, selected, onSelect, onEdit, onAction }: {
  flow: Flow
  selected: boolean
  onSelect: (checked: boolean) => void
  onEdit: (flow: Flow, trigger: HTMLElement) => void
  onAction: (action: FlowAction, ids: string[], trigger: HTMLElement | null) => void
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const editLabel = flow.status === 'draft' ? 'Продолжить настройку' : 'Редактировать'
  const moveAction = flow.status === 'archive' ? 'restore' : 'archive'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger ref={trigger} render={<Button type="button" variant="ghost" size="icon-sm" />}
        aria-label={`Действия потока «${flow.name}»`}>
        <Ellipsis aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="menu-surface w-max">
        <DropdownMenuGroup>
          <DropdownMenuItem className="flow-menu-select" onClick={() => onSelect(!selected)}>
            {selected ? 'Снять выбор' : 'Выбрать'}
          </DropdownMenuItem>
          {flow.status !== 'archive' && (
            <DropdownMenuItem onClick={(event) => onEdit(flow, trigger.current ?? event.currentTarget)}>{flow.basicsComplete ? 'Редактировать' : editLabel}</DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => onAction('duplicate', [flow.id], trigger.current)}>
            {flowActionLabels.duplicate}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAction(moveAction, [flow.id], trigger.current)}>
            {flowActionLabels[moveAction]}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
