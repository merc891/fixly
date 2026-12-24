import { expect, test, type Locator, type Page } from '@playwright/test'
import { recentDeliveries, type PostbackDelivery } from '../src/features/flows/postback-data'

async function openPostbacks(page: Page) {
  await page.goto('./preview/flows/1093')
  await page.getByRole('tab', {name:'Дополнительные опции'}).click()
  await page.getByRole('button', {name:'Постбэки', exact:true}).click()
  return page.locator('.flow-optional-tools [data-step="postback"]')
}

for (const width of [390, 1440]) {
  test(`Постбэки сворачиваются во всех неактивных потоках при ширине ${width}`, async ({page}) => {
    await page.setViewportSize({width, height:900})
    for (const id of ['1096','1095','1093','1094','1062','1082']) {
      await page.goto('./preview/flows/' + id)
      await page.getByRole('tab', {name:'Дополнительные опции'}).click()
      const toggle = page.getByRole('button', {name:'Постбэки', exact:true})
      const panel = page.locator('[data-step="postback"]')
      await expect(toggle).toBeVisible()
      if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click()
      await expect(panel).toBeVisible()
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-expanded','false')
      await expect(panel).toBeHidden()
      await toggle.click()
      await expect(panel).toBeVisible()
      if (id === '1096') {
        const counter = page.getByRole('button',{name:'Яндекс Метрика',exact:true})
        await counter.click()
        await expect(panel).toBeHidden()
        await expect(counter).toHaveAttribute('aria-expanded','true')
      }
    }
  })
}

async function profileAction(row: Locator, page: Page, action: string) {
  await row.getByRole('button', {name:/Действия правила/}).click()
  await page.getByRole('menuitem', {name:action,exact:true}).click()
}

test('Ссылка трекера, проверка полей, коды статусов и редактирование', async ({page}) => {
  const panel = await openPostbacks(page)
  const click = (name: string) => panel.getByRole('button', {name, exact:true}).click()
  const address = panel.getByLabel('Адрес из трекера или CRM')
  await click('Далее')
  await expect(address).toHaveAttribute('aria-invalid', 'true')
  await address.fill('https://crm.example/postback?goal={goal_code}&sum={payout}&status={status}&token=a%26b')
  await expect(address).toHaveValue('https://crm.example/postback')
  await click('Далее')
  const toggle = page.getByRole('button',{name:'Постбэки',exact:true})
  const step = page.getByText('Шаг 2 из 3',{exact:true})
  await expect(step).toBeVisible()
  await toggle.click()
  await expect(step).toBeHidden()
  await toggle.click()
  await expect(step).toBeVisible()
  await expect(panel.getByText(/В ссылке было \{goal_code\}/)).toBeVisible()
  await click('Проверить запрос')
  await panel.getByRole('button', {name:/Данные Fixly для «goal»/}).click()
  await page.getByRole('menuitemradio', {name:/ID клика/}).click()
  const target = panel.getByLabel('Название у вас, строка 1')
  await target.fill('{click_id}')
  await click('Проверить запрос')
  await expect(target).toHaveAttribute('aria-invalid','true')
  await target.fill('subid')
  const example = panel.getByRole('complementary', {name:'Пример отправки'})
  await expect(example.getByText('482915003').first()).toBeVisible()
  const statusSwitch = panel.getByRole('switch', {name:/Свои значения статусов/})
  const statusValue = panel.getByLabel('Значение статуса «Подтверждён»')
  await expect(statusSwitch).not.toBeChecked()
  await statusSwitch.click()
  await statusValue.fill('sale')
  await expect(example.getByText('sale', {exact:true})).toBeVisible()
  await statusSwitch.click()
  await expect(example.getByText('sale', {exact:true})).toHaveCount(0)
  await click('Проверить запрос')
  await expect(panel.locator('.postback-request')).toContainText('status='+encodeURIComponent('Подтверждён'))
  await click('Назад')
  await statusSwitch.click()
  await expect(statusValue).toHaveValue('sale')
  await click('Проверить запрос')
  const request = panel.locator('.postback-request')
  await expect(request).toContainText('subid=482915003&sum=1450&status=sale&token=a%26b')
  await panel.getByRole('tab', {name:'Звонок'}).click()
  await panel.getByRole('radio', {name:'POST'}).click()
  await expect(request.locator('dt')).toHaveText(['subid', 'sum', 'status', 'token'])
  await expect(request.locator('dd > span:last-child')).toHaveText(['719830024', '1200', 'sale', 'a&b'])
  await expect(request).not.toContainText('?')
  await click('Подключить постбэки')
  await expect(panel.getByText('Постбэки подключены')).toBeVisible()
  await panel.getByRole('button',{name:'Правило 1',exact:true}).click()
  await click('Далее')
  await expect(target).toHaveValue('subid')
  await expect(panel.getByLabel('Своё значение для «token»')).toHaveValue('a&b')
  await expect(statusSwitch).toBeChecked()
  await expect(statusValue).toHaveValue('sale')
  await panel.getByText('Отменить изменения').click()
  await expect(panel.getByText('Постбэки подключены')).toBeVisible()
  await panel.getByRole('button',{name:/Действия правила/}).click()
  await expect(page.getByRole('menuitem',{name:'Изменить'})).toBeVisible()
  await expect(page.getByRole('menuitem',{name:'История отправок'})).toHaveCount(0)
})

test('Свои поля вебхука доступны только у заявок', async ({page}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('fixly-verification-flows-v1', '1')
    sessionStorage.setItem('fixly-preview-flows-v1', JSON.stringify([{
      id:'1093', name:'Директ', source:'Яндекс Директ', offer:'Ремонт стиральных машин',
      date:'2026-10-06', status:'draft', basicsComplete:true, scenario:'Компания',
      connection:{channelChecked:true, customFieldsEnabled:true, snippetVerified:true,
        testFields:{sub_id:'banner_42'}, customFields:[{name:'sub_id_1',source:'sub_id'}]},
    }]))
  })
  const panel = await openPostbacks(page)
  const click = (name: string) => panel.getByRole('button', {name, exact:true}).click()
  await panel.getByLabel('Адрес из трекера или CRM').fill('https://crm.example/callback?cid={sub_id}&campaign={utm_campaign}')
  await click('Далее')
  await expect(panel.getByText(/В ссылке было \{sub_id\}/)).toBeVisible()
  await panel.getByRole('button', {name:/Данные Fixly для «cid»/}).click()
  await page.getByRole('menuitemradio', {name:/sub_id · форма/}).click()
  await panel.getByRole('tab', {name:'Звонок'}).click()
  await expect(panel.getByText('Нет у звонков').first()).toBeVisible()
  await expect(panel.getByText('Только заявки', {exact:true})).toBeVisible()
  await click('Проверить запрос')
  const request = panel.locator('.postback-request')
  await expect(request).toContainText('cid=banner_42&campaign=remont')
  await panel.getByRole('tab', {name:'Звонок'}).click()
  await expect(request).not.toContainText('cid=')
  await expect(request).toContainText('campaign=service')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
})

test('Проверка черновика, смена статуса и способа отправки', async ({page}) => {
  const panel = await openPostbacks(page)
  const click = (name: string) => panel.getByRole('button', {name, exact:true}).click()
  const send = 'Отправить тестовый постбэк'
  await panel.getByLabel('Адрес из трекера или CRM').fill('https://tracker.example/postback?amount={payout}&status={status}')
  await click('Далее')
  await click('Проверить запрос')
  await expect(panel.getByRole('radio', {name:'GET'})).toBeChecked()
  await expect(panel.getByRole('button', {name:'Скопировать запрос'})).toBeVisible()
  await click(send)
  await expect(panel.getByText('Трекер принял запрос (ответ 200)')).toBeVisible()
  const statusDropdown = panel.getByRole('button', {name:/^Статус:/})
  const dropdownWidth = await statusDropdown.evaluate(el => el.getBoundingClientRect().width)
  await statusDropdown.click()
  await page.getByRole('menuitemradio', {name:'Отклонён'}).click()
  await expect(statusDropdown).toHaveAccessibleName('Статус: Отклонён')
  expect(await statusDropdown.evaluate(el => el.getBoundingClientRect().width)).toBe(dropdownWidth)
  await expect(panel.getByText(/Трекер принял запрос/)).toHaveCount(0)
  await expect(panel.locator('.postback-request')).toContainText('amount=0&status=' + encodeURIComponent('Отклонён'))
  await panel.getByRole('button', {name:/Сценарий демо/}).click()
  await page.getByRole('menuitem', {name:'400 Bad Request'}).click()
  await click(send)
  await expect(panel.getByText(/Трекер отклонил запрос/)).toBeVisible()
  await panel.getByRole('radio', {name:'POST'}).click()
  await expect(panel.getByText(/Трекер отклонил запрос/)).toHaveCount(0)
  await expect(panel.locator('.postback-request')).toContainText('POST https://tracker.example/postback')
  await expect(panel.getByRole('button', {name:'Скопировать запрос'})).toHaveCount(0)
  await click('Подключить постбэки')
  await expect(panel.getByText('Постбэки подключены')).toBeVisible()
  await expect(panel.getByRole('table',{name:'Правила постбэков'})).toContainText('POST')
})

test('Длинный GET для другого статуса и переход на POST без потери данных', async ({page}) => {
  const panel = await openPostbacks(page)
  const click = (name: string) => panel.getByRole('button', {name, exact:true}).click()
  await panel.getByLabel('Адрес из трекера или CRM').fill('https://tracker.example/postback?status={status}')
  await click('Далее')
  await panel.getByRole('switch', {name:/Свои значения статусов/}).click()
  const long = 'я'.repeat(350)
  await panel.getByLabel('Значение статуса «Отклонён»').fill(long)
  await click('Проверить запрос')
  await expect(panel.getByRole('alert')).toContainText('Ссылка длиннее 2 000 символов')
  await click('Переключить на POST')
  await expect(panel.getByRole('radio', {name:'POST'})).toBeChecked()
  await expect(panel.getByRole('alert')).toHaveCount(0)
  await panel.getByRole('button', {name:/^Статус:/}).click()
  await page.getByRole('menuitemradio', {name:'Отклонён'}).click()
  await expect(panel.locator('.postback-request dt')).toHaveText('status')
  await expect(panel.locator('.postback-request dd > span:last-child')).toHaveText(long)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
})

test('Профили сохраняются, конфликт статусов блокирует подключение', async ({page}) => {
  const panel = await openPostbacks(page)
  const click = (name:string) => panel.getByRole('button',{name,exact:true}).click()
  const address = panel.getByLabel('Адрес из трекера или CRM')
  await panel.getByLabel('Название правила').fill('Keitaro')
  await address.fill('https://tracker.example/main?id={lead_id}')
  await click('Далее')
  await click('Проверить запрос')
  await expect(panel.getByText('Отдельные настройки статусов')).toHaveCount(0)
  await click('Подключить постбэки')
  await click('Добавить правило')
  await address.fill('https://crm.example/postback?id={lead_id}')
  const taken = panel.getByRole('checkbox',{name:'Подтверждён',exact:true})
  await taken.click()
  await click('Далее')
  await expect(panel.getByRole('alert')).toContainText('уже подключён в правиле «Keitaro»')
  await taken.click()
  await panel.getByRole('checkbox',{name:'В обработке'}).click()
  await click('Далее')
  await click('Проверить запрос')
  await click('Сохранить изменения')
  const row = panel.getByRole('row').filter({hasText:'Keitaro'})
  const profileLayout = () => row.evaluate(el => {
    const table = el.closest('table')!.getBoundingClientRect()
    const address = el.querySelector('p')!.getBoundingClientRect()
    const followingRow = el.nextElementSibling!.getBoundingClientRect()
    return [address.top - table.top, followingRow.top - table.top]
  })
  const before = await profileLayout()
  await expect(row.getByText('Включён',{exact:true})).toBeVisible()
  await profileAction(row,page,'Отключить')
  await expect(row.getByText('Отключён',{exact:true})).toBeVisible()
  expect(await profileLayout()).toEqual(before)
  await row.getByRole('button',{name:'Keitaro',exact:true}).click()
  await panel.getByRole('checkbox',{name:'В обработке'}).click()
  await click('Далее')
  await click('Проверить запрос')
  await click('Сохранить изменения')
  await profileAction(row,page,'Включить')
  await expect(panel.getByRole('alert')).toContainText('Правило 2')
})

test('Активация потока доступна на всех вкладках', async ({page}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('fixly-verification-flows-v1', '1')
    sessionStorage.setItem('fixly-preview-flows-v1', JSON.stringify([{
      id:'1093', name:'Директ', source:'Яндекс Директ', offer:'Ремонт стиральных машин',
      date:'2026-10-06', status:'draft', basicsComplete:true, scenario:'Компания',
      connection:{channelChecked:true, phoneChecked:true},
    }]))
  })
  await page.goto('./preview/flows/1093')
  const connect = page.getByRole('button',{name:'Активировать поток',exact:true})
  for (const name of ['Подключение','Параметры','Дополнительные опции']) {
    await page.getByRole('tab',{name,exact:true}).click()
    await expect(connect).toBeVisible()
    await expect(connect).toBeEnabled()
  }
  await connect.click()
  await expect(page.getByRole('region',{name:'Статистика потока'})).toBeVisible()
})

test('Старые ссылки открываются как отдельные профили', async ({page}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('fixly-verification-flows-v1', '1')
    sessionStorage.setItem('fixly-preview-flows-v1', JSON.stringify([{
      id:'1093', name:'Директ', source:'Яндекс Директ', offer:'Ремонт стиральных машин',
      date:'2026-10-06', status:'draft', basicsComplete:true, scenario:'Компания',
      connection:{postbackUrl:'https://tracker.example/main', postbackOverrides:{
        'Отклонён':{url:'https://old.example/reject?cid={click_id}',method:'GET',codes:{},rows:[]},
        'Визит назначен':{url:'https://crm.example/visit',method:'POST',codes:{},rows:[{name:'id',source:'subid'}]},
      }},
    }]))
  })
  const panel = await openPostbacks(page)
  await expect(panel.getByRole('table',{name:'Правила постбэков'})).toBeVisible()
  const row = panel.getByRole('row').filter({hasText:'https://old.example/reject'})
  await profileAction(row,page,'Изменить')
  await expect(panel.getByRole('checkbox',{name:'Отклонён'})).toBeChecked()
  await panel.getByRole('button',{name:'Далее',exact:true}).click()
  await expect(panel.getByLabel('Название у вас, строка 1')).toHaveValue('cid')
})

test('История профиля показывает только его отправки', async ({page}) => {
  await page.goto('./preview/flows/1082?tab=additional')
  const rows = page.getByRole('table',{name:'Правила постбэков'}).getByRole('row')
  const history = page.getByRole('dialog',{name:'История отправок'})
  for (const [name,url] of [['Keitaro','https://keitaro.example.ru/postback'],['CRM · новые заявки','https://crm.example.ru/webhooks/fixly']]) {
    await profileAction(rows.filter({hasText:name}),page,'История отправок')
    await expect(history).toContainText(name)
    await expect(history.getByRole('list',{name:'История отправок'}).getByRole('listitem')).toHaveCount(4)
    await expect(history.getByText('Демоданные')).toHaveCount(0)
    await expect(history.getByText('Повторим')).toHaveCount(0)
    const delivery = history.getByRole('button',{name:/Доставлен.*Дата отправки.*Лид 44166529.*Статус.*Количество попыток 1/})
    await expect(delivery.locator('time')).toHaveText(/^\d{1,2} [а-яё]+(?: \d{4})?, \d{2}:\d{2}$/i)
    await expect.poll(() => delivery.evaluate(button => {
      const right = button.getBoundingClientRect().right
      return [...button.querySelectorAll(':scope > span:last-child > :nth-child(even)')]
        .map(cell => right - cell.getBoundingClientRect().right)
    })).toEqual(Array(4).fill(expect.closeTo(12, 0)))
    await delivery.click()
    const details = page.getByRole('dialog',{name:/Постбэк · лид/})
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await expect(details).toContainText(url)
    await expect(details.getByText('200 OK',{exact:true})).toBeVisible()
    await details.getByRole('button',{name:'Назад',exact:true}).click()
    await expect(delivery).toBeFocused()
    await delivery.click()
    await details.getByRole('button',{name:'Закрыть панель'}).click()
    await profileAction(rows.filter({hasText:name}),page,'История отправок')
    await expect(history.getByRole('list',{name:'История отправок'})).toBeVisible()
    await history.getByRole('button',{name:'Закрыть панель'}).click()
  }
  await rows.filter({hasText:'Визиты · аналитика'}).getByRole('button',{name:/Действия правила/}).click()
  await expect(page.getByRole('menuitem',{name:'Изменить'})).toBeVisible()
  await expect(page.getByRole('menuitem',{name:'История отправок'})).toHaveCount(0)
})

test('История содержит до 50 самых свежих отправок за 7 дней', () => {
  const now = Date.now()
  const day = 86400000
  const entry: PostbackDelivery = {
    time:now, lead:'44166529', kind:'form', event:'Подтверждён', result:'Доставлен', attempts:1,
    reply:'200 OK', method:'GET', url:'https://tracker.example/?id=44166529', body:'', params:[['id','44166529']],
  }
  const oldest = {...entry, time:now - 7 * day}
  expect(recentDeliveries([{...oldest,time:oldest.time-1},oldest,entry],now)).toEqual([entry,oldest])
  const entries = Array.from({length:60}, (_,i) => ({...entry,time:now - (59-i)*60000}))
  expect(recentDeliveries(entries,now)).toEqual(entries.slice(10).reverse())
})

test('Длинное значение не сжимает название параметра в примере отправки', async ({page}) => {
  const panel = await openPostbacks(page)
  const comment = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'.repeat(11)
  await panel.getByLabel('Адрес из трекера или CRM').fill('https://tracker.example/postback?subid={subid}&status={status}&comment=' + comment)
  await panel.getByRole('button', {name:'Далее', exact:true}).click()
  const labels = panel.locator('.postback-pair dt').filter({hasText:'comment'})
  await expect(labels).toHaveCount(2)
  for (const width of [320, 1920]) {
    await page.setViewportSize({width, height:900})
    for (const label of await labels.all()) {
      expect(await label.evaluate(el => el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)))).toBe(true)
      const row = label.locator('..')
      await expect(row.locator('dd')).toHaveText(comment)
      expect(await row.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    }
  }
})

test('Выбор нескольких полей для постбэка через чекбоксы', async ({page}) => {
  const panel = await openPostbacks(page)
  await panel.getByLabel('Адрес из трекера или CRM').fill('https://tracker.example/postback?id={lead_id}')
  await panel.getByRole('button', {name:'Далее', exact:true}).click()
  const openPicker = panel.getByRole('button', {name:'Добавить данные', exact:true})
  await openPicker.click()
  const dialog = page.getByRole('dialog', {name:'Какие данные отправлять'})
  await expect(dialog.locator('[data-slot="scroll-area"][data-has-overflow-y]')).toBeVisible()
  await expect(dialog.getByRole('checkbox', {name:'ID лида', exact:true})).toHaveCount(0)
  const add = dialog.getByRole('button', {name:'Добавить', exact:true})
  await expect(add).toBeDisabled()
  await dialog.getByRole('searchbox', {name:'Поиск по полям'}).fill('Повторная заявка')
  const field = dialog.getByRole('checkbox', {name:'Причина отказа'})
  await expect(field).toHaveAccessibleDescription('Пример · Повторная заявка · Есть у 1% лидов')
  await field.click()
  await expect(field).toBeChecked()
  await dialog.getByRole('button', {name:'Отмена', exact:true}).click()
  await expect(panel.getByLabel('Название у вас, строка 2')).toHaveCount(0)
  await openPicker.click()
  await dialog.getByRole('checkbox', {name:'Город', exact:true}).click()
  await dialog.getByRole('searchbox', {name:'Поиск по полям'}).fill('Повторная заявка')
  await field.click()
  await add.click()
  await expect(dialog).toHaveCount(0)
  await expect(panel.getByLabel('Название у вас, строка 2')).toHaveValue('city')
  await expect(panel.getByLabel('Название у вас, строка 3')).toHaveValue('reject')
})

test('Границы контента неподключённого потока совпадают с шапкой', async ({page}) => {
  await page.goto('./preview/flows/1093')
  await expect(page.locator('.flow-setup-workspace:visible')).toBeVisible()
  for (const width of [390, 1279, 1280, 1920]) {
    await page.setViewportSize({width, height:900})
    for (const tab of ['Подключение', 'Параметры', 'Дополнительные опции']) {
      await page.getByRole('tab', {name:tab, exact:true}).click()
      const edges = await page.locator('.flow-detail').evaluate(content => {
        const header = document.querySelector('.preview-top')!
        const headerBox = header.getBoundingClientRect()
        const style = getComputedStyle(header)
        const box = content.getBoundingClientRect()
        return [
          box.left - (headerBox.left + parseFloat(style.paddingLeft)),
          box.right - (headerBox.right - parseFloat(style.paddingRight)),
        ]
      })
      expect(edges[0]).toBeCloseTo(0, 1)
      if (width >= 1280) expect(edges[1]).toBeCloseTo(0, 1)
      else expect(edges[1]).toBeLessThanOrEqual(0)
    }
  }
})
