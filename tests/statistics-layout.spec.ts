import { expect, test } from '@playwright/test'

test('Порядок и выравнивание показателей в таблице и мобильной карточке', async ({ page }) => {
  test.skip(Boolean(process.env.FIXLY_TEST_URL), 'Статистика доступна в локальном режиме Vite')
  await page.clock.setFixedTime(new Date('2026-12-12T12:00:00Z'))
  await page.goto('./preview/statistics')

  const badge = page.locator('.statistics-table-value .percent-badge').first()
  await expect(badge).toHaveAttribute('data-tone', 'neutral')
  const pair = page.locator('.statistics-table-value').filter({ has: page.locator('.percent-badge') }).first()
  for (const width of [320, 1600]) {
    await page.setViewportSize({ width, height: 900 })
    const layout = await pair.evaluate((element) => {
      const [value, change] = Array.from(element.children, (node) => node.getBoundingClientRect())
      const cell = element.closest('td')!
      const labelElement = element.parentElement!.querySelector('[data-slot="table-cell-label"]')!
      const label = labelElement.getBoundingClientRect()
      return {
        desktopOrder: value.left - change.right,
        desktopInset: element.getBoundingClientRect().right - value.right,
        mobileOrder: change.left - value.right,
        mobileInset: value.left - label.left,
        labelGap: value.top - label.bottom,
        labelFont: getComputedStyle(labelElement).fontSize,
        valueFont: getComputedStyle(element.firstElementChild!).fontSize,
        columns: getComputedStyle(cell.parentElement!).gridTemplateColumns.split(' ').length,
      }
    })
    if (width === 320) {
      expect(layout.mobileOrder).toBeGreaterThan(0)
      expect(layout.mobileInset).toBeCloseTo(0, 1)
      expect(layout.labelGap).toBeGreaterThan(0)
      expect(layout.columns).toBe(2)
      expect(layout.valueFont).toBe(layout.labelFont)
    } else {
      expect(layout.desktopOrder).toBeGreaterThan(0)
      expect(layout.desktopInset).toBeCloseTo(0, 1)
    }
  }
})

test('Таблица показывает календарные даты и добавляет год для прошлогодних строк', async ({ page }) => {
  test.skip(Boolean(process.env.FIXLY_TEST_URL), 'Статистика доступна в локальном режиме Vite')
  await page.clock.setFixedTime(new Date('2027-01-02T12:00:00Z'))
  await page.goto('./preview/statistics')

  const periods = page.getByRole('tablist', { name: 'Период отчёта' })
  const table = page.getByRole('table', { name: 'Статистика', exact: true })
  await expect(periods.getByRole('tab', { name: 'Вчера', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(table.getByRole('rowheader', { name: '1 января', exact: true })).toBeVisible()
  await periods.getByRole('tab', { name: 'Сегодня', exact: true }).click()
  await expect(table.getByRole('rowheader', { name: '2 января', exact: true })).toBeVisible()
  await periods.getByRole('tab', { name: 'Вчера', exact: true }).click()
  await expect(table.getByRole('rowheader', { name: '1 января', exact: true })).toBeVisible()
  await periods.getByRole('tab', { name: '7 дней', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Поиск по дате' }).fill('31.12')
  await expect(table.getByRole('rowheader', { name: '31 декабря 2026', exact: true })).toBeVisible()
})

test('Отступы мобильных вкладок динамики прокручиваются вместе с вкладками', async ({ page }) => {
  test.skip(Boolean(process.env.FIXLY_TEST_URL), 'Статистика доступна в локальном режиме Vite')
  await page.setViewportSize({ width: 393, height: 852 })
  await page.goto('./preview/statistics')
  const dynamics = page.getByRole('region', { name: 'Динамика', exact: true })
  const bar = dynamics.locator('.tab-bar-scroll')
  const tabs = dynamics.getByRole('group', { name: 'Показатель графика' }).getByRole('button')
  await expect(tabs).toHaveCount(4)
  await page.evaluate(() => document.fonts.ready)

  const layout = await bar.evaluate(element => {
    const box = element.getBoundingClientRect()
    const region = element.closest('.statistics-dynamics')!.getBoundingClientRect()
    const panel = element.closest('.statistics-panel')!.getBoundingClientRect()
    return {
      left: box.left - panel.left,
      right: panel.right - box.right,
      trackStart: element.firstElementChild!.getBoundingClientRect().left - region.left,
      overflow: element.scrollWidth > element.clientWidth,
      pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      rows: new Set([...element.querySelectorAll('button')].map(tab => tab.getBoundingClientRect().top)).size,
    }
  })
  expect(layout).toEqual({ left: 0, right: 0, trackStart: 0, overflow: true, pageOverflow: false, rows: 1 })

  const periodTrack = page.locator('.statistics-period-track')
  expect(await periodTrack.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true)

  await bar.evaluate(element => element.scrollTo({ left: element.scrollWidth }))
  await expect.poll(() => bar.evaluate(element => element.scrollLeft)).toBeGreaterThan(0)
  const end = await bar.evaluate(element => {
    const viewport = element.getBoundingClientRect()
    const buttons = [...element.querySelectorAll('button')]
    return {
      first: buttons[0].getBoundingClientRect().left - viewport.left,
      last: viewport.right - buttons.at(-1)!.getBoundingClientRect().right,
    }
  })
  expect(end.first).toBeLessThan(0)
  expect(end.last).toBeCloseTo(24, 0)
  const approval = bar.getByRole('button', { name: '% подтверждения' })
  await approval.click()
  await expect(approval).toHaveAttribute('aria-pressed', 'true')
})

test('На узком экране воронка листается, а настройки таблицы открываются слева от поиска', async ({ page }) => {
  test.skip(Boolean(process.env.FIXLY_TEST_URL), 'Статистика доступна в локальном режиме Vite')
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('./preview/statistics')

  const cards = page.locator('.statistics-summary')
  await expect(cards).toHaveCSS('scroll-snap-type', 'x mandatory')
  const dots = page.getByRole('group', { name: 'Карточки воронки' }).getByRole('button')
  await expect(dots).toHaveCount(4)
  const firstCard = (await cards.locator('.dashboard-metric').first().boundingBox())!
  const firstDot = (await dots.first().boundingBox())!
  expect(firstDot.y - (firstCard.y + firstCard.height)).toBeCloseTo(4, 1)
  const dotBottom = await dots.first().evaluate((button) => {
    const hitArea = button.getBoundingClientRect()
    const dotHeight = Number.parseFloat(getComputedStyle(button, '::after').height)
    return hitArea.top + (hitArea.height + dotHeight) / 2
  })
  const dynamics = (await page.getByRole('region', { name: 'Динамика', exact: true }).boundingBox())!
  expect(dynamics.y - dotBottom).toBeCloseTo(32, 1)
  await dots.last().click()
  await expect(dots.last()).toHaveAttribute('aria-current', 'true')
  await cards.evaluate((element) => element.scrollTo({ left: 0 }))
  await expect(dots.first()).toHaveAttribute('aria-current', 'true')

  const search = (await page.getByRole('searchbox', { name: 'Поиск по дате' }).boundingBox())!
  const filterButton = page.getByRole('button', { name: 'Фильтры таблицы' })
  const filter = (await filterButton.boundingBox())!
  const toolbar = (await page.locator('.statistics-table-tools').boundingBox())!
  expect(filter.y).toBeCloseTo(search.y, 0)
  expect(filter.x).toBeCloseTo(toolbar.x, 0)
  expect(search.x).toBeGreaterThan(filter.x + filter.width)
  expect(search.x + search.width).toBeCloseTo(toolbar.x + toolbar.width, 0)
  await filterButton.click()
  const drawer = page.getByRole('dialog', { name: 'Фильтры таблицы' })
  await drawer.getByRole('button', { name: /^Сортировка:/ }).click()
  await page.getByRole('menuitemradio', { name: 'По лидам', exact: true }).click()
  await expect(drawer.getByRole('button', { name: 'Сортировка: По лидам' })).toBeVisible()
  await drawer.getByRole('button', { name: 'Готово' }).click()
  await expect(filterButton).toHaveAttribute('data-filtered', 'true')
})

test('На компактной ширине действия находятся в одной строке слева от периодов', async ({ page }) => {
  test.skip(Boolean(process.env.FIXLY_TEST_URL), 'Статистика доступна в локальном режиме Vite')
  await page.setViewportSize({ width: 1279, height: 900 })
  await page.goto('./preview/statistics')

  const periods = page.getByRole('tablist', { name: 'Период отчёта' })
  const filters = page.getByRole('button', { name: 'Фильтры', exact: true })
  const funnel = page.locator('.statistics-summary')
  const columnCount = () => funnel.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length)

  await expect.poll(columnCount).toBe(2)
  const compactPeriods = (await periods.boundingBox())!
  const compactFilters = (await filters.boundingBox())!
  const save = (await page.getByRole('button', { name: 'Сохранить как сборку' }).boundingBox())!
  const compactToolbar = (await page.getByRole('group', { name: 'Настройки отчёта' }).boundingBox())!
  expect(compactFilters.y).toBeCloseTo(compactPeriods.y, 0)
  expect(compactPeriods.x).toBeGreaterThan(save.x + save.width)
  expect(save.y).toBeCloseTo(compactFilters.y, 0)
  expect(compactFilters.x).toBeCloseTo(compactToolbar.x, 0)
  expect(save.x + save.width).toBeLessThan(compactToolbar.x + compactToolbar.width)

  await page.setViewportSize({ width: 1600, height: 900 })
  await expect.poll(columnCount).toBe(4)
  const desktopPeriods = (await periods.boundingBox())!
  const desktopFilters = (await filters.boundingBox())!
  expect(desktopFilters.x).toBeGreaterThanOrEqual(desktopPeriods.x + desktopPeriods.width)
  expect(desktopFilters.y).toBeCloseTo(desktopPeriods.y, 0)

  await periods.getByRole('tab', { name: '7 дней', exact: true }).click()
  await page.setViewportSize({ width: 393, height: 900 })
  const filterSurface = () => filters.evaluate(element => getComputedStyle(element).getPropertyValue('--icon-button-surface').trim())
  const initialSurface = await filterSurface()
  const saveButton = page.getByRole('button', { name: 'Сохранить как сборку', exact: true })
  await saveButton.click()
  const dialog = page.getByRole('dialog', { name: 'Сохранить как сборку' })
  await dialog.getByLabel('Название').fill('Моя сборка')
  await dialog.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(filters).toHaveAttribute('data-assembly-selected', 'true')
  await expect.poll(filterSurface).not.toBe(initialSurface)
  await expect(page.getByRole('button', { name: /^Вид:/ })).toHaveCount(0)
  await filters.click()
  const filterPanel = page.getByRole('dialog', { name: 'Фильтры', exact: true })
  const assemblies = filterPanel.getByRole('radiogroup', { name: 'Сборки' })
  await expect(assemblies.getByRole('radio', { name: 'Моя сборка' })).toBeChecked()
  await assemblies.getByRole('radio', { name: 'Стандартный вид' }).click()
  await filterPanel.getByRole('button', { name: 'Применить', exact: true }).click()
  await expect(periods.getByRole('tab', { name: 'Вчера', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect.poll(filterSurface).toBe(initialSurface)

  await filters.click()
  const makeDefault = assemblies.getByRole('button', { name: 'Сборка по умолчанию: Моя сборка' })
  await makeDefault.click()
  await expect(makeDefault).toHaveAttribute('aria-pressed', 'true')
  await assemblies.getByRole('radio', { name: 'Моя сборка' }).click()
  await filterPanel.getByRole('button', { name: 'Применить', exact: true }).click()
  await expect(periods.getByRole('tab', { name: '7 дней', exact: true })).toHaveAttribute('aria-selected', 'true')

  await filters.click()
  await assemblies.getByRole('button', { name: 'Удалить «Моя сборка»' }).click()
  const deletion = page.getByRole('dialog', { name: 'Удалить сборку?' })
  await deletion.getByRole('button', { name: 'Удалить', exact: true }).click()
  await expect(assemblies).toHaveCount(0)
  await expect(filterPanel).toBeVisible()
})

test('Мои сборки применяют выбранный вид и задают сборку по умолчанию', async ({ page }) => {
  test.skip(Boolean(process.env.FIXLY_TEST_URL), 'Статистика доступна в локальном режиме Vite')
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.goto('./preview/statistics')

  const week = page.getByRole('tab', { name: '7 дней', exact: true })
  await week.click()
  await page.getByRole('button', { name: 'Сохранить как сборку', exact: true }).click()
  const save = page.getByRole('dialog', { name: 'Сохранить как сборку' })
  await save.getByLabel('Название').fill('Моя сборка')
  await save.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect(save).toBeHidden()

  const viewMenu = page.getByRole('button', { name: /^Вид:/ })
  await viewMenu.click()
  await page.getByRole('menuitemradio', { name: 'Стандартный вид' }).click()
  await viewMenu.click()
  await page.getByRole('menuitem', { name: 'Управление сборками' }).click()
  const drawer = page.getByRole('dialog', { name: 'Мои сборки' })
  await expect(drawer.getByRole('radio', { name: 'Стандартный вид' })).toBeChecked()
  const defaultStar = drawer.getByRole('button', { name: 'Сборка по умолчанию: Моя сборка' })
  await defaultStar.click()
  await expect(defaultStar).toHaveAttribute('aria-pressed', 'true')
  await expect(drawer.getByRole('radio', { name: 'Моя сборка' })).toHaveAccessibleDescription(/По умолчанию/)
  await expect(drawer.getByRole('radio', { name: 'Стандартный вид' })).toBeChecked()
  await drawer.getByRole('radio', { name: 'Моя сборка' }).click()
  await drawer.getByRole('button', { name: 'Применить' }).click()
  await expect(drawer).toBeHidden()
  await expect(week).toHaveAttribute('aria-selected', 'true')
  await expect(viewMenu).toHaveAccessibleName('Вид: Моя сборка')
  await viewMenu.click()
  await page.getByRole('menuitem', { name: 'Управление сборками' }).click()
  await drawer.getByRole('button', { name: 'Удалить «Моя сборка»' }).click()
  const deletion = page.getByRole('dialog', { name: 'Удалить сборку?' })
  await deletion.getByRole('button', { name: 'Удалить', exact: true }).click()
  await expect(deletion).toBeHidden()

  await expect(drawer.getByRole('radio')).toHaveCount(1)
  await expect(drawer.getByRole('radio', { name: 'Стандартный вид' })).toBeChecked()
  await expect(drawer.getByText('Сборок пока нет')).toHaveCount(0)
  await drawer.getByRole('button', { name: 'Применить' }).click()
  await expect(drawer).toBeHidden()
  await expect(viewMenu).toHaveCount(0)
})

test('Группировка по дате зависит от длительности периода', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  test.skip(Boolean(process.env.FIXLY_TEST_URL), 'Статистика доступна в локальном режиме Vite')
  await page.clock.setFixedTime(new Date('2026-12-12T12:00:00Z'))
  await page.goto('./preview/statistics')

  const periods = page.getByRole('tablist', { name: 'Период отчёта' })
  const grouping = page.getByRole('button', { name: /^Группировка:/ })
  const groupOptions = page.getByRole('menu')
  const weeks = groupOptions.getByRole('menuitemradio', { name: 'По дате · недели', exact: true })
  const months = groupOptions.getByRole('menuitemradio', { name: 'По дате · месяцы', exact: true })

  await periods.getByRole('tab', { name: 'Месяц', exact: true }).click()
  await grouping.click()
  await expect(months).toBeVisible()
  await weeks.click()
  await expect(grouping).toHaveAccessibleName('Группировка: По дате · недели')

  for (const [period, label] of [['7 дней', 'По дате · дни'], ['Сегодня', 'По дате'], ['Вчера', 'По дате']]) {
    await periods.getByRole('tab', { name: period, exact: true }).click()
    await expect(grouping).toHaveAccessibleName('Группировка: ' + label)
    await expect(page.getByRole('searchbox', { name: 'Поиск по дате' })).toBeVisible()
    await grouping.click()
    const daily = groupOptions.getByRole('menuitemradio', { name: label, exact: true })
    await expect(daily).toHaveAttribute('aria-checked', 'true')
    await expect(weeks).toHaveCount(0)
    await expect(months).toHaveCount(0)
    await expect(groupOptions.getByRole('menuitemradio', { name: 'По офферам', exact: true })).toBeVisible()
    await daily.click()
    await expect(groupOptions).toBeHidden()
  }
})

test('Воронка считает конверсии как разницу между лидами и отказами КЦ', async ({ page }) => {
  test.skip(Boolean(process.env.FIXLY_TEST_URL), 'Статистика доступна в локальном режиме Vite')

  await page.clock.setFixedTime(new Date('2026-12-12T12:00:00Z'))
  await page.goto('./preview/statistics')
  const funnel = page.getByRole('region', { name: 'Воронка', exact: true })
  const periods = page.getByRole('tablist', { name: 'Период отчёта' })

  async function checkFunnel() {
    const values = await Promise.all(['Всего лидов', 'Не прошли КЦ', 'Конверсии'].map(async (label) => {
      const card = funnel.locator('.dashboard-metric').filter({ has: page.getByText(label, { exact: true }) })
      const text = await card.locator('.dashboard-metric-value strong').innerText()
      return Number(text.replace(/\s/g, ''))
    }))
    const [leads, rejected, conversions] = values
    expect(leads).toBeGreaterThan(0)
    expect(conversions).toBe(leads - rejected)
    return leads
  }

  for (const label of ['Сегодня', 'Вчера', '7 дней', 'Месяц', '90 дней']) {
    await test.step(label, async () => {
      const tab = periods.getByRole('tab', { name: label, exact: true })
      await tab.click()
      await expect(tab).toHaveAttribute('aria-selected', 'true')
      await checkFunnel()
    })
  }

  await periods.getByRole('tab', { name: 'Свой период', exact: true }).click()
  const dates = page.getByRole('dialog', { name: 'Свой период' })
  await dates.getByLabel('Начало').fill('01.12.2026')
  await dates.getByLabel('Конец').fill('10.12.2026')
  await dates.getByRole('button', { name: 'Применить' }).click()
  await expect(periods.getByRole('tab', { name: /Свой период:/ })).toHaveAttribute('aria-selected', 'true')
  const unfilteredLeads = await checkFunnel()

  await page.getByRole('button', { name: 'Фильтры', exact: true }).click()
  const filters = page.getByRole('dialog', { name: 'Фильтры', exact: true })
  await filters.getByRole('checkbox').first().click()
  await filters.getByRole('button', { name: 'Применить' }).click()
  await expect(filters).toBeHidden()
  expect(await checkFunnel()).toBeLessThan(unfilteredLeads)
})
