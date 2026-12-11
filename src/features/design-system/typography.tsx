import tokenSource from '@/styles/tokens.css?raw'

const specimens = [
  [36, 'Type 36', 'Заголовок страницы', 'Дизайн-система'],
  [32, 'Type 32', 'Баннеры и баланс', '194 900 ₽'],
  [24, 'Type 24', 'Крупные показатели', '1800 ₽'],
  [16, 'Type 16', 'Заголовки секций', 'Офферы'],
  [14, 'Type 14', 'Основной текст и поля', 'Статистика офферов за сегодня'],
  ['14-semibold', 'Type 14 Semibold', 'Кнопки, карточки и выбранный пункт меню', 'Поток без заявок 8 дней'],
  [12, 'Type 12', 'Короткие подписи', 'Завтра станет доступно'],
  ['12-semibold', 'Type 12 Semibold', 'Компактные кнопки', 'Создать поток'],
  ['12-long', 'Type 12 Long', 'Длинные подписи и описания событий', 'Проверьте проблемы с номерами, гео и интеграциями.'],
  [11, 'Type 11', 'Бейджи и реквизиты в кнопке выплаты', 'на счёт •••• 4477, завтра'],
  ['percent', 'Type Percent', 'Проценты и счётчики', '+7%'],
] as const

const metrics = new Map(Array.from(
  tokenSource.matchAll(/^\s*--type-([\w-]+):\s*(\d+)\s+(\d+px)\s*\/\s*(\d+%)/gm),
  ([, key, weight, size, leading]) => [key, `${size} / ${leading} / ${weight}`],
))

const mobileUsage: Partial<Record<typeof specimens[number][0], string>> = {
  36: 'Число отказов в круговой диаграмме',
  32: 'Баланс, крупные показатели сводки и заголовки широких баннеров',
  24: 'Заголовок баннера при ширине карточки меньше 480 px',
  16: 'Заголовки шапки и секций',
  14: 'Описания баннеров и событий, время, подписи в финансах и офферах, легенды и вкладки',
  '14-semibold': 'Кнопки, названия карточек, выбранная вкладка и пункты меню',
  12: 'Короткие служебные подписи',
  '12-semibold': 'Компактные кнопки',
  '12-long': 'Текст всплывающих подсказок',
  percent: 'Проценты на плашках и в легенде',
}

export function TypographySpecimens() {
  return (
    <>
      <p className="catalog-font-name">Golos Text · размер (px) / интерлиньяж (%) / вес</p>
      {[
        { title: 'Вся типографика', mobile: false, rows: specimens },
        { title: 'Мобильная типографика', mobile: true, rows: specimens.filter(([key]) => mobileUsage[key]) },
      ].map(({ title, mobile, rows }) => (
        <table className="catalog-type-list" key={title}>
          <caption>{title}</caption>
          <tbody>
            {rows.map(([key, name, usage, sample]) => (
              <tr className="catalog-type-row" key={key}>
                <th scope="row">
                  <div className="catalog-type-info">
                    <div className="catalog-type-label">
                      <strong title={`--type-${key}`}>{name}</strong>
                      <span className="catalog-type-metrics">· {metrics.get(String(key))}</span>
                    </div>
                    <span className="catalog-type-usage">{mobile ? mobileUsage[key] : usage}</span>
                  </div>
                </th>
                <td data-type-specimen={key} style={{ font: `var(--type-${key})` }}>{sample}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </>
  )
}
