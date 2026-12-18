import { Badge } from '@/components/ui/badge'
import { FieldLegend, FieldSet } from '@/components/ui/field'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'

const states: readonly {
  title: string
  selected?: boolean
  disabled?: boolean
  preview?: string
  invalid?: boolean
  variant?: 'white'
}[] = [
  { title: 'Не выбран' },
  { title: 'Белый на сером', variant: 'white' },
  { title: 'Выбран', selected: true },
  { title: 'Наведение', preview: 'hover' },
  { title: 'Выбран и недоступен', selected: true, disabled: true },
  { title: 'Ошибка', invalid: true },
]

export function RadioGroupExample() {
  return (
    <div className="grid gap-(--space-16)">
      <section className="catalog-example" aria-labelledby="radio-states-title">
        <h2 id="radio-states-title" className="catalog-state-label">Состояния</h2>
        <dl className="catalog-control-states">
          {states.map(({ title, selected, disabled, preview, invalid, variant }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd inert className={variant === 'white' ? 'rounded-(--radius-card) bg-secondary px-(--space-12)' : undefined}>
                <RadioGroup aria-label={title} defaultValue={selected ? 'email' : undefined} disabled={disabled}>
                  <RadioGroupOption value="email" variant={variant} data-preview={preview} aria-invalid={invalid}>Электронная почта</RadioGroupOption>
                </RadioGroup>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="catalog-example" aria-labelledby="radio-interactive-title">
        <h2 id="radio-interactive-title">Интерактивный пример</h2>
        <FieldSet className="max-w-sm">
          <FieldLegend id="radio-channel-title" variant="label" className="mb-(--space-8)">Куда отправлять уведомления</FieldLegend>
          <RadioGroup aria-labelledby="radio-channel-title" defaultValue="account">
            <RadioGroupOption value="account">Кабинет</RadioGroupOption>
            <RadioGroupOption value="email">Электронная почта</RadioGroupOption>
            <RadioGroupOption value="telegram" disabled>Telegram</RadioGroupOption>
          </RadioGroup>
        </FieldSet>
      </section>
      <section className="catalog-example" aria-labelledby="radio-cards-title">
        <h2 id="radio-cards-title">Варианты в плашках</h2>
        <p>Плашки с одним заголовком используют Type 14. Для заголовка над описанием используйте Type 14 Semibold.</p>
        <p>Выбор обозначают цветное кольцо и тёмный текст. При наведении фон серой плашки меняется как у кнопки Secondary.</p>
        <div className="catalog-example-grid">
          {([
            { variant: 'cards', title: 'С обводкой' },
            { variant: 'filled-cards', title: 'На сером фоне' },
            { variant: 'white-cards', title: 'Белые плашки' },
          ] as const).map(({ variant, title }) => (
            <FieldSet key={variant} className="max-w-sm">
              <FieldLegend variant="label">{title}</FieldLegend>
              <RadioGroup variant={variant} aria-label={title} defaultValue="offer">
                <RadioGroupOption value="offer">Новый оффер в направлении сети</RadioGroupOption>
                <RadioGroupOption value="direction">Новое направление</RadioGroupOption>
                <RadioGroupOption value="other">Другое</RadioGroupOption>
              </RadioGroup>
            </FieldSet>
          ))}
          <FieldSet className="max-w-sm rounded-(--radius-card) bg-secondary p-(--space-16)">
            <FieldLegend variant="label">Белые плашки с описанием</FieldLegend>
            <RadioGroup variant="white-cards" aria-label="Сценарий разговора" defaultValue="company">
              <RadioGroupOption value="company" description="Оператор представится сервисной компанией">Компания</RadioGroupOption>
              <RadioGroupOption value="master" description="Оператор ответит от имени мастера">Частный мастер</RadioGroupOption>
            </RadioGroup>
          </FieldSet>
          <FieldSet className="max-w-sm rounded-(--radius-card) bg-secondary p-(--space-16)">
            <FieldLegend variant="label">С бейджами</FieldLegend>
            <RadioGroup variant="white-cards" aria-label="Выбор оффера" defaultValue="odor">
              <RadioGroupOption value="odor" badges={<><Badge variant="secondary">до 1 900 ₽</Badge><Badge variant="secondary">3 города</Badge></>}>Устранение запахов</RadioGroupOption>
              <RadioGroupOption value="mold" badges={<><Badge variant="secondary">до 2 100 ₽</Badge><Badge variant="secondary">3 города</Badge></>}>Удаление плесени и грибка</RadioGroupOption>
            </RadioGroup>
          </FieldSet>
          <FieldSet className="max-w-sm">
            <FieldLegend variant="label">С заголовком и описанием</FieldLegend>
            <RadioGroup variant="filled-cards" aria-label="Вид статистики" defaultValue="standard">
              <RadioGroupOption value="standard" description="Вчера · По дате">Стандартный вид</RadioGroupOption>
              <RadioGroupOption value="offers" description="Этот месяц · По офферу · Фильтров: 1">Статистика по офферам</RadioGroupOption>
            </RadioGroup>
          </FieldSet>
        </div>
      </section>
    </div>
  )
}
