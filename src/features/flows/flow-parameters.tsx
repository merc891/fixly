import { useLayoutEffect, useRef, useState, type MouseEventHandler, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Link, linkColorClasses } from '@/components/ui/link'
import { KeyValueTable } from '@/components/ui/table'
import { connectableOffers } from '@/features/offers/offer-catalog'
import { DetailPanel } from '@/features/offers/offer-detail-panel'
import { offerDetailPath } from '@/features/offers/offer-routes'
import { formatDate } from '@/lib/date-format'
import { sitePath } from '@/lib/site-path'
import { useFlowBasics } from './flow-basics-fields'
import { flowTools, supportsFlowSnippet, type Flow } from './flows-data'

type TableProps = {
  flow: Flow
  includeTools?: boolean
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}

type PanelProps = TableProps & {
  initialEditing?: boolean
  onSave?: (flow: Flow) => void
  onEndEdit?: () => void
  headerAction?: ReactNode
}

export function FlowParametersPanel({ flow, includeTools, onNavigate, initialEditing = false, onSave, onEndEdit, headerAction }: PanelProps) {
  const [editing, setEditing] = useState(initialEditing)
  const editButton = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  useLayoutEffect(() => {
    if (!editing && restoreFocus.current) {
      editButton.current?.focus()
      restoreFocus.current = false
    }
  }, [editing])

  function closeEditor() {
    restoreFocus.current = true
    setEditing(false)
    onEndEdit?.()
  }

  const tableProps = { flow, includeTools, onNavigate }
  const editAction = onSave && !editing && (
    <button ref={editButton} type="button" className={`flow-detail-parameters-link cursor-pointer ${linkColorClasses}`}
      onClick={() => setEditing(true)}>Изменить</button>
  )

  return <DetailPanel title="Параметры потока" headerAction={onSave ? editAction : headerAction}>
    {editing && onSave ? <ParametersEditor flow={flow} onSave={updated => {
      onSave(updated)
      closeEditor()
    }} onCancel={closeEditor} /> : <ParametersTable {...tableProps} />}
  </DetailPanel>
}

function ParametersEditor({ flow, onSave, onCancel }: {
  flow: Flow
  onSave: (flow: Flow) => void
  onCancel: () => void
}) {
  const { canSubmit, getUpdatedFlow, nameInput, scenarioInput, offerInputs, sourceInput, commentInput } =
    useFlowBasics(flow, { preserveName: true, focusName: true })

  const [confirmSource, setConfirmSource] = useState(false)

  return <form className="flow-parameters-form" aria-label="Редактирование параметров потока" onSubmit={event => {
    event.preventDefault()
    if (!canSubmit) return
    const updated = getUpdatedFlow()
    if (flow.status === 'active' && (flow.source === 'Авито') !== (updated.source === 'Авито')) {
      setConfirmSource(true)
    } else onSave(updated)
  }}>
    {nameInput}
    {commentInput}
    <section className="creator-panel"><h2>Офферы</h2>{offerInputs}</section>
    <section className="creator-panel"><h2>Сценарий</h2>{scenarioInput}</section>
    <section className="creator-panel"><h2>Источник</h2>{sourceInput}</section>
    <div className="flow-parameters-actions">
      <Button type="button" variant="secondary" onClick={onCancel}>Отмена</Button>
      <Button type="submit" disabled={!canSubmit}>Сохранить</Button>
    </div>
    <Dialog open={confirmSource} onOpenChange={setConfirmSource}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Сменить источник потока?</DialogTitle>
          <DialogDescription>Текущие подключения и настройки интеграций будут сброшены. Поток перестанет принимать обращения, пока вы не настроите новый источник и не активируете поток снова.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="secondary" />}>Отмена</DialogClose>
          <Button type="button" onClick={() => onSave(getUpdatedFlow())}>Сменить источник</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </form>
}

function ParametersTable({ flow, includeTools = true, onNavigate }: TableProps) {
  const offer = connectableOffers.find(item => item.title === flow.offer)
  const offerValue = offer ? <Link href={sitePath(offerDetailPath(offer.id))} onClick={onNavigate}>{flow.offer}</Link> : flow.offer

  return <KeyValueTable className="flow-detail-parameters-table" aria-label="Параметры потока" rows={[
    ['Дата создания', formatDate(flow.date)],
    ['Сценарий', flow.scenario ?? 'Не задан'],
    ['Оффер', offerValue],
    ['Комментарий оператору', flow.connection?.comment || 'Не задан'],
    ['Источник', flow.source],
    ...(includeTools ? [
      ['Инструменты', flowTools(flow)] as const,
      ...(flow.status === 'active' && supportsFlowSnippet(flow.source) ? [
        ['JS-сниппет', <Link href={sitePath(`/preview/flows/${flow.id}?tool=snippet`)} onClick={onNavigate}>Настройки сниппета</Link>] as const,
      ] : []),
      ...(flow.status === 'active' && flow.source !== 'Авито' ? [
        ['Телефония', <Link href={sitePath(`/preview/flows/${flow.id}?tool=phone`)} onClick={onNavigate}>Настроить телефонию</Link>] as const,
      ] : []),
      ['Телефоны', flow.phones?.length ? <div className="grid gap-(--space-8)">
        {flow.phones.map(phone => <span key={phone}>{phone}</span>)}
      </div> : 'Без номера'] as const,
    ] : []),
  ]} />
}
