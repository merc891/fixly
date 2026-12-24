import {expect, test, type Page} from '@playwright/test'

const tab = (page:Page, name:string) => page.getByRole('tab',{name,exact:true}).click()
const click = (page:Page, name:string) => page.getByRole('button',{name,exact:true}).click()
const open = (page:Page, id:string) => page.goto('./preview/flows/' + id)

const reminder = (page:Page) => page.getByRole('dialog',{name:'Поток готов, защитите его от спама за 1 минуту'})
for (const [width, reducedMotion] of [[1440, 'reduce'], [390, 'no-preference']] as const) {
  test(`Напоминания открывают нужный блок под шапкой · ${width}`, async ({page}) => {
    await page.setViewportSize({width, height: 800})
    await page.emulateMedia({reducedMotion})
    for (const [id, action, title] of [['1042','Подключить','Защита от спама'], ['1072','Настроить телефонию','Телефония']]) {
      await open(page, id)
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button',{name:action,exact:true}).click()
      await expect(dialog).toBeHidden()
      const trigger = page.getByRole('button',{name:title,exact:true})
      await expect(trigger).toHaveAttribute('aria-expanded','true')
      await expect.poll(() => trigger.evaluate(button => {
        const block = button.closest('.flow-setup-accordion')!
        const panel = block.querySelector('[data-slot="collapsible-content"]')!
        if (!panel.clientHeight || panel.clientHeight < panel.scrollHeight) return 'opening'
        const top = block.getBoundingClientRect().top
        const header = document.querySelector('.preview-header')!.getBoundingClientRect().bottom
        const remaining = document.documentElement.scrollHeight - window.scrollY - innerHeight
        return top >= header && (top <= header + 24 || remaining <= 1) ? 'aligned' : {top,header,remaining}
      }), {timeout: 2000}).toBe('aligned')
    }
  })
}

async function dismissReminder(page:Page) {
  await reminder(page).getByRole('button',{name:'Закрыть'}).click()
  await expect(reminder(page)).toBeHidden()
}

test('Напоминание о защите открывает установку и откладывается до следующего входа', async ({page}) => {
  await open(page,'1042')
  const actions = reminder(page).locator('[data-slot="dialog-footer"] button')
  await expect(actions).toHaveText(['Напомнить позже','Подключить'])
  await expect(reminder(page)).toBeFocused()
  await expect(actions.first()).toHaveCSS('outline-style','none')
  await page.keyboard.press('Tab')
  await expect(actions.first()).toBeFocused()
  await reminder(page).getByRole('button',{name:'Подключить'}).click()
  await expect(reminder(page)).toBeHidden()
  await expect(page.getByRole('heading',{name:'Установите код на сайт'})).toBeInViewport()
  await page.reload()
  await reminder(page).getByRole('button',{name:'Напомнить позже'}).click()
  await expect(reminder(page)).toBeHidden()
  await expect(page.getByRole('button',{name:'Защита от спама'})).toHaveAttribute('aria-expanded','false')
  await page.reload()
  await expect(reminder(page)).toBeVisible()
  await open(page,'1072')
  await expect(page.getByRole('dialog',{name:'Риск отключения номера'})).toBeVisible()
})

test('Новый поток без сниппета не наследует отказ от напоминания из прошлой сессии', async ({page}) => {
  await open(page,'1047')
  await page.waitForFunction(() => sessionStorage.getItem('fixly-preview-flows-v1') !== null)
  await page.evaluate(() => {
    const key = 'fixly-preview-flows-v1'
    const flows = JSON.parse(sessionStorage.getItem(key)!)
    const direct = flows.find((flow:{id:string}) => flow.id === '1042')
    sessionStorage.setItem(key,JSON.stringify([...flows,{...direct,id:'1098',basicsComplete:true}]))
    localStorage.setItem('fixly-snippet-reminder-muted-1098','true')
  })
  await open(page,'1098?tab=connection')
  await expect(reminder(page)).toBeVisible()
  await dismissReminder(page)
  await open(page,'1098')
  await reminder(page).getByRole('button',{name:'Напомнить позже'}).click()
  await expect(reminder(page)).toBeHidden()
  await expect(page.getByRole('button',{name:'Защита от спама'})).toHaveAttribute('aria-expanded','false')
})

for (const reducedMotion of ['reduce','no-preference'] as const) {
  test(`Напоминание плавно появляется при входе · ${reducedMotion}`, async ({page}) => {
    await page.emulateMedia({reducedMotion})
    await page.addInitScript(() => {
      document.addEventListener('transitionstart', event => {
        const dialog = event.target
        if (dialog instanceof HTMLElement && dialog.matches('.flow-reminder-dialog')) {
          dialog.dataset[event.propertyName] = 'started'
        }
      })
    })
    await open(page,'1042')
    await expect(reminder(page)).toHaveAttribute('data-opacity', 'started')
    await expect(reminder(page)).toHaveCSS('opacity', '1')
    if (reducedMotion === 'reduce') await expect(reminder(page)).not.toHaveAttribute('data-scale', 'started')
    else await expect(reminder(page)).toHaveAttribute('data-scale', 'started')
  })
}

test('Проверочные потоки заменяют старые, сохраняя черновики и архив', async ({page}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('fixly-preview-flows-v1')) return
    const example = {name:'Старый поток', source:'SEO-сайты', offer:'Ремонт стиральных машин', date:'2026-10-06'}
    sessionStorage.setItem('fixly-preview-flows-v1', JSON.stringify([
      {...example, id:'1200', status:'active'},
      {...example, id:'1201', status:'draft', basicsComplete:true},
      {...example, id:'1202', status:'draft', name:'Сохранённый черновик'},
      {...example, id:'1042', status:'archive', name:'Сохранённый архив'},
    ]))
  })
  await page.goto('./preview/flows')
  const rows = page.getByRole('table',{name:'Список потоков'}).locator('tbody tr')
  await expect(rows).toHaveCount(6)
  for (const signal of ['В порядке','Нет заявок','Риск отключения номера','Без сниппета']) {
    await expect(page.getByText(signal,{exact:true}).first()).toBeVisible()
  }
  await page.goto('./preview/flows?status=unfinished')
  await expect(rows).toHaveCount(6)
  await page.goto('./preview/flows?status=draft')
  await expect(rows).toHaveCount(1)
  await expect(rows.last()).toContainText('Сохранённый черновик')
  await page.goto('./preview/flows?status=archive')
  await expect(rows).toHaveCount(1)
  await expect(rows.last()).toContainText('Сохранённый архив')
  await page.reload()
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem('fixly-preview-flows-v1')!)) as {
    id:string; status:string; source:string; basicsComplete?:boolean
  }[]
  expect(saved).toHaveLength(14)
  expect(new Set(saved.map(flow => flow.id)).size).toBe(14)
  for (const sources of [
    saved.filter(flow => flow.status === 'active').map(flow => flow.source),
    saved.filter(flow => flow.status === 'draft' && flow.basicsComplete).map(flow => flow.source),
  ]) {
    expect(sources.sort()).toEqual(['Авито','Карты','Маркетплейсы','SEO-сайты','Таргет','Яндекс Директ'].sort())
  }
})

test('Сброс подключений при смене источника на Авито требует подтверждения', async ({page}) => {
  await open(page,'1042')
  await dismissReminder(page)
  await click(page,'Изменить')
  await page.getByRole('button',{name:/Источник/}).click()
  await page.getByRole('menuitemradio',{name:'Авито'}).click()
  await click(page,'Сохранить')
  const dialog = page.getByRole('dialog',{name:'Сменить источник потока?'})
  await dialog.getByRole('button',{name:'Отмена'}).click()
  await click(page,'Заявки с форм')
  await expect(page.getByRole('table',{name:'Связанные поля формы'})).toContainText('phone')
  await click(page,'Сохранить')
  await dialog.getByRole('button',{name:'Сменить источник'}).click()
  await expect(page.getByText('Подключите Авито',{exact:true})).toBeVisible()
  await expect(page.getByRole('button',{name:'Активировать поток'})).toBeDisabled()
})

test('Активный вебхук сохраняет настройки до подтверждения и при отключении', async ({page}) => {
  await open(page,'1042')
  await dismissReminder(page)
  await expect(page.getByRole('region',{name:'Статистика потока'})).toBeVisible()
  await expect(page.getByRole('tablist',{name:'Разделы потока'})).toHaveCount(0)
  await expect(page.getByRole('table',{name:'Параметры потока'})).toBeVisible()
  await click(page,'Заявки с форм')
  const table = page.getByRole('table',{name:'Связанные поля формы'})
  await expect(table).toContainText('phone')
  await click(page,'Изменить поля')
  await expect(page.getByText(/До сохранения изменений/)).toBeVisible()
  await page.getByRole('link',{name:'Отменить изменения'}).click()
  await expect(table).toContainText('phone')
  await click(page,'Отключить канал')
  await expect(page.getByRole('heading',{name:'Подключите форму'})).toBeVisible()
  await page.locator('[data-step="hook"]').getByRole('button',{name:'Далее'}).click()
  await click(page,'Подключить заявки')
  await expect(table).toContainText('phone')
  await expect(page.getByRole('button',{name:'Активировать поток'})).toHaveCount(0)
})

const sectionOrder = (page:Page) => page.locator('.flow-active-sections .flow-setup-channel-heading button, .flow-active-sections .flow-detail-report')
  .evaluateAll(items => items.map(item => item.getAttribute('aria-label')))

test('Защита от спама перемещается после установки и при потере сниппета', async ({page}) => {
  await open(page,'1042')
  await dismissReminder(page)
  const protection = page.getByRole('button',{name:'Защита от спама',exact:true})
  const heading = page.locator('.flow-setup-channel-title').filter({hasText:'Защита от спама'})
  await expect(protection).toHaveAttribute('aria-expanded','false')
  await expect(heading).toContainText('Не подключена')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const before = ['Статистика потока','Заявки с форм','Телефония','Защита от спама','Постбэки','Яндекс Метрика']
  const after = ['Статистика потока','Заявки с форм','Защита от спама','Телефония','Постбэки','Яндекс Метрика']
  expect(await sectionOrder(page)).toEqual(before)
  await protection.click()
  const snippet = page.locator('[data-step="snippet"]')
  await expect.poll(() => snippet.evaluate(card => {
    const panel = card.closest('[data-slot="collapsible-content"]')!
    return panel.clientHeight > 0 && panel.clientHeight >= panel.scrollHeight
  })).toBe(true)
  await snippet.getByRole('button',{name:'Далее'}).click()
  await click(page,'Проверить сайт по домену')
  await page.getByLabel('Домен сайта').fill('fixly.example')
  await click(page,'Проверить сайт')
  await expect(page.getByText('Код этого потока найден',{exact:true})).toBeVisible()
  await click(page,'Вернуться к ожиданию первого визита')
  await expect(page.getByRole('heading',{name:'JS-сниппет подключён',exact:true})).toBeVisible({timeout:9000})
  await expect(heading).toContainText('Подключена')
  expect(await sectionOrder(page)).toEqual(after)
  await expect(protection).toBeInViewport()
  await expect(page.getByRole('table',{name:'Активность сниппета'})).toContainText('fixly.example')
  await page.reload()
  await expect(protection).toHaveAttribute('aria-expanded','false')
  expect(await sectionOrder(page)).toEqual(after)
  await protection.click()
  await page.locator('[data-step="snippet"] summary').click()
  await click(page,'Три дня без визитов')
  await expect(heading).toContainText('Не подключена')
  expect(await sectionOrder(page)).toEqual(before)
  await expect(protection).toBeInViewport()
  await expect(page.getByRole('button',{name:'Восстановить сниппет'})).toBeVisible()
  await page.reload()
  const recovery = page.getByRole('dialog',{name:'Верните защиту от спама'})
  await expect(recovery).toBeVisible()
  await expect(page.getByRole('button',{name:'Защита от спама',includeHidden:true})).toHaveAttribute('aria-expanded','false')
  await recovery.getByRole('button',{name:'Напомнить позже'}).click()
  await expect(recovery).toBeHidden()
  await expect(protection).toHaveAttribute('aria-expanded','false')
  await page.reload()
  await recovery.getByRole('button',{name:'Открыть настройки'}).click()
  await expect(recovery).toBeHidden()
  await expect(protection).toHaveAttribute('aria-expanded','true')
  await expect(page.getByRole('heading',{name:'Верните сниппет на сайт'})).toBeInViewport()
  await expect(page.getByRole('button',{name:'Восстановить сниппет'})).toBeVisible()
})

test('Оба проблемных подключения видны под параметрами по одному разу', async ({page}) => {
  await open(page,'1042')
  await dismissReminder(page)
  await expect(page.getByRole('button',{name:'Защита от спама'})).toBeVisible()
  await page.evaluate(() => {
    const key = 'fixly-preview-flows-v1'
    const flows = JSON.parse(sessionStorage.getItem(key)!) as {id:string; connection:Record<string,unknown>}[]
    const direct = flows.find(flow => flow.id === '1042')!
    const risk = flows.find(flow => flow.id === '1072')!
    direct.connection = {...direct.connection, lines:risk.connection.lines}
    sessionStorage.setItem(key,JSON.stringify(flows))
  })
  await page.reload()
  await dismissReminder(page)
  for (const name of ['Защита от спама','Телефония']) {
    await expect(page.getByRole('button',{name,exact:true})).toHaveAttribute('aria-expanded','false')
  }
  expect(await sectionOrder(page)).toEqual(['Статистика потока','Заявки с форм','Телефония','Защита от спама','Постбэки','Яндекс Метрика'])
})

test('Сигналы в списке открывают предупреждения даже после старой отсрочки', async ({page}) => {
  await page.goto('./preview/flows')
  await page.evaluate(() => {
    for (const key of ['fixly-snippet-reminder-1042','fixly-phone-reminder-1072']) {
      localStorage.setItem(key, String(Date.now() + 86400000))
    }
  })
  await page.getByRole('link',{name:/Без сниппета.*Директ/}).click()
  await expect(reminder(page)).toBeVisible()
  await page.goto('./preview/flows')
  await page.getByRole('link',{name:'Риск отключения номера'}).click()
  await expect(page.getByRole('dialog',{name:'Риск отключения номера'})).toBeVisible()
})

test('Прямая ссылка открывает настройку сниппета', async ({page}) => {
  await open(page,'1042?tool=snippet')
  await expect(page.getByRole('heading',{name:'Установите код на сайт'})).toBeVisible()
  await expect(page.getByRole('button',{name:'Защита от спама'})).toBeInViewport()
})

test('Индикатор шага виден только в раскрытой карточке настройки', async ({page}) => {
  const card = (id:string) => page.locator(`.flow-setup-accordion:has([data-step="${id}"])`)
  const progress = (id:string) => card(id).locator('.flow-channel-progress')
  const toggle = (id:string) => card(id).locator('.flow-setup-channel-heading button').click()
  await open(page,'1082')
  await expect(progress('hook')).toBeVisible()
  await expect(progress('phone')).toBeHidden()
  await toggle('phone')
  await expect(progress('hook')).toBeHidden()
  await expect(progress('phone')).toBeVisible()
  await tab(page,'Дополнительные опции')
  await expect(progress('snippet')).toBeVisible()
  await expect(progress('counter')).toBeHidden()
  await toggle('counter')
  await expect(progress('snippet')).toBeHidden()
  await expect(progress('counter')).toBeVisible()
  await open(page,'1042')
  await dismissReminder(page)
  await expect(progress('postback')).toBeHidden()
  await toggle('postback')
  await expect(progress('postback')).toBeVisible()
  await toggle('postback')
  await expect(progress('postback')).toBeHidden()
})

test('На обзоре активного потока можно свернуть оба канала и открывать по одному', async ({page}) => {
  await open(page,'1047?tool=phone')
  const forms = page.getByRole('button',{name:'Заявки с форм',exact:true})
  const phone = page.getByRole('button',{name:'Телефония',exact:true})
  const check = async (expanded: 'forms' | 'phone' | null) => {
    await expect(forms).toHaveAttribute('aria-expanded',String(expanded === 'forms'))
    await expect(phone).toHaveAttribute('aria-expanded',String(expanded === 'phone'))
  }
  await check('phone')
  await phone.click()
  await check(null)
  await forms.click()
  await check('forms')
  await forms.click()
  await check(null)
  await phone.click()
  await check('phone')
  await forms.click()
  await check('forms')
})

test('Подключения активного потока при входе свёрнуты', async ({page}) => {
  await open(page,'1047')
  for (const name of ['Заявки с форм','Телефония','Защита от спама','Яндекс Метрика','Постбэки']) {
    await expect(page.getByRole('button',{name,exact:true})).toHaveAttribute('aria-expanded','false')
  }
})

test('Телефония ранее запущенного потока и потеря доступа к счётчику', async ({page}) => {
  await open(page,'1047?tool=phone')
  const numbers = page.getByRole('table',{name:'Подключённые номера'})
  await expect(numbers.locator('tbody tr')).toHaveCount(2)
  expect(await sectionOrder(page)).toEqual(['Статистика потока','Заявки с форм','Телефония','Защита от спама','Яндекс Метрика','Постбэки'])
  await click(page,'Яндекс Метрика')
  await page.locator('[data-step="counter"] summary').click()
  await click(page,'Отозвать доступ в Яндексе')
  await expect(page.getByRole('button',{name:'Переподключить'})).toBeVisible()
  await expect(numbers).toBeVisible()
  expect(await sectionOrder(page)).toEqual(['Статистика потока','Заявки с форм','Телефония','Защита от спама','Постбэки','Яндекс Метрика'])
})

test('В Авито можно изменить номер, сохранив объявления, и перейти к потокам аккаунта', async ({page}) => {
  await open(page,'1060')
  await expect(page.getByRole('button',{name:'Авито',exact:true})).toHaveAttribute('aria-expanded','false')
  await click(page,'Авито')
  await click(page,'Внести изменения')
  await click(page,'Далее')
  await expect(page.getByText('Выбрано 3 из 12')).toBeVisible()
  await click(page,'Далее')
  await expect(page.locator('.phone-settings p').filter({hasText:'До успешной проверки'})).toContainText('номер отвяжется от потока. Номера из списка уже проверены')
  await page.getByRole('button',{name:/^Ваш номер/}).click()
  await page.getByRole('menuitemradio',{name:'Новый номер'}).click()
  await page.getByLabel('Ваш номер').fill('74951204568')
  await click(page,'Завершить')
  await expect(page.getByRole('dialog')).toContainText('Номер +7 (383) 209-77-15 отвяжется от потока')
  await click(page,'Настроить')
  await expect(page.getByLabel('Ваш номер')).toHaveValue('+7 (495) 120-45-68')
  await click(page,'Проверить связь')
  await expect(page.getByText('Связь установлена, АОН работает')).toBeVisible()
  await click(page,'Завершить')
  await expect(page.getByRole('button',{name:'Внести изменения'})).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await click(page,'Авито')
  await expect(page.locator('[data-step="avito"]').getByRole('cell',{name:'+7 (495) 120-45-68',exact:true})).toBeVisible()
  await expect(page.getByRole('cell',{name:'3 из 12'})).toBeVisible()
  await click(page,'Постбэки')
  await expect(page.locator('[data-step="postback"]')).toBeVisible()
  await expect(page.locator('[data-step="snippet"],[data-step="counter"],[data-step="hook"]')).toHaveCount(0)
  await page.getByRole('link',{name:/Мастерская.*482915/}).click()
  await expect(page.getByRole('tab',{name:'Потоки'})).toHaveAttribute('aria-selected','true')
})

test('Все подключения на одной странице без горизонтальной прокрутки', async ({page}) => {
  for (const width of [375,1280,1536]) {
    await page.setViewportSize({width,height:900})
    await open(page,'1063?tab=additional')
    await expect(page.getByRole('button',{name:'Постбэки',exact:true})).toBeInViewport()
    await expect(page.getByRole('tablist',{name:'Разделы потока'})).toHaveCount(0)
    await click(page,'Защита от спама')
    await expect(page.getByRole('table',{name:'Активность сниппета'})).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  }
})

test('Перенос старой ссылки можно отменить, история правила сохраняется', async ({page}) => {
  await open(page,'1063?tab=additional')
  await expect(page.getByRole('button',{name:/^(Постбэки|Яндекс Метрика)$/,expanded:false})).toHaveCount(2)
  expect(await sectionOrder(page)).toEqual(['Статистика потока','Заявки с форм','Защита от спама','Постбэки','Телефония','Яндекс Метрика'])
  await click(page,'Постбэки')
  const rows = page.getByRole('table',{name:'Правила постбэков'}).getByRole('row')
  const legacy = rows.filter({hasText:'Старая ссылка'})
  const main = rows.filter({hasText:'Правило 1'})
  await legacy.getByRole('button',{name:/Действия правила/}).click()
  await page.getByRole('menuitem',{name:'Перенести в общее правило'}).click()
  await click(page,'Перенести')
  await expect(main).toContainText('Отклонён')
  await page.reload()
  await click(page,'Постбэки')
  await legacy.getByRole('button',{name:/Действия правила/}).click()
  await page.getByRole('menuitem',{name:'Вернуть старую ссылку'}).click()
  await click(page,'Вернуть ссылку')
  await expect(main).not.toContainText('Отклонён')
  await main.getByRole('button',{name:/Действия правила/}).click()
  await page.getByRole('menuitem',{name:'История отправок'}).click()
  await expect(page.getByRole('dialog')).toContainText('44166529')
})

test('Сигнал риска у 1072 меняется вместе с состоянием своего номера', async ({page}) => {
  await open(page,'1072')
  const dialog = page.getByRole('dialog',{name:'Риск отключения номера'})
  await expect(dialog).toContainText('+7 (383) 312-44-90')
  await expect(dialog).toContainText('Включите передачу АОН у оператора')
  await dialog.getByRole('button',{name:'Напомнить позже'}).click()
  await page.reload()
  await dialog.getByRole('button',{name:'Закрыть'}).click()
  const phone = page.locator('[data-step="phone"]')
  const toggle = page.getByRole('button',{name:'Телефония',exact:true})
  const heading = page.locator('.flow-setup-channel-title').filter({hasText:'Телефония'})
  await expect(toggle).toHaveAttribute('aria-expanded','false')
  await expect(heading).toContainText('Не подключена')
  expect(await sectionOrder(page)).toEqual(['Статистика потока','Заявки с форм','Телефония','Постбэки'])
  await page.reload()
  await dialog.getByRole('button',{name:'Настроить телефонию'}).click()
  await expect(toggle).toHaveAttribute('aria-expanded','true')
  await expect(toggle).toBeInViewport()
  await expect(phone).toContainText('Включите передачу АОН у оператора')
  await phone.locator('summary').click()
  await click(page,'Работает')
  await expect(heading).toContainText('Подключена')
  expect(await sectionOrder(page)).toEqual(['Статистика потока','Заявки с форм','Телефония','Постбэки'])
  await expect(toggle).toBeInViewport()
  await expect(page.getByRole('button',{name:'Есть проблемы'})).toHaveCount(0)
  await page.goto('./preview/flows')
  const row = page.getByRole('table',{name:'Список потоков'}).locator('tbody tr').filter({hasText:'2GIS'})
  await expect(row).toContainText('В порядке')
  await open(page,'1072?tool=phone')
  await phone.locator('summary').click()
  await click(page,'Нет связи')
  await expect(phone).toContainText('Звонки не поступают')
  await page.goto('./preview/flows')
  await expect(row).toContainText('Риск отключения номера')
})

test('Сохранённый демопоток 1072 обновляет только исходный номер и сохраняет правки', async ({page}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('fixly-preview-flows-v1')) return
    sessionStorage.setItem('fixly-verification-flows-v1','1')
    sessionStorage.setItem('fixly-preview-flows-v1',JSON.stringify([{
      id:'1072', name:'Мой поток', source:'Карты', offer:'Дератизация', date:'2026-09-18',
      status:'active', phoneTool:'Номер системы', phones:['+7 (383) 312-44-90'], signals:[],
    }]))
  })
  await open(page,'1072')
  await page.getByRole('dialog',{name:'Риск отключения номера'}).getByRole('button',{name:'Настроить телефонию'}).click()
  await expect(page.getByRole('button',{name:'Телефония',exact:true})).toHaveAttribute('aria-expanded','true')
  const phone = page.locator('[data-step="phone"]')
  await expect(phone).toContainText('Включите передачу АОН у оператора')
  await phone.locator('summary').click()
  await click(page,'Работает')
  await expect(page.getByRole('button',{name:'Есть проблемы'})).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('Мой поток',{exact:true}).first()).toBeVisible()
  await expect(page.getByRole('button',{name:'Есть проблемы'})).toHaveCount(0)
})

test('Напоминание «Нет заявок» открывает статистику нужного потока', async ({page}) => {
  await open(page,'1075')
  const dialog = page.getByRole('dialog',{name:'Нет заявок'})
  await expect(dialog).toContainText('За последние 7 дней')
  await expect.poll(() => dialog.locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
  await dialog.getByText('Открыть статистику').click()
  await expect(page).toHaveURL(/statistics\?flow=1075/)
})

test('«Нет заявок» показывается при каждом входе без плашки «Есть проблемы»', async ({page}) => {
  await open(page,'1075')
  const dialog = page.getByRole('dialog',{name:'Нет заявок'})
  await click(page,'Напомнить позже')
  await expect(dialog).toBeHidden()
  await page.evaluate(() => localStorage.setItem('fixly-quiet-reminder-1075', String(Date.now() + 86400000)))
  await page.reload()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button',{name:'Закрыть'}).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Есть проблемы',{exact:true})).toHaveCount(0)
  const leads = page.locator('.flow-detail-metrics .dashboard-metric').filter({has:page.getByText('Лиды',{exact:true})})
  await expect(leads.locator('.dashboard-metric-value strong')).toHaveText('0')
  await tab(page,'90 дней')
  await expect(leads.locator('.dashboard-metric-value strong')).toHaveText(/[1-9]/)
})

test('У Карт и Маркетплейсов доступны постбэки без сниппета и счётчика сайта', async ({page}) => {
  for (const id of ['1072','1075']) {
    await open(page,id+'?tab=additional')
    await click(page,'Постбэки')
    await expect(page.locator('[data-step="postback"]')).toBeVisible()
    await expect(page.locator('[data-step="snippet"],[data-step="counter"]')).toHaveCount(0)
    await click(page,'Телефония')
    const action = id === '1072' ? 'Настроить повторно' : 'Изменить'
    await expect(page.locator('[data-step="phone"]').getByRole('button',{name:action,exact:true})).toBeVisible()
    await expect(page.getByRole('button',{name:'Добавить номер'})).toHaveCount(0)
  }
})
