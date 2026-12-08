# Fixly

Предпросмотр кабинета партнёра-вебмастера и его дизайн-система. Интерфейс работает на демонстрационных данных.

- [Дашборд](https://merc891.github.io/fixly/)
- [Дизайн-система](https://merc891.github.io/fixly/design-system/)
- [События](https://merc891.github.io/fixly/fixly-events.html)
- [HTML-эталон главной](https://merc891.github.io/fixly/fixly-dashboard.html)

## Локальный запуск

```bash
npm ci
npm run dev
```

Дашборд доступен по адресу [http://127.0.0.1:4173/preview/dashboard](http://127.0.0.1:4173/preview/dashboard), дизайн-система — по адресу [http://127.0.0.1:4173/design-system](http://127.0.0.1:4173/design-system).

Проверка типов и сборка выполняются командой `npm run build`. GitHub Actions публикует сборку из ветки `main` в GitHub Pages. Сборка включает React-приложение и HTML-прототипы.

## Проверка вёрстки

```bash
npx playwright install webkit chromium
npm run test:layout
```

Для проверки опубликованной версии задайте `FIXLY_TEST_URL=https://merc891.github.io/fixly/ npm run test:layout`.
