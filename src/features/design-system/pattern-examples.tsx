import { DateInput } from '@/components/ui/date-input'
import { Field, FieldLabel } from '@/components/ui/field'
import { SimpleTable } from '@/components/ui/table'
import { getPeriod, getRange } from '@/features/dashboard/dashboard-data'
import { OfferGeography } from '@/features/offers/offer-geography'
import { geographyFor } from '@/features/offers/offer-geography-data'
import { formatDate } from '@/lib/date-format'

export function DateExamples() {
  const { to: today } = getRange('today')
  const { to: yesterday } = getRange('yesterday')
  const lastYear = `${Number(today.slice(0, 4)) - 1}-12-12`

  return (
    <section className="catalog-viewport-demo">
      <h2>Примеры форматов</h2>
      <SimpleTable className="catalog-date-formats" aria-label="Примеры отображения дат" columns={['Где', 'Формат']} rowStyle="cards" rows={[
        { label: 'Вкладки периода', values: [`${formatDate(today, 'relative')} · ${formatDate(yesterday, 'relative')}`] },
        { label: 'Таблица · текущий год', values: [formatDate(today)] },
        { label: 'Таблица · другой год', values: [formatDate(lastYear)] },
        { label: 'Ось графика', values: [getPeriod('week').labels.at(-1)] },
      ]} />
      <Field className="max-w-3xs">
        <FieldLabel htmlFor="catalog-date-example">Поле ввода даты</FieldLabel>
        <DateInput id="catalog-date-example" defaultValue={today.split('-').reverse().join('.')} />
      </Field>
    </section>
  )
}

const geographyExampleCities = geographyFor('cockroach').filter(({ name }) => ['Москва', 'Чебоксары', 'Псков'].includes(name))

export function GeographyFiltersExample() {
  return (
    <div className="preview-analytics">
      <OfferGeography cities={geographyExampleCities} />
    </div>
  )
}
