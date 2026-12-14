import { useId, useState, type ComponentProps } from 'react'

import { Field, FieldLabel } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'

const states = [
  { title: 'Выключен', props: {} },
  { title: 'Включён', props: { defaultChecked: true } },
  { title: 'Наведение · выключен', props: { 'data-preview': 'hover' } },
  { title: 'Наведение · включён', props: { defaultChecked: true, 'data-preview': 'hover' } },
  { title: 'Фокус с клавиатуры', props: { 'data-preview': 'focus' } },
  { title: 'Недоступен · выключен', props: { disabled: true } },
  { title: 'Недоступен · включён', props: { defaultChecked: true, disabled: true } },
] as const

function NotificationSwitch({ disabled, ...props }: ComponentProps<typeof Switch>) {
  const id = useId()
  return (
    <Field orientation="horizontal" className="w-fit gap-(--space-8)" data-disabled={disabled || undefined}>
      <Switch id={id} disabled={disabled} {...props} />
      <FieldLabel className="cursor-pointer" htmlFor={id}>Уведомления</FieldLabel>
    </Field>
  )
}

export function SwitchExample() {
  const [disabled, setDisabled] = useState(false)
  const id = useId()

  return (
    <div className="grid gap-(--space-16)">
      <section className="catalog-example" aria-labelledby="switch-states-title">
        <h2 id="switch-states-title" className="catalog-state-label">Состояния</h2>
        <dl className="catalog-control-states">
          {states.map(({ title, props }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd inert><NotificationSwitch {...props} /></dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="catalog-example" aria-labelledby="switch-interactive-title">
        <h2 id="switch-interactive-title">Интерактивный пример</h2>
        <NotificationSwitch disabled={disabled} />
        <Field orientation="horizontal" className="w-fit gap-(--space-8)">
          <Switch id={id} checked={disabled} onCheckedChange={setDisabled} />
          <FieldLabel className="cursor-pointer" htmlFor={id}>Заблокировать пример</FieldLabel>
        </Field>
      </section>
    </div>
  )
}
