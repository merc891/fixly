import { Copy, Ellipsis, UserRound } from 'lucide-react'
import { useRef } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { PercentBadge } from '@/components/ui/percent-badge'
import { SortableTableHead, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHeader } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { sitePath } from '@/lib/site-path'
import { formatDate } from '@/lib/date-format'

import { flowActionLabels, flowSignals, flowTools, getFlowListTab, isFlowSnippetConnected, supportsFlowSnippet, signalLabels, type Flow, type FlowAction } from './flows-data'

export const flowColumns = { scenario: 'Сценарий', tool: 'Инструмент', phone: 'Телефон', link: 'Ссылка' } as const
const flowIdLabel = 'Номер потока'
export type FlowColumn = keyof typeof flowColumns
export type FlowSortKey = 'date' | 'name' | 'tool'
export type FlowSort = { key: FlowSortKey; direction: 1 | -1 }

const empty = <span className="text-muted-foreground">—</span>

function FlowSignals({ flow }: { flow: Flow }) {
  const signals = flowSignals(flow)
  const needsSnippet = flow.status === 'active' && supportsFlowSnippet(flow.source) && !isFlowSnippetConnected(flow.connection)
  if (flow.status !== 'archive' && (signals.length || needsSnippet)) {
    return <div className="flow-signals">
      {needsSnippet && <Badge variant="outline" className="text-primary" render={<a href={sitePath(`/preview/flows/${flow.id}`)} />}
        aria-label={`Без сниппета · Настроить поток «${flow.name}»`}>Без сниппета</Badge>}
      {signals.map((signal) => (
        <Badge key={signal} render={signal === 'risk' && flow.status === 'active' ? <a href={sitePath(`/preview/flows/${flow.id}`)} /> : undefined}
          className="flow-signal" variant={signal === 'phone' || signal === 'risk' ? 'destructive' : 'secondary'}>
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

export function FlowTable({ rows, columns, selected, sort, showSignals, onSort, onSelect, onSelectPage, onCopy, onCopyId, onOpen, onEdit, onAction }: {
  rows: Flow[]
  columns: ReadonlySet<FlowColumn>
  selected: readonly string[]
  sort: FlowSort
  showSignals: boolean
  onSort: (sort: FlowSort) => void
  onSelect: (ids: string[], checked: boolean) => void
  onSelectPage: (checked: boolean) => void
  onCopy: (flow: Flow) => void
  onCopyId: (flow: Flow) => void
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
          <TableHead scope="col">{flowIdLabel}</TableHead>
          {columns.has('scenario') && <TableHead scope="col">{flowColumns.scenario}</TableHead>}
          {columns.has('tool') && sortHeading('tool', flowColumns.tool)}
          {columns.has('phone') && <TableHead scope="col">{flowColumns.phone}</TableHead>}
          {columns.has('link') && <TableHead scope="col">{flowColumns.link}</TableHead>}
          {showSignals && <TableHead scope="col">Сигналы</TableHead>}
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
              <div className="flow-date">
                <time dateTime={flow.date}>{formatDate(flow.date)}</time>
              </div>
            </TableRowHeader>
            <TableCell role="cell" mobileLabel={flowIdLabel}>
              <div className="flow-id">
                <span>#{flow.id}</span>
                <FlowCopyButton label={`Скопировать номер потока ${flow.id}`}
                  hint="Скопировать номер потока" onCopy={() => onCopyId(flow)} />
              </div>
            </TableCell>
            {columns.has('scenario') && <TableCell role="cell" mobileLabel={flowColumns.scenario}><FlowScenario scenario={flow.scenario} /></TableCell>}
            {columns.has('tool') && <TableCell role="cell" mobileLabel={flowColumns.tool}>{flowTools(flow)}</TableCell>}
            {columns.has('phone') && <TableCell role="cell" mobileLabel={flowColumns.phone}>
              {flow.phones?.length ? (
                <div className="flow-phone">
                  <span>{flow.phones[0]}</span>
                  {flow.phones.length > 1 && <Tooltip>
                    <TooltipTrigger className="inline-flex cursor-help" aria-label={flow.phones.slice(1).join(', ')}>
                      <PercentBadge>+{flow.phones.length - 1}</PercentBadge>
                    </TooltipTrigger>
                    <TooltipContent>{flow.phones.slice(1).join(', ')}</TooltipContent>
                  </Tooltip>}
                </div>
              ) : empty}
            </TableCell>}
            {columns.has('link') && <TableCell role="cell" mobileLabel={flowColumns.link}>
              {flow.status === 'draft' ? <span className="text-muted-foreground">После запуска</span> : (
                <FlowCopyButton label={`Копировать ссылку потока «${flow.name}»`}
                  hint="Копировать ссылку" onCopy={() => onCopy(flow)} />
              )}
            </TableCell>}
            {showSignals && <TableCell role="cell" mobileLabel="Сигналы"><FlowSignals flow={flow} /></TableCell>}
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

function FlowCopyButton({ label, hint, onCopy }: { label: string; hint: string; onCopy: () => void }) {
  return (
    <>
      <Button type="button" variant="link" className="flow-copy-text h-auto p-0 [--button-font:var(--type-14)]"
        aria-label={label} onClick={onCopy}>Копировать</Button>
      <Tooltip>
        <TooltipTrigger render={<Button type="button" variant="ghost" size="icon-sm" className="flow-copy-icon" />}
          aria-label={label} onClick={onCopy}>
          <Copy aria-hidden="true" data-fixly-icon="copy" data-icon-size="inline" />
        </TooltipTrigger>
        <TooltipContent>{hint}</TooltipContent>
      </Tooltip>
    </>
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
            <DropdownMenuItem onClick={(event) => onEdit(flow, trigger.current ?? event.currentTarget)}>Редактировать</DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => onAction('duplicate', [flow.id], trigger.current)}>
            {flowActionLabels.duplicate}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAction(moveAction, [flow.id], trigger.current)}>
            {flowActionLabels[moveAction]}
          </DropdownMenuItem>
          {getFlowListTab(flow) === 'draft' && (
            <DropdownMenuItem variant="destructive" onClick={() => onAction('delete', [flow.id], trigger.current)}>
              {flowActionLabels.delete}
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
