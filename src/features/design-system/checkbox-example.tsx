import { useId, useState, type ComponentProps } from 'react'

import { Checkbox, CheckboxOption } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

const states = [
  { title: 'Не выбран', props: {} },
  { title: 'Не выбран, белый', props: { variant: 'white' } },
  { title: 'Выбран', props: { defaultChecked: true } },
  { title: 'Наведение', props: { 'data-preview': 'hover' } },
  { title: 'Недоступен', props: { disabled: true } },
  { title: 'Выбран и недоступен', props: { defaultChecked: true, disabled: true } },
] as const

function CheckboxField({ disabled, ...props }: ComponentProps<typeof Checkbox>) {
  const id = useId()
  return (
    <Field orientation="horizontal" className="gap-(--space-8)" data-disabled={disabled || undefined}>
      <Checkbox id={id} disabled={disabled} {...props} />
      <FieldLabel htmlFor={id}>Только избранные</FieldLabel>
    </Field>
  )
}

export function CheckboxExample() {
  const [disabled, setDisabled] = useState(false)

  return (
    <div className="grid gap-(--space-16)">
      <section className="catalog-example" aria-labelledby="checkbox-states-title">
        <h2 id="checkbox-states-title" className="catalog-state-label">Состояния</h2>
        <dl className="catalog-control-states">
          {states.map(({ title, props }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd inert className={'variant' in props ? 'rounded-(--radius-card) bg-muted' : undefined}><CheckboxField {...props} /></dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="catalog-example" aria-labelledby="checkbox-options-title">
        <h2 id="checkbox-options-title">Чекбоксы в плашках</h2>
        <div className="grid gap-(--space-4)" role="group" aria-labelledby="checkbox-options-title">
          <CheckboxOption defaultChecked>Обработка от клопов</CheckboxOption>
          <CheckboxOption>Устранение запахов</CheckboxOption>
          <CheckboxOption disabled>Дезинсекция для бизнеса</CheckboxOption>
        </div>
      </section>
      <section className="catalog-example" aria-labelledby="checkbox-descriptions-title">
        <h2 id="checkbox-descriptions-title">Чекбоксы с описанием</h2>
        <div className="grid gap-(--space-4)" role="group" aria-labelledby="checkbox-descriptions-title">
          <CheckboxOption defaultChecked description="до 1 450 ₽ · 34 города">Ремонт стиральных машин</CheckboxOption>
          <CheckboxOption description="до 1 450 ₽ · 22 города">Ремонт посудомоек</CheckboxOption>
          <CheckboxOption disabled description="до 1 450 ₽ · 34 города">Ремонт холодильников</CheckboxOption>
        </div>
      </section>
      <section className="catalog-example" aria-labelledby="checkbox-white-cards-title">
        <h2 id="checkbox-white-cards-title">Белые плашки с описанием</h2>
        <div className="grid gap-(--space-4) rounded-(--radius-panel) bg-muted p-(--space-16)" role="group" aria-labelledby="checkbox-white-cards-title">
          <CheckboxOption appearance="white-card" defaultChecked description="Оператор подтвердил заявку">Подтверждён</CheckboxOption>
          <CheckboxOption appearance="white-card" description="Заявка передана оператору">В обработке</CheckboxOption>
        </div>
      </section>
      <section className="catalog-example" aria-labelledby="checkbox-interactive-title">
        <h2 id="checkbox-interactive-title">Интерактивный пример</h2>
        <Label className="w-fit" htmlFor="checkbox-disable">
          <Switch id="checkbox-disable" checked={disabled} onCheckedChange={setDisabled} />
          Недоступно
        </Label>
        <CheckboxField disabled={disabled} />
      </section>
    </div>
  )
}
