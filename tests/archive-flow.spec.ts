import { expect, test } from '@playwright/test'

for (const width of [390, 1440]) {
  test(`Архивный поток показывает подключения только для просмотра при ширине ${width}`, async ({page}) => {
    await page.setViewportSize({width, height: 900})
    await page.goto('./preview/flows/1072')
    await page.getByRole('dialog',{name:'Риск отключения номера'}).getByRole('button',{name:'Напомнить позже'}).click()
    await page.getByRole('button', {name:'Архивировать', exact:true}).click()
    await page.getByRole('dialog').getByRole('button', {name:'Архивировать'}).click()
    const detail = page.locator('.flow-detail')
    await expect(detail.getByText('Поток в архиве')).toHaveCount(0)
    const actions = detail.locator('.flow-detail-actions')
    const restore = actions.getByRole('button', {name:'Восстановить'})
    await expect(restore).toHaveAttribute('data-button-size', 'default')
    await expect(restore).toHaveAttribute('data-button-variant', 'default')
    const copy = actions.getByRole('button', {name:'Дублировать'})
    const left = await restore.boundingBox()
    const right = await copy.boundingBox()
    expect(left!.height).toBe(right!.height)
    expect(left!.x + left!.width).toBeLessThan(right!.x)
    expect(left!.y + left!.height / 2).toBeCloseTo(right!.y + right!.height / 2, 0)
    await expect(detail.locator('.flow-detail-grid h2')).toHaveText(['Параметры потока','Метки потока'])
    await expect(detail.getByText('API-канал')).toHaveCount(0)
    await expect(detail.getByRole('button', {name:/Редактировать|Изменить/, includeHidden:true})).toHaveCount(0)
    for (const title of ['Заявки с форм', 'Телефония']) {
      const section = detail.locator('.flow-setup-accordion').filter({hasText:title})
      await section.getByRole('button').click()
      await expect(section.getByRole('table')).toBeVisible()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await restore.click()
    await page.getByRole('dialog').getByRole('button', {name:'Восстановить'}).click()
    await expect(restore).toHaveCount(0)
    await expect(detail.getByRole('button', {name:'Архивировать'})).toBeVisible()
  })
}

test('В архиве Авито показано вместо форм и телефонии', async ({page}) => {
  await page.goto('./preview/flows/1031')
  const detail = page.locator('.flow-detail')
  await expect(detail.getByRole('button',{name:'Восстановить'})).toBeVisible()
  const channels = detail.locator('.flow-setup-channel-title')
  await expect(channels).toHaveText([/^Авито/, /^Постбэки/])
  await detail.locator('.flow-setup-accordion').filter({hasText:'Авито'}).getByRole('button').click()
  await expect(detail.getByText('Объявления', {exact:true})).toBeVisible()
})

for (const width of [390, 1440]) {
  test(`Статистика сразу после заголовка в активном и архивном потоке при ширине ${width}`, async ({page}) => {
    await page.setViewportSize({width, height: 900})
    for (const id of ['1072', '1031']) {
      await page.goto('./preview/flows/' + id)
      if (id === '1072') await page.getByRole('button',{name:'Напомнить позже'}).click()
      await expect(page.locator('.flow-detail-header + .flow-active-sections .flow-active-overview > :first-child > .flow-detail-toolbar')).toBeVisible()
    }
  })
}
