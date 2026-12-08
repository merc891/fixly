import { expect, test } from '@playwright/test'

const mobileWidths = [320, 375, 393, 430, 640, 1279]
const states = ['ok', 'moderation', 'zero_payout'] as const

for (const state of states) {
  test(`Главная в состоянии ${state}`, async ({ page }) => {
    await page.goto(`./preview/dashboard?state=${state}`)
    const balance = page.locator('.dashboard-balance')
    await expect(balance).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    for (const width of mobileWidths) {
      await test.step(`Ширина ${width} px`, async () => {
        await page.setViewportSize({ width, height: 900 })
        const headerGap = await page.locator('.preview-main').evaluate((main) => {
          const menu = document.querySelector('.preview-menu-trigger')!
          return main.firstElementChild!.getBoundingClientRect().top - menu.getBoundingClientRect().bottom
        })
        expect(headerGap).toBeCloseTo(32, 1)

        const card = await balance.evaluate((element) => {
          const box = element.getBoundingClientRect()
          const button = element.querySelector('button')!.getBoundingClientRect()
          return {
            ratio: box.width / box.height,
            bottomGap: box.bottom - button.bottom,
            buttonWidth: button.width,
            cardWidth: box.width,
            overflow: document.documentElement.scrollWidth > window.innerWidth,
          }
        })
        expect(card.ratio).toBeCloseTo(1.5, 2)
        expect(card.bottomGap).toBeCloseTo(16, 1)
        expect(card.overflow).toBe(false)

        const [trackStart, trackEnd] = await page.locator(state === 'moderation' ? '.dashboard-setup-track' : '.offer-list').evaluate((track) => {
          const viewport = track.getBoundingClientRect()
          const panel = track.closest('.dashboard-setup, .preview-analytics')!.getBoundingClientRect()
          return [viewport.left - panel.left, panel.right - viewport.right]
        })
        expect(trackStart).toBeCloseTo(20, 1)
        expect(trackEnd).toBeCloseTo(0, 1)

        const pagination = page.locator(state === 'moderation' ? '.dashboard-setup .carousel-pagination' : '.preview-analytics .offer-pagination')
        const dotInset = await pagination.locator('button').first().evaluate((button) => {
          const hitArea = button.getBoundingClientRect()
          const dotHeight = Number.parseFloat(getComputedStyle(button, '::after').height)
          const dotBottom = hitArea.top + (hitArea.height + dotHeight) / 2
          return button.closest('.dashboard-setup, .preview-analytics')!.getBoundingClientRect().bottom - dotBottom
        })
        expect(dotInset).toBeCloseTo(20, 1)

        if (state !== 'moderation') {
          expect(card.buttonWidth).toBeCloseTo(card.cardWidth - 32, 1)
          const tabs = await page.locator('.dashboard-periods button').evaluateAll((buttons) =>
            buttons.map((button) => ({
              top: Math.round(button.getBoundingClientRect().top),
              clipped: button.scrollWidth > button.clientWidth,
            })),
          )
          expect(tabs).toHaveLength(4)
          expect(new Set(tabs.map(({ top }) => top)).size).toBe(1)
          expect(tabs.some(({ clipped }) => clipped)).toBe(false)
          const track = await page.locator('.dashboard-metrics').evaluate((element) => {
            const viewport = element.getBoundingClientRect()
            const panel = element.closest('.preview-analytics')!.getBoundingClientRect()
            const activeCard = element.querySelector('.dashboard-metric:has([aria-pressed="true"])')!
            const card = activeCard.getBoundingClientRect()
            return {
              leftInset: viewport.left - panel.left,
              rightInset: panel.right - viewport.right,
              bottomClearance: viewport.bottom - card.bottom,
              border: getComputedStyle(activeCard, '::after').borderBottomWidth,
              metricText: [...element.querySelectorAll('.dashboard-metric > .supporting-text, .dashboard-metric-details dt, .dashboard-metric-details dd')]
                .map((text) => getComputedStyle(text).fontSize),
            }
          })
          expect(track.leftInset).toBeCloseTo(20, 1)
          expect(track.rightInset).toBeCloseTo(0, 1)
          expect(track.bottomClearance).toBeCloseTo(4, 1)
          expect(track.border).toBe('1px')
          expect([...new Set(track.metricText)]).toEqual(['14px'])
        } else {
          const cards = await page.locator('.dashboard-setup-card').evaluateAll((elements) => elements.map((element) => {
            const description = element.querySelector('p')!
            const text = document.createRange()
            text.selectNodeContents(description)
            return {
              height: element.getBoundingClientRect().height,
              clearance: element.getBoundingClientRect().bottom - text.getBoundingClientRect().bottom,
            }
          }))
          expect(cards).toHaveLength(5)
          expect(new Set(cards.map(({ height }) => height)).size).toBe(1)
          expect(cards.every(({ clearance }) => clearance >= 24)).toBe(true)
          const inactiveDot = page.locator('.dashboard-setup .carousel-pagination button:not([aria-current="true"])').first()
          await expect(inactiveDot).toHaveCSS('color', 'rgb(184, 184, 184)')
        }
      })
    }

    await page.setViewportSize({ width: 1280, height: 900 })
    for (const label of ['Свернуть меню', 'Развернуть меню']) {
      await expect(page.locator('#finance')).toHaveCSS('height', '380px')
      await page.getByRole('button', { name: label }).tap()
    }
  })
}

test('Боковое меню и выделение текущего раздела на мобильном', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 })
  await page.goto('./preview/dashboard')

  const trigger = page.getByRole('button', { name: 'Открыть меню' })
  const menu = page.getByRole('dialog', { name: 'Меню кабинета' })
  await trigger.tap()
  await expect(menu).toBeVisible()
  await expect(menu).toHaveAttribute('data-side', 'left')
  await expect(menu).toHaveCSS('border-right-width', '0px')
  await expect(menu.getByRole('button', { name: 'Написать личному менеджеру Дмитрию' })).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  expect((await menu.boundingBox())!.width).toBeLessThan(393)

  const active = menu.getByRole('link', { name: 'Дашборд', exact: true })
  await expect(active).toHaveAttribute('aria-current', 'page')
  await expect(active).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await menu.getByRole('link', { name: 'Потоки', exact: true }).tap()
  await expect(menu).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Потоки' })).toBeVisible()

  await trigger.tap()
  await expect(menu.getByRole('link', { name: 'Потоки', exact: true })).toHaveAttribute('aria-current', 'page')
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()

  await trigger.tap()
  await expect(menu).toBeVisible()
  await page.setViewportSize({ width: 1280, height: 852 })
  await expect(menu).toBeHidden()
  await expect(page.locator('.preview-sidebar').getByRole('link', { name: 'Потоки', exact: true })).toHaveAttribute('aria-current', 'page')
})

test('Выбор периода и показателя на мобильном', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 })
  await page.goto('./preview/dashboard')

  const week = page.getByRole('button', { name: '7 дней', exact: true })
  await week.tap()
  await expect(week).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Свой период' }).tap()
  await page.getByLabel('С', { exact: true }).fill('2026-11-18')
  await page.getByLabel('По', { exact: true }).fill('2026-11-23')
  await page.getByRole('button', { name: 'Применить' }).tap()
  await expect(page.locator('.dashboard-periods [data-custom="true"]')).toContainText('18')

  await page.getByRole('button', { name: 'График: Лидов пришло' }).tap()
  const selected = page.getByRole('button', { name: 'График: Лидов пришло' })
  await expect(selected).toHaveAttribute('aria-pressed', 'true')
  await expect(selected).toHaveCSS('box-shadow', 'none')

  const pagination = page.getByRole('group', { name: 'Переключение показателей' })
  await pagination.getByRole('button', { name: 'Подтверждено', exact: true }).tap()
  await expect(page.getByRole('button', { name: 'График: Подтверждено' })).toHaveAttribute('aria-pressed', 'true')
  await pagination.getByRole('button', { name: 'Начислено', exact: true }).tap()
  await expect(page.getByRole('button', { name: 'График: Начислено' })).toHaveAttribute('aria-pressed', 'true')
})

test('Подтверждение выплаты на узком экране', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 852 })
  await page.goto('./preview/dashboard')

  await page.getByRole('button', { name: 'Вывести', exact: true }).tap()
  await page.getByRole('button', { name: 'Подтвердить в демо', exact: true }).tap()
  const mobileStatus = page.locator('.dashboard-payout-status-mobile')
  await expect(mobileStatus).toBeVisible()

  const card = (await page.locator('.dashboard-balance').boundingBox())!
  const payout = (await page.getByRole('button', { name: 'Вывести', exact: true }).boundingBox())!
  const status = (await mobileStatus.boundingBox())!
  expect(card.width / card.height).toBeCloseTo(1.5, 2)
  expect(card.y + card.height - payout.y - payout.height).toBeCloseTo(16, 1)
  expect(status.y).toBeGreaterThan(card.y + card.height)
})
