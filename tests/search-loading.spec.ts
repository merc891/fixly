import { expect, test } from '@playwright/test'

const pages = [
  {
    path: './preview/offers', name: 'Поиск офферов', query: 'тараканов',
    result: 'Открыть оффер: Уничтожение тараканов', role: 'heading', empty: 'По выбранным фильтрам офферы не найдены.',
  },
  {
    path: './preview/offers/odor-removal', tab: 'География', name: 'Поиск по городам', query: 'Москва',
    result: 'Москва', role: 'rowheader', empty: 'По выбранным фильтрам города не найдены',
  },
  {
    path: './preview/flows', name: 'Название или ID потока', query: '#1042',
    result: 'Директ · стиралки', role: 'button', empty: 'По заданным фильтрам ничего не найдено',
  },
  {
    path: './preview/statistics', name: 'Поиск по дате', query: '11.12',
    result: '11 декабря', role: 'rowheader', empty: 'По вашему запросу ничего не найдено',
  },
] as const

for (const example of pages) {
  test(`Поиск показывает скелетон до готовности выдачи · ${example.name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.clock.install({ time: new Date('2026-12-12T12:00:00Z') })
    await page.goto(example.path)
    if ('tab' in example) await page.getByRole('tab', { name: example.tab, exact: true }).click()
    const search = page.getByRole('searchbox', { name: example.name })
    await expect(search).toBeVisible()
    await page.clock.pauseAt(new Date('2026-12-12T12:01:00Z'))

    const busy = page.locator('[aria-busy="true"]').filter({ has: page.locator('[data-slot="skeleton"]') })
    const skeleton = busy.locator('[data-slot="skeleton"]').first()
    const spinner = page.getByRole('status', { name: 'Идёт поиск' })
    const result = page.getByRole(example.role, { name: example.result, exact: true })
    const empty = page.getByRole('status').filter({ hasText: example.empty })

    await search.fill('несуществующий запрос')
    await expect(skeleton).toHaveCSS('animation-name', 'none')
    await expect(spinner).toHaveCSS('animation-name', 'spin')
    await expect(empty).toBeHidden()
    await expect(spinner).toBeVisible()
    await expect(spinner).toHaveCSS('width', '24px')
    await expect(spinner).toHaveCSS('height', '24px')
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const offset = await spinner.evaluate(icon => {
        const areaElement = icon.closest('[aria-busy="true"]')!
        const area = areaElement.getBoundingClientRect()
        const box = icon.getBoundingClientRect()
        const rows = Array.from(areaElement.querySelectorAll('.statistics-placeholder-row'),
          row => row.getBoundingClientRect()).filter(row => row.height > 0)
        const top = rows[0]?.top ?? area.top
        const bottom = rows.at(-1)?.bottom ?? area.bottom
        return Math.max(
          Math.abs(box.left + box.width / 2 - area.left - area.width / 2),
          Math.abs(box.top + box.height / 2 - (top + bottom) / 2),
        )
      })
      expect(offset).toBeLessThan(2)
    }
    await page.clock.runFor(750)
    await search.fill(example.query)
    await page.clock.runFor(500)
    await expect(skeleton).toBeVisible()
    await expect(result).toBeHidden()
    await expect(empty).toBeHidden()
    await page.clock.runFor(499)
    await expect(spinner).toBeVisible()
    await page.clock.runFor(1)
    await expect(result).toBeVisible()
    await expect(spinner).toBeHidden()
    await expect(busy).toHaveCount(0)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await search.fill('несуществующий запрос')
    await expect(skeleton).toBeVisible()
    await expect(skeleton).toHaveCSS('animation-name', 'none')
    await expect(spinner).toHaveCSS('animation-name', 'spin')
    await expect(empty).toBeHidden()
    await page.clock.runFor(1000)
    await expect(empty).toBeVisible()
    await expect(spinner).toBeHidden()
    await expect(busy).toHaveCount(0)

    await search.fill('другой несуществующий запрос')
    await expect(skeleton).toBeVisible()
    await search.fill('')
    await expect(spinner).toBeHidden()
    await expect(busy).toHaveCount(0)
    await expect(empty).toBeHidden()
    await page.clock.runFor(1000)
    await expect(empty).toBeHidden()
  })
}
