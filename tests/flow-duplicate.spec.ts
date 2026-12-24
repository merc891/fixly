import { expect, test } from '@playwright/test'

for (const mode of ['все', 'через меню выбранной строки', 'один']) {
  test('Дублирование активных потоков · ' + mode, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('./preview/flows')
    const names = page.locator('.flow-table .flow-name-button')
    await expect(names.first()).toBeVisible()
    const originals = await names.allTextContents()
    expect(originals.length).toBeGreaterThan(1)
    const selected = mode === 'один' ? originals.slice(0, 1) : originals
    if (mode !== 'один') await page.getByLabel('Выбрать все потоки на странице').click()
    if (mode === 'все') {
      await page.locator('.toast-actions').getByText('Дублировать').click()
    } else {
      await page.getByLabel('Действия потока «' + originals[0] + '»').click()
      await page.getByRole('menuitem', { name: 'Дублировать' }).click()
    }
    const dialog = page.getByRole('dialog', { name: /Дублировать/ })
    await expect(dialog).toContainText('Дублировать ' + selected.length)
    await dialog.getByRole('button', { name: 'Дублировать' }).click()
    await expect(page).toHaveURL(/status=unfinished/)
    const copies = names.filter({ hasText: '(копия)' })
    await expect(copies).toHaveCount(selected.length)
    expect((await copies.allTextContents()).sort()).toEqual(selected.map(name => name + ' (копия)').sort())
    await page.reload()
    await expect(copies).toHaveCount(selected.length)
  })
}
