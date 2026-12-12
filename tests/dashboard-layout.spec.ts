import { expect, test } from '@playwright/test'

const mobileWidths = [320, 375, 393, 430, 640, 1279]
const states = ['ok', 'moderation', 'zero_payout'] as const

test('На мобильном каталог офферов показывает две карточки в ряд', async ({ page }) => {
  await page.goto('./preview/offers')
  const cards = page.getByRole('list', { name: 'Каталог офферов' }).getByRole('listitem')
  await expect(cards.nth(1)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  for (const width of [320, 393, 430, 640, 1279]) {
    await page.setViewportSize({ width, height: 900 })
    const [left, right, next] = await Promise.all([0, 1, 2].map(index => cards.nth(index).boundingBox()))
    expect(right!.y).toBeCloseTo(left!.y, 1)
    expect(right!.width).toBeCloseTo(left!.width, 1)
    expect(right!.x - left!.x - left!.width).toBeCloseTo(12, 1)
    expect(next!.x).toBeCloseTo(left!.x, 1)
    expect(next!.y).toBeGreaterThan(left!.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

test('В географии оффера выбор города и скачивание заполняют строку под поиском на мобильном', async ({ page }) => {
  await page.goto('./preview/offers/odor-removal')
  await page.getByRole('tab', { name: 'География', exact: true }).click()
  const search = page.getByRole('searchbox', { name: 'Поиск по городам' })
  const cities = page.getByRole('button', { name: 'Группа городов: Все города' })
  const download = page.getByRole('button', { name: 'Скачать географию' })
  const toolbar = page.locator('.offer-geo-toolbar')

  for (const width of [320, 640, 1279, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    const [field, dropdown, action, panel] = await Promise.all(
      [search, cities, download, toolbar].map(async (locator) => (await locator.boundingBox())!),
    )
    expect(dropdown.y).toBeCloseTo(action.y, 0)
    expect(action.x + action.width).toBeCloseTo(panel.x + panel.width, 0)
    if (width < 1280) {
      expect(dropdown.y).toBeGreaterThanOrEqual(field.y + field.height)
      expect(dropdown.x).toBeCloseTo(field.x, 0)
      expect(field.width).toBeCloseTo(panel.width, 0)
    } else {
      expect(dropdown.y).toBeCloseTo(field.y, 0)
    }
  }
})

test('Боковое меню плавно меняет ширину в обоих режимах движения', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })

  for (const [mode, duration] of [['no-preference', 280], ['reduce', 160]] as const) {
    await page.emulateMedia({ reducedMotion: mode })

    for (const path of ['./preview/dashboard', './design-system#sidebar-navigation']) {
      await test.step(`${mode} · ${path}`, async () => {
        await page.goto(path)
        const sidebar = page.getByRole('complementary', { name: 'Боковое меню кабинета' })
        await expect(sidebar).toHaveCSS('width', '268px')
        const transition = await sidebar.evaluate((menu) => new Promise<{
          time: number; width: number; adjacentColumn?: number
        } | null>((resolve) => {
          const events = new AbortController()
          const timeout = window.setTimeout(() => {
            events.abort()
            resolve(null)
          }, 1500)
          menu.addEventListener('transitionrun', (event) => {
            if (event.target !== menu) return
            window.clearTimeout(timeout)
            events.abort()
            const [animation] = menu.getAnimations()
            const time = animation?.effect?.getComputedTiming().duration
            if (typeof time !== 'number') {
              resolve(null)
              return
            }

            animation.pause()
            animation.currentTime = time / 4
            const width = menu.getBoundingClientRect().width
            const adjacentColumn = menu.parentElement?.querySelector('.preview-column')?.getBoundingClientRect().left
            animation.finish()
            resolve({ time, width, adjacentColumn })
          }, { signal: events.signal })
          menu.querySelector<HTMLButtonElement>('.preview-collapse')!.click()
        }))

        expect(transition?.time).toBe(duration)
        expect(transition!.width).toBeGreaterThan(76)
        expect(transition!.width).toBeLessThan(268)
        if (transition?.adjacentColumn !== undefined) expect(transition.adjacentColumn).toBeCloseTo(transition.width, 1)
        await expect(sidebar).toHaveCSS('width', '76px')
        await sidebar.getByRole('button', { name: 'Развернуть меню' }).click()
        await expect(sidebar).toHaveCSS('width', '268px')
      })
    }
  }
})

test('Шапка сохраняет положение при переходе из главной в каталог офферов', async ({ page }) => {
  const sidebar = page.locator('.preview-sidebar')
  const header = page.locator('.preview-header')
  const controls = () => header.locator('.dashboard-header-controls > *').evaluateAll((elements) =>
    elements.map((element) => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return [x, y, width, height]
    }),
  )

  for (const [width, collapsed] of [[393, false], [1279, false], [1280, false], [1280, true]] as const) {
    await test.step(`${width} px${collapsed ? ', свёрнутое меню' : ''}`, async () => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('./preview/dashboard')
      await expect(header.getByRole('link', { name: /Уведомления/ })).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      if (collapsed) {
        await sidebar.getByRole('button', { name: 'Свернуть меню' }).click()
        await expect(sidebar).toHaveCSS('width', '76px')
      }
      const before = await controls()
      expect(before).toHaveLength(4)

      if (width < 1280) await header.getByRole('button', { name: 'Открыть меню' }).click()
      const menu = width < 1280 ? page.getByRole('dialog', { name: 'Меню кабинета' }) : sidebar
      await menu.getByRole('link', { name: 'Офферы', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Офферы', exact: true, level: 1 })).toBeVisible()
      if (width < 1280) await expect(menu).toBeHidden()
      await expect.poll(controls).toEqual(before)
    })
  }
})

for (const state of states) {
  test(`Главная в состоянии ${state}`, async ({ page }) => {
    await page.goto(`./preview/dashboard?state=${state}`)
    const balance = page.locator('.dashboard-balance')
    await expect(balance).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    for (const width of mobileWidths) {
      await test.step(`Ширина ${width} px`, async () => {
        await page.setViewportSize({ width, height: 900 })
        const [headerGap, menuOffset] = await page.locator('.preview-main').evaluate((main) => {
          const menu = document.querySelector('.preview-menu-trigger')!.getBoundingClientRect()
          const content = main.firstElementChild!.getBoundingClientRect()
          return [content.top - menu.bottom, menu.left - content.left]
        })
        expect(headerGap).toBeCloseTo(32, 1)
        expect(menuOffset).toBeCloseTo(0, 1)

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
          expect(tabs).toHaveLength(5)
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
          const metricCard = (await page.locator('.dashboard-metrics .dashboard-metric').first().boundingBox())!
          const metricDot = (await page.getByRole('group', { name: 'Переключение показателей' }).getByRole('button').first().boundingBox())!
          expect(metricDot.y - (metricCard.y + metricCard.height)).toBeCloseTo(4, 1)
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
  await expect(menu.getByRole('button', { name: 'Закрыть панель' })).toHaveCount(0)
  await page.touchscreen.tap(385, 40)
  await expect(menu).toBeHidden()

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
  await page.clock.setFixedTime(new Date('2026-12-08T12:00:00Z'))
  await page.goto('./preview/dashboard')

  const yesterday = page.getByRole('button', { name: 'Вчера', exact: true })
  await yesterday.tap()
  await expect(yesterday).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.dashboard-chart-targets button').first()).toHaveAttribute('aria-label', /^07\.12, 8:00\. Вчера/)

  const week = page.getByRole('button', { name: '7 дней', exact: true })
  await week.tap()
  await expect(week).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Свой период' }).tap()
  const period = page.getByRole('dialog', { name: 'Выберите период' })
  await expect(period.getByPlaceholder('С', { exact: true })).toBeVisible()
  await expect(period.getByPlaceholder('По', { exact: true })).toBeVisible()
  await period.getByRole('button', { name: 'Применить' }).tap()
  await expect(period.getByRole('alert')).toBeVisible()
  await page.getByLabel('С', { exact: true }).fill('18.11.2026')
  await page.getByLabel('По', { exact: true }).fill('18.11.2026')
  await period.getByRole('button', { name: 'Открыть календарь' }).last().tap()
  const calendar = page.getByRole('dialog', { name: 'Выбор даты' })
  await expect(calendar).toBeVisible()
  await calendar.locator('[data-day="2026-11-23"] button').tap()
  await expect(page.getByLabel('По', { exact: true })).toHaveValue('23.11.2026')
  for (const width of [320, 393]) {
    await page.setViewportSize({ width, height: 852 })
    const sizes = await period.evaluate(async (panel) => {
      await document.fonts.ready
      const inputs = [...panel.querySelectorAll('input')]
      const buttons = [...panel.querySelectorAll('form button[data-button-size="sm"]:not(.date-input-trigger)')]
      const title = getComputedStyle(panel.querySelector('[data-slot="popover-title"]')!)
      const measure = document.createElement('canvas').getContext('2d')!
      const gap = ([first, second]: Element[]) => second.getBoundingClientRect().left - first.getBoundingClientRect().right
      return {
        fields: gap(inputs),
        buttons: gap(buttons),
        title: [title.fontSize, title.fontWeight],
        fits: inputs.every((input) => {
          const style = getComputedStyle(input)
          measure.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
          const insets = [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth]
            .reduce((sum, size) => sum + Number.parseFloat(size), 0)
          return input.getBoundingClientRect().width - insets >= measure.measureText(input.value).width
        }),
      }
    })
    expect(sizes.fields).toBeCloseTo(12, 1)
    expect(sizes.buttons).toBeCloseTo(8, 1)
    expect(sizes.title).toEqual(['14px', '600'])
    expect(sizes.fits).toBe(true)
  }
  await page.getByRole('button', { name: 'Применить' }).tap()
  const customPeriod = page.locator('.dashboard-periods [data-custom="true"]')
  await expect(customPeriod).toHaveText('18–23 ноября')
  await customPeriod.tap()
  await page.getByLabel('С', { exact: true }).fill('10.12.2025')
  await page.getByLabel('По', { exact: true }).fill('01.01.2026')
  await page.getByRole('button', { name: 'Применить' }).tap()
  await expect(customPeriod).toHaveText('10 декабря 2025 — 1 января')
  await customPeriod.tap()
  await page.getByLabel('По', { exact: true }).fill('20.12.2025')
  await page.getByRole('button', { name: 'Применить' }).tap()
  await expect(customPeriod).toHaveText('10–20 декабря 2025')
  await page.setViewportSize({ width: 320, height: 852 })
  expect(await customPeriod.evaluate((button) => button.scrollWidth <= button.clientWidth)).toBe(true)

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

test('Свой период ограничен сегодняшним днём по Москве', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-07T21:30:00Z'))
  await page.goto('./preview/dashboard')
  await page.getByRole('button', { name: 'Свой период' }).tap()

  const period = page.getByRole('dialog', { name: 'Выберите период' })
  const from = period.getByRole('textbox', { name: 'С', exact: true })
  const to = period.getByRole('textbox', { name: 'По', exact: true })
  await from.fill('09.12.2026')
  await to.fill('09.12.2026')
  const apply = period.getByRole('button', { name: 'Применить' })
  await apply.tap()
  await expect(period.getByRole('alert')).toContainText('по сегодня')
  await expect(from).toHaveAttribute('aria-invalid', 'true')
  await expect(to).toHaveAttribute('aria-invalid', 'true')

  const calendar = page.getByRole('dialog', { name: 'Выбор даты' })
  for (const trigger of await period.getByRole('button', { name: 'Открыть календарь' }).all()) {
    await trigger.tap()
    await expect(calendar.locator('[data-day="2026-12-09"] button')).toBeDisabled()
    await expect(calendar.locator('.calendar-arrow').last()).toBeDisabled()
    await calendar.locator('[data-day="2026-12-08"] button').tap()
  }
  await expect(from).toHaveValue('08.12.2026')
  await expect(to).toHaveValue('08.12.2026')
  await apply.tap()
  await expect(period).toBeHidden()
  await expect(page.locator('.dashboard-periods [data-custom="true"]')).toHaveText('Сегодня')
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
