import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CheckboxOption } from '@/components/ui/checkbox'
import { Link } from '@/components/ui/link'
import { FieldHint } from '@/components/ui/field-hint'
import { FixlyIcon } from '@/components/fixly-icon'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { today } from '@/lib/date-format'
import { phoneDigits, phoneLines, withPhoneLines, type Flow, type PhoneLine } from './flows-data'
import { fixlyLine, poolLimit, poolOptions } from './phone-pool'
import { OwnPhoneSetup } from './own-phone-setup'
import { FlowSetupCancelLink } from './webhook-field-mapping'

type PoolProps = {
  flow: Flow
  flows: Flow[]
  missing: boolean
  onSave: (flow: Flow) => void
  onCancel?: () => void
}

function SelectAllNumbers({choices, selected, remaining, onChange}: {
  choices: string[]
  selected: string[]
  remaining: number
  onChange: (selection: string[]) => void
}) {
  if (!choices.length) return null
  const capacity = Math.min(choices.length, selected.length + remaining)
  const checked = capacity > 0 && selected.length === capacity
  return <div className="col-span-full">
    <CheckboxOption appearance="white-card" disabled={!capacity} checked={checked}
      indeterminate={selected.length > 0 && !checked}
      onCheckedChange={next => onChange(next ? [...new Set([...selected, ...choices])].slice(0,capacity) : [])}>
      Выбрать все доступные
    </CheckboxOption>
  </div>
}

export function DynamicPool({flow, flows, current, editPool, missing, onSave, onCancel, mode, onCopy}: PoolProps & {
  editPool?: boolean
  current?: PhoneLine
  mode: React.ReactNode
  onCopy?: (value: string) => Promise<void>
}) {
  const lines = phoneLines(flow)
  const editable = editPool ? lines : current ? [current] : []
  const existing = lines.filter(line => !editable.some(item => item.number === line.number))
  const editableOwn = editable.filter(line => line.method !== 'system')
  const editableFree = editable.filter(line => line.method === 'system').map(line => line.number)
  const [addingOwn, setAddingOwn] = useState(false)
  const [extra, setExtra] = useState<PhoneLine[]>([])
  const [picked, setPicked] = useState<string[]>(() => editableOwn.map(line => phoneDigits(line.number)))
  const [pickedFree, setPickedFree] = useState<string[]>(() => editableFree)
  const available = poolOptions(flow,flows)
  const options = new Map(available.own.map(line => [phoneDigits(line.number),line]))
  for (const line of editableOwn) options.set(phoneDigits(line.number), line)
  for (const line of extra) {
    const key = phoneDigits(line.number)
    if (!available.busy.has(key)) options.set(key,line)
  }
  const own = [...options.values()].filter(line => picked.includes(phoneDigits(line.number)))
  const candidates = [...new Set([...editableFree, ...available.free])].filter(number => !options.has(phoneDigits(number))).slice(0,poolLimit)
  const free = candidates.filter(number => pickedFree.includes(number))
  const existingOwn = existing.filter(line => line.method !== 'system')
  const total = existing.length + own.length + free.length
  const full = total >= poolLimit

  if (addingOwn && !missing) return <OwnPhoneSetup title="Настройте свой номер" flow={flow} flows={flows} onCopy={onCopy}
    submitLabel="Добавить в список" onCancel={onCancel} onBack={() => setAddingOwn(false)} onSave={line => {
      const key = phoneDigits(line.number)
      setExtra(previous => [...previous,line])
      setPicked(previous => [...new Set([...previous,key])])
      setAddingOwn(false)
    }}/>

  function finish() {
    if (missing || total <= existing.length || total > poolLimit) return
    const nextLines = [
      ...existing,
      ...own.map(line => editableOwn.includes(line) ? line : {...line, date:today()}),
      ...free.map(number => editable.find(line => line.number === number) ?? fixlyLine(flow, number)),
    ]
    onSave(withPhoneLines(flow, nextLines, true))
  }

  return <>
    <h3 className="flow-channel-step-title">Выберите номера для подмены</h3>
    {mode}
    {!missing && <section className="webhook-mapping-panel grid grid-cols-1 gap-(--space-24)">
      <section aria-label="Свои номера" className="flow-detail-stack grid-cols-1">
        <div className="flow-detail-inline justify-between">
          <div className="flex items-center gap-(--space-8)">
            <h4 className="flow-channel-step-title">Выберите свои номера</h4>
            <FieldHint label="Почему видны не все номера?">Остальные номера уже используются в других потоках</FieldHint>
          </div>
          <p aria-live="polite" className="ml-auto text-end text-muted-foreground">Выбрано {total} из {poolLimit}</p>
        </div>
        {options.size || existingOwn.length ?
          <ScrollArea className="flow-bulk menu-scroll-area max-h-[min(24rem,50dvh)]" viewportProps={{tabIndex:0,style:{overflowX:'hidden'}}}>
            <div className="grid gap-(--space-4) @sm:grid-cols-2">
              <SelectAllNumbers choices={[...options.keys()]} selected={own.map(line => phoneDigits(line.number))}
                remaining={poolLimit - total} onChange={setPicked}/>
              {[...options].map(([key,line]) => {
                const checked = picked.includes(key)
                return <CheckboxOption key={key} appearance="white-card" checked={checked} disabled={full && !checked}
                  onCheckedChange={next => setPicked(next ? [...picked,key] : picked.filter(value => value !== key))}>
                  {line.number}
                </CheckboxOption>
              })}
              {existingOwn.map(({number}) =>
                <div key={number} aria-disabled="true" className="flex items-center gap-(--space-8) rounded-(--radius-card) border border-transparent bg-card px-(--space-12) py-(--space-8) text-muted-foreground">
                  <span className="grid size-(--size-16) shrink-0 place-items-center"><FixlyIcon name="lock" size="inline"/></span>
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <p>{number}</p>
                    <p className="supporting-text">Уже в этом потоке</p>
                  </div>
                </div>)}
            </div>
          </ScrollArea> : <p className="text-muted-foreground">В телефонии пока нет своих номеров</p>}
        <div>
          <Link href="#new-phone" aria-disabled={full} tabIndex={full ? -1 : undefined}
            className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
            onClick={event => {
              event.preventDefault()
              if (!full) setAddingOwn(true)
            }}>Подключить новый номер</Link>
        </div>
      </section>
      <section aria-label="Бесплатные номера Fixly" className="flow-detail-stack grid-cols-1">
        <h4 className="flow-channel-step-title">Выберите бесплатные номера</h4>
        {candidates.length ? <ScrollArea className="flow-bulk menu-scroll-area max-h-[min(24rem,50dvh)]" viewportProps={{tabIndex:0,style:{overflowX:'hidden'}}}>
          <div className="grid gap-(--space-4) @sm:grid-cols-2">
            <SelectAllNumbers choices={candidates} selected={free} remaining={poolLimit - total} onChange={setPickedFree}/>
            {candidates.map(number => {
              const checked = free.includes(number)
              return <CheckboxOption key={number} appearance="white-card" checked={checked} disabled={full && !checked}
                onCheckedChange={next => setPickedFree(next ? [...free,number] : free.filter(value => value !== number))}>
                {number}
              </CheckboxOption>
            })}
          </div>
        </ScrollArea> : <p className="text-muted-foreground">Сейчас нет свободных номеров Fixly</p>}
      </section>
      <div className="flow-setup-intro-controls">
        {existing.length > 0 && <p className="supporting-text">Уже в потоке — {existing.length}</p>}
        <p className="text-muted-foreground">Можно выбрать до {poolLimit} номеров. Свои номера и бесплатные номера Fixly можно сочетать в одном потоке</p>
      </div>
    </section>}
    <div className="flow-setup-form-footer">
      <Separator/>
      <div className="flow-detail-inline">
        <Button disabled={missing || total <= existing.length} onClick={finish}>{editPool ? 'Сохранить изменения' : 'Подключить номера'}</Button>
        {onCancel && <FlowSetupCancelLink onCancel={onCancel}/>}
      </div>
    </div>
  </>
}
