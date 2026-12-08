import tokenSource from '@/styles/tokens.css?raw'

const specimens = [
  [36, 'Type 36', 'Заголовок страницы', 'Дизайн-система'],
  [32, 'Type 32', 'Баннеры и баланс', '194 900 ₽'],
  [24, 'Type 24', 'Крупные показатели', '1800 ₽'],
  [16, 'Type 16', 'Заголовки секций', 'Офферы'],
  [14, 'Type 14', 'Основной текст и поля', 'Статистика офферов за сегодня'],
  ['14-semibold', 'Type 14 Semibold', 'Кнопки, карточки и выбранный пункт меню', 'Поток без заявок 8 дней'],
  [12, 'Type 12', 'Короткие подписи', 'Завтра станет доступно'],
  ['12-long', 'Type 12 Long', 'Длинные подписи и описания событий', 'Проверьте проблемы с номерами, гео и интеграциями.'],
  [11, 'Type 11', 'Реквизиты в кнопке выплаты', 'на счёт •••• 4477, завтра'],
  ['percent', 'Type Percent', 'Проценты и счётчики', '+7%'],
] as const

const metrics = new Map(Array.from(
  tokenSource.matchAll(/^\s*--type-([\w-]+):\s*(\d+)\s+(\d+px)\s*\/\s*(\d+%)/gm),
  ([, key, weight, size, leading]) => [key, `${size} / ${leading} / ${weight}`],
))

export function TypographySpecimens() {
  return (
    <>
      <p className="catalog-font-name">Golos Text · размер (px) / интерлиньяж (%) / вес</p>
      <div className="catalog-type-list">
        {specimens.map(([key, name, usage, sample]) => (
          <div className="catalog-type-row" key={key}>
            <div className="catalog-type-info">
              <div className="catalog-type-label">
                <strong title={`--type-${key}`}>{name}</strong>
                <span className="catalog-type-metrics">· {metrics.get(String(key))}</span>
              </div>
              <span className="catalog-type-usage">{usage}</span>
            </div>
            <span data-type-specimen={key} style={{ font: `var(--type-${key})` }}>{sample}</span>
          </div>
        ))}
      </div>
    </>
  )
}
