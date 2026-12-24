import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/date-format'
import { dynamicPhone, hasStaticPhoneCard, phoneLines, withPhoneLines, type Flow } from './flows-data'
import { OwnPhoneSetup } from './own-phone-setup'

const alertDelay = 2 * 60_000

export function PhoneAlerts({flows, viewedFlowId, onSave}: {flows: Flow[]; viewedFlowId?: string; onSave: (flow: Flow) => void}) {
  const [collapsed, setCollapsed] = useState('')
  const [edit, setEdit] = useState('')
  const [remove, setRemove] = useState('')
  const [now, setNow] = useState(Date.now)
  const outages = flows.flatMap(flow => {
    if (flow.status === 'archive' || (flow.id === viewedFlowId && dynamicPhone(flow))) return []
    const lines = phoneLines(flow)
    if (hasStaticPhoneCard(flow, lines) && lines[0].method !== 'system') return []
    return lines.flatMap(line =>
      line.outage ? [{flow, line, ...line.outage, key:flow.id + '-' + line.number + '-' + line.outage.since}] : [])
  })
  const next = Math.min(...outages.map(item => item.since + alertDelay).filter(time => time > now))
  useEffect(() => {
    if (!Number.isFinite(next)) return
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, next - Date.now()))
    return () => window.clearTimeout(timer)
  }, [next, now])

  const issues = outages.filter(item => item.since + alertDelay <= now)
  if (!issues.length) return null
  const group = issues.map(item => item.key).join('|')
  const current = issues.find(item => item.key === edit)
  const title = 'Номера не принимают звонки'
  function close() {
    setCollapsed(group)
    setEdit('')
    setRemove('')
  }
  if (collapsed === group) return <Button className="fixed bottom-(--space-64) right-(--space-16) z-10 shadow-md"
    size="sm" onClick={() => setCollapsed('')}>{title} · {issues.length}</Button>
  return <Dialog open onOpenChange={open => {if (!open) close()}}>
    <DialogContent className="grid-cols-1">
      <DialogHeader>
        <DialogTitle>{current ? 'Настройте номер' : title}</DialogTitle>
        <DialogDescription>{current ? current.flow.name : 'Пока нет связи, звонки клиентов теряются. Проверьте настройки или снимите номер с потока'}</DialogDescription>
      </DialogHeader>
      {current ? <OwnPhoneSetup key={current.key} flow={current.flow} flows={flows} edit={current.line}
        onBack={() => setEdit('')} onSave={line => {
          const {flow} = current
          onSave(withPhoneLines(flow, phoneLines(flow).map(item => item.number === line.number ? line : item), dynamicPhone(flow)))
          setEdit('')
        }}/> : issues.map(({flow, line, since, reason, key}) =>
        <section key={key} className="webhook-mapping-setting grid gap-(--space-12)">
          <div className="grid gap-(--space-4)">
            <h4>{line.number}</h4>
            <p className="supporting-text wrap-anywhere">{flow.name} · с {formatDateTime(since)}</p>
            <p>{reason}</p>
          </div>
          {remove === key ? <>
            <p>Снять номер с потока?</p>
            <div className="flow-detail-inline">
              <Button size="sm" variant="white" onClick={() => setRemove('')}>Отмена</Button>
              <Button size="sm" onClick={() => {
                onSave(withPhoneLines(flow, phoneLines(flow).filter(item => item.number !== line.number), dynamicPhone(flow)))
                setRemove('')
              }}>Подтвердить</Button>
            </div>
          </> : <div className="flow-detail-inline">
            <Button size="sm" onClick={() => setEdit(key)}>Настроить номер</Button>
            <Button size="sm" variant="white" onClick={() => setRemove(key)}>Снять номер</Button>
          </div>}
        </section>)}
      {!current && <Button variant="secondary" onClick={close}>Свернуть</Button>}
    </DialogContent>
  </Dialog>
}
