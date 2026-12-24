import bannerStyleJson from '../../assets/banners/illustration-style.json?raw'
import firstLeadJson from '../../assets/onboarding/step-lead.json?raw'
import { Pencil, Copy, Archive } from 'lucide-react'
import { createContext, useContext, useLayoutEffect, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'

import { sitePath } from '@/lib/site-path'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FixlyBrand } from '@/components/fixly-brand'
import { BellIcon, HeaderWalletIcon, HeartIcon, Chevron, FixlyIcon, type IconName, type IconSize } from '@/components/fixly-icon'
import { ArrowButton } from '@/components/ui/arrow-button'
import { Badge } from '@/components/ui/badge'
import { PercentBadge } from '@/components/ui/percent-badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { FieldHint } from '@/components/ui/field-hint'
import { FilterButton } from '@/components/ui/filter-button'
import { Accordion, AccordionContent, AccordionHeader, AccordionTrigger } from '@/components/ui/accordion'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel'
import { CarouselPagination } from '@/components/ui/carousel-pagination'
import { IconButton, IconButtonSurface } from '@/components/ui/icon-button'
import { IconBadge } from '@/components/ui/icon-badge'
import { Link } from '@/components/ui/link'
import { NotificationCount } from '@/components/ui/notification-count'
import { TablePagination } from '@/components/ui/pagination'
import { ScrollArea } from '@/components/ui/scroll-area'
import { NativeSelect } from '@/components/ui/native-select'
import { NavigationItem } from '@/components/ui/navigation-item'
import { Spinner } from '@/components/ui/spinner'
import { SimpleTable } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { EventsPanel, EventsBellLink, useDashboardEvents } from '@/features/dashboard/events-panel'
import { FinanceTotalCard, balances } from '@/features/dashboard/finance-panel'
import { BusinessOfferArt } from '@/features/offers/business-offer-art'
import { OfferIdeaCard, OfferCard } from '@/features/offers/offer-card'
import { directoryOffers, offerCardExamples, privateAccessOffers } from '@/features/offers/offer-catalog'
import { OfferTableExample } from '@/features/offers/offer-summary'
import { NewsCarousel } from '@/features/dashboard/news-carousel'
import { DashboardSetupDialog, SetupStepCard, setupSteps, type SetupProgress } from '@/features/dashboard/dashboard-setup'
import { AlertExamples, AvatarExample, DialogConfirmationExample, DialogExample, DrawerExample, DropdownMenuExample, FormExamples, LabelExample, ProgressExample, SeparatorExample, SheetExample, SkeletonExample, TabsExample, TextareaExample, ToggleExample } from '@/features/design-system/component-examples'
import { MobileExampleFrame, SetupStepsExample, ViewportExamples } from '@/features/design-system/viewport-examples'
import { RadioGroupExample } from '@/features/design-system/radio-group-example'
import { FileUploadExample } from '@/features/design-system/file-upload-example'
import { SidebarExample, TopNavigationExample } from '@/features/design-system/navigation-examples'
import { CheckboxExample } from '@/features/design-system/checkbox-example'
import { ToastExample } from '@/features/design-system/toast-example'
import { SwitchExample } from '@/features/design-system/switch-example'
import { ComboboxExample, InputExample } from '@/features/design-system/input-examples'
import { EmptyStateExamples } from '@/features/design-system/empty-state-examples'
import { MetricCardExample } from '@/features/design-system/metric-card-example'
import { MobileTableExample } from '@/features/design-system/mobile-table-example'
import { DateExamples, GeographyFiltersExample } from '@/features/design-system/pattern-examples'
import { TypographySpecimens } from '@/features/design-system/typography'
import { BannerIllustrations, OfferPageIllustrations, OnboardingIllustrations } from '@/features/design-system/interface-illustrations'
import tokenSource from '@/styles/tokens.css?raw'

const tokenDeclarations = new Map(Array.from(
  tokenSource.matchAll(/^  --([\w-]+): ([^;]+);$/gm),
  ([, name, value]) => [name, value],
))

const colorPrimitives = [...tokenDeclarations.keys()].filter((name) => name.startsWith('fixly-'))
const colorFamilies = [
  { title: 'Нейтральные', shades: ['white', 'gray', 'line', 'stroke', 'gray-medium', 'black'] },
  { title: 'Синие, сине-серые и индиго', shades: ['blue', 'indigo-pale', 'slate-pale', 'slate-light', 'caption', 'slate-muted', 'slate', 'indigo-deep', 'ink'] },
  { title: 'Фиолетовые', shades: ['purple-pale', 'lavender', 'lavender-soft', 'lavender-strong', 'lavender-logo', 'purple-light', 'purple', 'violet'] },
  { title: 'Персиковые и красные', shades: ['salmon', 'peach', 'coral-red', 'danger'] },
  { title: 'Зелёные', shades: ['lime-pale', 'lime', 'green', 'green-medium', 'green-deep'] },
  { title: 'Бирюзовые', shades: ['turquoise', 'teal'] },
].map(({ title, shades }) => ({ title, names: shades.map(shade => `fixly-${shade}`) }))
const ungroupedColors = colorPrimitives.filter(name => !colorFamilies.some(family => family.names.includes(name)))

function colorPrimitive(name: string): string {
  const reference = tokenDeclarations.get(name)?.match(/^var\(--([\w-]+)\)$/)
  return reference ? colorPrimitive(reference[1]) : name
}

type SwatchColor = { name: string; hex?: string }

function ColorSwatch({ name, hex, foreground }: SwatchColor & { foreground?: SwatchColor }) {
  const [red, green, blue] = (hex?.match(/[\da-f]{2}/gi) ?? []).map((channel) => {
    const srgb = parseInt(channel, 16) / 255
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })
  const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722
  return (
    <span
      className="catalog-swatch"
      data-white-swatch={colorPrimitive(name) === 'fixly-white' || undefined}
      style={{ backgroundColor: `var(--${name})`, color: luminance < 0.179 ? 'var(--fixly-white)' : 'var(--fixly-black)' }}
    >
      {foreground && <span className="catalog-swatch-example" aria-hidden="true" style={{ color: `var(--${foreground.name})` }}>Аа</span>}
      <span className="catalog-swatch-values">
        <span>{foreground && <span className="sr-only">Фон </span>}{hex?.toUpperCase()}</span>
        {foreground && <span><span className="sr-only">Текст </span>{foreground.hex?.toUpperCase()}</span>}
      </span>
    </span>
  )
}

function ColorCard({ name, hex, label, foreground }: SwatchColor & { label?: string; foreground?: SwatchColor }) {
  const swatchHex = hex || tokenDeclarations.get(colorPrimitive(name))
  const swatchForeground = foreground && {
    ...foreground,
    hex: foreground.hex || tokenDeclarations.get(colorPrimitive(foreground.name)),
  }

  return (
    <li className="catalog-color-card">
      <ColorSwatch name={name} hex={swatchHex} foreground={swatchForeground} />
      <span>
        <code title={label ? `--${colorPrimitive(name)}` : undefined}>--{name}</code>
        {foreground && <code title={`--${colorPrimitive(foreground.name)}`}>--{foreground.name}</code>}
      </span>
      {label && <span>{label}</span>}
    </li>
  )
}

const colorPairs = [
  ['primary', 'primary-foreground', 'Основное действие'],
  ['background', 'foreground', 'Страница и текст'],
  ['secondary', 'secondary-foreground', 'Подложка и вторичное действие'],
  ['card', 'card-foreground', 'Карточка'],
  ['accent', 'accent-foreground', 'Фиолетовый акцент'],
  ['muted', 'muted-foreground', 'Приглушённая подложка и второстепенный текст'],
  ['news-surface', 'primary-foreground', 'Баннер новости'],
  ['balance-surface', 'balance-caption', 'Баланс и подпись'],
  ['popover', 'popover-foreground', 'Диалог и меню'],
] as const

const standaloneColorRoles = [
  ['heading', 'Заголовки'],
  ['text-caption', 'Подписи'],
  ['text-success', 'Текст статуса успешного действия на светлом фоне'],
  ['border', 'Границы и разделители'],
  ['input', 'Граница поля'],
  ['ring', 'Контур фокуса'],
  ['destructive', 'Ошибка и опасное действие'],
  ['link-hover', 'Ссылка при наведении'],
  ['progress', 'Заполнение индикатора прогресса'],
  ['icon-navigation-color', 'Иконки меню'],
  ['icon-navigation-active', 'Иконка выбранного пункта'],
  ['icon-attention', 'Счётчик уведомлений'],
  ['icon-subtle', 'Приглушённая иконка'],
  ['selection-check-color', 'Галочка выбранного пункта в списке'],
  ['unread-indicator', 'Точка непрочитанного события'],
  ['on-light-control', 'Иконки и текст на светлой кнопке'],
  ['news-shape', 'Фигура на баннере'],
  ['news-caption', 'Подпись на баннере'],
] as const

const dimensionSteps = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96, 120]
const spaces = dimensionSteps.map((step) => `space-${step}`)
const elementSizes = [...dimensionSteps, 36].sort((a, b) => a - b).map((step) => `size-${step}`)
const radii = [
  ['radius-badge', 'Бейдж'],
  ['radius-card', 'Карточка'],
  ['radius-panel', 'Секция'],
  ['radius-pill', 'Кнопка-капсула'],
] as const

const buttonStyles = ['default', 'secondary', 'white', 'dark', 'ghost', 'link'] as const
const buttonStates = [
  ['default', 'Обычное'],
  ['hover', 'Наведение'],
  ['disabled', 'Недоступна'],
] as const

const icons = [
  ['clock', 'Срок доступности', 'badge'], ['lock', 'Приватный оффер', 'badge'],
  ['help', 'Подсказка', 'inline'], ['check', 'Подтверждение', 'inline'], ['pin', 'Города', 'inline'],
  ['zap', 'Быстрое действие', 'inline'], ['target', 'Топ гео', 'inline'], ['wallet', 'Баланс', 'inline'],
  ['eye', 'Показать пароль', 'inline'], ['eyeOff', 'Скрыть пароль', 'inline'], ['calendar', 'Выбор даты', 'inline'],
  ['upload', 'Выбрать файл', 'inline'], ['image', 'Изображение', 'inline'], ['trash', 'Удалить', 'inline'],
  ['user', 'Профиль', 'inline'], ['bank', 'Реквизиты для выплат', 'inline'], ['key', 'Постбэки и API-ключ', 'inline'], ['logout', 'Выйти', 'inline'],
  ['grid', 'Главная', 'large'], ['tag', 'Офферы', 'large'], ['branch', 'Потоки', 'large'],
  ['avito', 'Авито', 'large'], ['phone', 'Телефония', 'large'], ['users', 'Лиды', 'large'],
  ['stats', 'Статистика', 'large'], ['wallet', 'Финансы', 'large'],
  ['referrals', 'Рефералы', 'large'], ['chat', 'Тикеты', 'large'],
] as const satisfies readonly [IconName, string, IconSize][]

const iconGroups = [
  ['badge', 'Иконки 12 × 12 px для бейджей'],
  ['inline', 'Иконки без подложки и рядом с текстом'],
  ['large', 'Иконки в меню и на круглых кнопках с подложкой'],
] as const

const dashboardLayouts = [
  {
    title: 'Мобильное боковое меню',
    menu: 'mobile',
    layout: 'stack',
    description: 'При ширине меньше 1280 px меню открывается слева поверх страницы, а новости, события и финансы идут друг под другом.',
  },
  {
    title: 'Раскрытое меню',
    menu: 'expanded',
    layout: 'split',
    description: 'От 1280 px, пока ширина контента меньше 1020 px. Новости занимают верхний ряд, события и финансы стоят рядом под ними.',
  },
  {
    title: 'Свёрнутое меню',
    menu: 'collapsed',
    layout: 'row',
    description: 'Уже на 1280 px новости, события и финансы стоят в одном ряду.',
  },
  {
    title: 'Раскрытое меню на широком экране',
    menu: 'expanded',
    layout: 'row',
    description: 'При ширине контента от 1020 px все три блока стоят в одном ряду и с раскрытым меню.',
  },
] as const

const tokenNames = [
  ...colorPrimitives, ...colorPairs.flatMap(([surface, ink]) => [surface, ink]), ...standaloneColorRoles.map(([name]) => name),
  ...radii.map(([key]) => key), ...iconGroups.map(([size]) => `icon-${size}`), 'icon-stroke-width', 'icon-stroke-width-inline', 'shadow-popover',
]

const sections = [
  ['Токены', [['colors', 'Палитра'], ['type', 'Типографика'], ['icons', 'Иконки'], ['illustrations', 'Иллюстрации'], ['spacing', 'Отступы'], ['dimensions', 'Размеры и скругления'], ['shadows', 'Тени'], ['breakpoints', 'Брейкпоинты']]],
  ['Блоки', [['top-navigation', 'Верхняя навигация'], ['sidebar-navigation', 'Боковое меню']]],
  ['Паттерны', [['animation', 'Анимация'], ['dates', 'Даты'], ['tab-options', 'Опции во вкладках'], ['responsive-filters', 'Адаптивные фильтры'], ['empty-states', 'Нулевые состояния']]],
  ['Компоненты', [
    ['accordion', 'Accordion'],
    ['alert', 'Alert'],
    ['feedback', 'Avatar'],
    ['badges', 'Badge'],
    ['buttons', 'Button'],
    ['card', 'Card'],
    ['carousel', 'Carousel'],
    ['carousel-pagination', 'CarouselPagination'],
    ['checkbox', 'Checkbox'],
    ['combobox', 'Combobox'],
    ['overlays', 'Dialog'],
    ['drawer', 'Drawer'],
    ['dropdown-menu', 'DropdownMenu'],
    ['fields', 'Field'],
    ['file-upload', 'FileUpload'],
    ['icon-badge', 'IconBadge'],
    ['input', 'Input'],
    ['label', 'Label'],
    ['link', 'Link'],
    ['navigation-item', 'NavigationItem'],
    ['notification-count', 'NotificationCount'],
    ['pagination', 'Pagination'],
    ['percent-badge', 'PercentBadge'],
    ['progress', 'Progress'],
    ['radio-group', 'RadioGroup'],
    ['separator', 'Separator'],
    ['sheet', 'Sheet'],
    ['skeleton', 'Skeleton'],
    ['spinner', 'Spinner'],
    ['switch', 'Switch'],
    ['table', 'Table'],
    ['tabs', 'Tabs'],
    ['textarea', 'Textarea'],
    ['toast', 'Toast'],
    ['toggle', 'Toggle'],
    ['tooltip', 'Tooltip'],
  ]],
] as const

const CatalogPage = createContext('colors')

const subsectionPages: Record<string, string> = {
  'color-primitives': 'colors', 'semantic-colors': 'colors', 'color-pair-roles': 'colors', 'single-color-roles': 'colors',
  'arrow-button': 'buttons', 'arrow-button-title': 'buttons', 'icon-button': 'buttons',
  'icons-badge': 'icons', 'icons-inline': 'icons', 'icons-large': 'icons', 'icons-components': 'icons', 'element-sizes': 'dimensions',
  'illustration-style': 'illustrations', 'offer-illustrations': 'illustrations', 'onboarding-illustrations': 'illustrations',
  'offer-page-illustrations': 'illustrations', 'banner-illustrations': 'illustrations',
  'spacing-guide-title': 'spacing', 'spacing-events-example': 'spacing', 'spacing-finance-title': 'spacing',
  'spacing-offers-title': 'spacing', 'empty-state-rules': 'empty-states',
  'event-cards': 'card', 'offer-card': 'card', 'metric-card': 'card', 'setup-step-card': 'card', 'scroll-area': 'card',
  'native-select': 'dropdown-menu', 'native-select-title': 'dropdown-menu',
}

function catalogPage(hash: string) {
  const id = hash.slice(1).replace(/-title$/, '')
  const page = subsectionPages[hash.slice(1)] ?? subsectionPages[id] ?? id
  return sections.some(([, links]) => links.some(([key]) => key === page)) ? page : 'colors'
}

function CatalogSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const current = useContext(CatalogPage)
  if (current !== id) return null
  return (
    <>
      <header className="catalog-header">
        <div>
          <p>Дизайн-система · {sections.find(([, links]) => links.some(([key]) => key === id))?.[0]}</p>
          <h1 id={`${id}-title`}>{title}</h1>
        </div>
        <a className={buttonVariants({ variant: 'secondary' })} href={sitePath('/preview/dashboard')}>Открыть главную <Chevron /></a>
      </header>
      <section className="catalog-section" id={id} aria-labelledby={`${id}-title`}>{children}</section>
    </>
  )
}

function DimensionList({ tokens, label }: { tokens: string[]; label: string }) {
  return (
    <ul className="catalog-dimension-list" aria-label={label} role="list">
      {tokens.map(key => <li key={key}><code>--{key}</code><i aria-hidden="true" style={{ width: `var(--${key})` }} /></li>)}
    </ul>
  )
}

function DemoButton({ children, ...props }: ComponentProps<typeof Button>) {
  return (
    <Dialog>
      <DialogTrigger render={<Button {...props} />}>{children}</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Уничтожение клопов</DialogTitle>
          <DialogDescription>1800 ₽ за подтверждённый лид</DialogDescription>
        </DialogHeader>
        <DialogFooter><DialogClose render={<Button variant="secondary" />}>Закрыть</DialogClose></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ArrowDisclosureExample({ initiallyOpen = true }: { initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen)
  const title = initiallyOpen ? 'Первые шаги' : 'Настройте телефонию'

  return (
    <Accordion className="dashboard-setup" open={open} onOpenChange={setOpen}>
      <AccordionHeader className="dashboard-setup-header">
        <h3 className="text-heading [font:var(--type-16)]">{title}</h3>
        <div><AccordionTrigger open={open} label={title} /></div>
      </AccordionHeader>
      <AccordionContent>
        <Card size="sm" className="mt-(--panel-heading-gap) rounded-(--radius-panel)">
          <CardContent>{initiallyOpen ? 'Укажите реквизиты для выплат' : 'Получите номер Fixly или подключите свой'}</CardContent>
        </Card>
      </AccordionContent>
    </Accordion>
  )
}

function FavoriteIconButtonExample() {
  const [favorite, setFavorite] = useState(false)

  return (
    <IconButton type="button" size="sm" variant="white" aria-label="Избранное"
      aria-pressed={favorite} onClick={() => setFavorite((value) => !value)}>
      <HeartIcon />
    </IconButton>
  )
}

function SetupStepCardExample() {
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState<SetupProgress>({})
  const trigger = useRef<HTMLElement>(null)

  function openPayout(element: HTMLElement) {
    trigger.current = element
    setOpen(true)
  }

  return (
    <>
      <h3 className="catalog-state-label">Состояния</h3>
      <dl className="catalog-control-states">
        <div>
          <dt>По умолчанию</dt>
          <dd inert><SetupStepCard step={setupSteps[1]} number={2} complete={false} onActivate={openPayout} /></dd>
        </div>
        <div>
          <dt>Наведение</dt>
          <dd inert data-preview="hover"><SetupStepCard step={setupSteps[1]} number={2} complete={false} onActivate={openPayout} /></dd>
        </div>
        <div>
          <dt>Выполнен</dt>
          <dd inert><SetupStepCard step={setupSteps[0]} number={1} complete /></dd>
        </div>
      </dl>
      <h3>Интерактивный пример</h3>
      <div className="catalog-setup-cards">
        <SetupStepCard step={setupSteps[0]} number={1} complete />
        <SetupStepCard step={setupSteps[1]} number={2} complete={Boolean(progress.payoutTail)} onActivate={openPayout} />
      </div>
      <DashboardSetupDialog action={open ? 'payout' : null} progress={progress} onSave={setProgress} onClose={() => setOpen(false)} finalFocus={trigger} />
    </>
  )
}

function OfferCardExample() {
  const [requestedOffer, setRequestedOffer] = useState<string>()
  const [progress, setProgress] = useState<SetupProgress>({})
  const trigger = useRef<HTMLElement>(null)
  const labels = { 'with-flows': 'Есть потоки', available: 'Нет потоков', upcoming: 'Ожидается', private: 'Приватный' }

  return (
    <>
      <div className="catalog-offer-states">
        {offerCardExamples.map(({ offer, state }) => (
          <section className="grid gap-(--space-12)" key={offer.id}>
            <h3 className="catalog-state-label">{labels[state.kind]}</h3>
            <OfferCard offer={offer} state={state} accessOffers={privateAccessOffers} onCreateFlow={(element) => {
              trigger.current = element
              setRequestedOffer(offer.id)
            }} />
          </section>
        ))}
        <section className="grid gap-(--space-12)">
          <h3 className="catalog-state-label">В форме создания потока</h3>
          <OfferCard offer={offerCardExamples[0].offer} state={offerCardExamples[0].state} variant="summary" summaryCities={34} />
        </section>
        <section className="grid gap-(--space-12)">
          <h3 className="catalog-state-label">Предложение идеи</h3>
          <OfferIdeaCard />
        </section>
      </div>
      <DashboardSetupDialog action={requestedOffer ? 'flow' : null} requestedOffer={requestedOffer} progress={progress}
        onSave={setProgress} onClose={() => setRequestedOffer(undefined)} finalFocus={trigger} />
    </>
  )
}

function EventsBellLinkExamples() {
  const inbox = useDashboardEvents()
  return <><EventsBellLink controller={inbox} moderation /><EventsBellLink controller={inbox} /></>
}

function PaginationExample() {
  const [page, setPage] = useState(1)
  return <TablePagination page={page} count={5} onChange={setPage} />
}

function CarouselPaginationExample() {
  const [active, setActive] = useState(0)
  const labels = ['Слайд 1', 'Слайд 2', 'Слайд 3']

  return (
    <div className="max-w-sm rounded-(--radius-panel) bg-muted p-(--space-20)">
      <Card size="sm">
        <CardContent>{labels[active]}</CardContent>
      </Card>
      <CarouselPagination label="Переключение слайдов" labels={labels} active={active} onSelect={setActive} />
    </div>
  )
}

function CatalogNavigation({ current }: { current: string }) {
  const nav = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const link = nav.current?.querySelector('[aria-current="page"]')
    const viewport = nav.current?.closest('[data-slot="scroll-area-viewport"]')
    if (!link || !viewport || !viewport.clientHeight) return
    const item = link.getBoundingClientRect()
    const bounds = viewport.getBoundingClientRect()
    if (item.top < bounds.top) viewport.scrollTop += item.top - bounds.top
    if (item.bottom > bounds.bottom) viewport.scrollTop += item.bottom - bounds.bottom
  }, [current])

  return (
    <nav ref={nav} className="catalog-navigation" aria-label="Разделы дизайн-системы">
      {sections.map(([title, links]) => (
        <div className="catalog-nav-group" key={title}>
          <p>{title}</p>
          <ul>
            {links.map(([id, label]) => (
              <li key={id}>
                <NavigationItem href={`#${id}`} label={label} aria-current={current === id ? 'page' : undefined} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function DesignSystem() {
  const [hash, setHash] = useState(() => location.hash)
  const current = catalogPage(hash)
  useEffect(() => {
    const update = () => {
      if (location.hash !== '#main') setHash(location.hash)
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  useLayoutEffect(() => {
    const target = document.getElementById(hash.slice(1))
    if (target && target.closest('.catalog-section') && target.id !== current) target.scrollIntoView()
    else window.scrollTo(0, 0)
    document.title = `${document.querySelector('.catalog-header h1')?.textContent} · Дизайн-система Fixly`
  }, [hash, current])

  const [values, setValues] = useState<Record<string, string>>({})

  useEffect(() => {
    const computed = getComputedStyle(document.documentElement)
    setValues(Object.fromEntries(tokenNames.map((name) => [name, computed.getPropertyValue(`--${name}`).trim()])))
  }, [])

  return (
    <CatalogPage.Provider value={current}>
    <div className="catalog-shell">
      <aside className="catalog-sidebar">
        <a href={sitePath('/design-system')} className="catalog-brand" aria-label="Fixly, дизайн-система"><FixlyBrand /></a>
        <ScrollArea className="catalog-nav-scroll"><CatalogNavigation current={current} /></ScrollArea>
        <NativeSelect className="catalog-mobile-menu" aria-label="Раздел дизайн-системы" value={current} onChange={event => { location.hash = event.target.value }}>
          {sections.map(([group, entries]) => <optgroup key={group} label={group}>
            {entries.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </optgroup>)}
        </NativeSelect>
      </aside>
      <main className="catalog-main" id="main" tabIndex={-1}>
        <CatalogSection id="colors" title="Палитра">
          <div className="catalog-color-group">
            <h2 id="color-primitives">Примитивы</h2>
            {[...colorFamilies, { title: 'Другие оттенки', names: ungroupedColors }].filter(({ names }) => names.length > 0).map(({ title, names }) => (
              <div className="catalog-color-family" key={title}>
                <h3>{title}</h3>
                <ul className="catalog-palette-grid" role="list">
                  {names.map((name) => (
                    <ColorCard key={name} name={name} hex={values[name]} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="catalog-color-group">
            <h2 id="semantic-colors">Семантические роли</h2>
            <h3 id="color-pair-roles">Фон и текст</h3>
            <ul className="catalog-palette-grid catalog-color-pairs" aria-labelledby="color-pair-roles" role="list">
              {colorPairs.map(([surface, ink, label]) => (
                <ColorCard key={surface} name={surface} hex={values[surface]} foreground={{ name: ink, hex: values[ink] }} label={label} />
              ))}
            </ul>
            <h3 id="single-color-roles">Отдельные цветовые роли</h3>
            <ul className="catalog-palette-grid" aria-labelledby="single-color-roles" role="list">
              {standaloneColorRoles.map(([name, label]) => (
                <ColorCard key={name} name={name} hex={values[name]} label={label} />
              ))}
            </ul>
          </div>
        </CatalogSection>

        <CatalogSection id="type" title="Типографика">
          <p>Одиночное предложение в интерфейсе пишем без точки в конце. В тексте из нескольких предложений используем обычную пунктуацию.</p>
          <TypographySpecimens />
        </CatalogSection>

        <CatalogSection id="illustrations" title="Иллюстрации">
          <div className="catalog-art-library">
            <section id="offer-illustrations" className="catalog-art-group" aria-labelledby="offer-illustrations-title">
              <h2 id="offer-illustrations-title">Иллюстрации офферов</h2>
              <section id="illustration-style" aria-labelledby="illustration-style-title">
                <h3 id="illustration-style-title">Стиль серии</h3>
                <h4>Цвет и материал</h4>
                <p>Все предметы и их детали изображаем из гладкого полуматового пластика. Эталон материала и блеска — распылитель «Дезинфекция помещений». Складки, ленты и узоры передаём формой и рельефом. Основной корпус светло-лавандовый, детали холодного сине-фиолетового оттенка, углубления графитовые. Цвет задаём в исходнике.</p>
                <p>Лавандовый остаётся основным цветом. Дополнительный цвет допустим как небольшой акцент, если помогает узнать предмет: например, жёлтый кусочек сыра на мышеловке или зелёные листья лаванды на саше.</p>
                <h4>Свет</h4>
                <p>Мягкий источник сверху слева. Широкий полуматовый блик и плавная тень подчёркивают объём.</p>
                <h4>Композиция</h4>
                <p>Один предмет в три четверти, передняя часть направлена справа налево. В карточке предмет выглядывает из правого нижнего угла. Верх оставляем свободным для бейджей.</p>
                <p>Проверяйте сочетание цветов в карточке, где нижняя часть предмета может обрезаться. Сверху оставляйте хорошо видимую светло-лавандовую поверхность рядом с тёмно-фиолетовыми деталями. Тёмным может быть целый элемент, например пружина мышеловки или курок пульверизатора. Для точечного акцента подойдёт графитовый или чёрный.</p>
                <h4>Наведение на карточку</h4>
                <p>При наведении на любую часть карточки оффера или карточки незавершённого шага в блоке «Первые шаги» фон иллюстрации меняется на Fixly Lavender Strong (#B299FF). Размер и положение иллюстрации сохраняются. Обводка служит для обозначения клавиатурного фокуса.</p>
                <h4>Кадрирование в Offer Card</h4>
                <p>В каталоге ширина карточки — 212 px, область иллюстрации — 188 × 140 px. Для одиночного предмета выравниваем верхнюю видимую точку по линии в 57 px от верха фона. При уменьшении кадра сохраняем пропорции и положение линии (57/140 высоты). У сезонной дезинсекции верх крыла располагаем на трети высоты кадра, хоботок и травинку — у нижнего края. Масштаб подбираем для каждого силуэта по образцу.</p>
                <h4>Офферы для бизнеса</h4>
                <p>Для бизнес-офферов используем две отдельные иллюстрации. На заднем плане — стопка из трёх крупных монет из светлого полупрозрачного стекла с белыми бликами и лёгкой лавандовой кромкой. Видимый край стопки начинается примерно в четверти ширины кадра слева, верхняя монета — примерно на двух пятых высоты. Предмет услуги перекрывает стопку справа. Нижний и правый края карточки обрезают композицию, верхняя полоса остаётся свободной для бейджей.</p>
                <h4>Формат иллюстрации</h4>
                <p>Для карточек офферов используем прозрачный холст <strong>576 × 384 px (3:2)</strong>. Центрируем предмет по его видимым границам: левое и правое поля равны между собой, как и верхнее с нижним. Сохраняем пропорции предмета и подбираем сопоставимый масштаб для всей серии. Сохраняем иллюстрацию целиком в <code>assets/offers/</code>. Кадрирование в карточке задаёт компонент Offer Card.</p>
                <h4 id="illustration-json-title">Пример JSON</h4>
                <p>Для иллюстраций офферов, онбординга и потоков используем JSON-разбор «Первого лида» и правила серии выше. Сверяем палитру, материал и свет с образцом. Сюжет и детали выбираем под задачу.</p>
                <pre className="catalog-art-json" role="region" aria-labelledby="illustration-json-title" tabIndex={0}><code>{firstLeadJson}</code></pre>
              </section>
              <section id="offer-page-illustrations" aria-labelledby="offer-page-illustrations-title">
                <h3 id="offer-page-illustrations-title">Иллюстрации страниц офферов</h3>
                <h4>Карточки в каталоге</h4>
                <div className="catalog-art-grid">
                  {directoryOffers.filter(({ offer }) => offer.image).map(({ offer }) => (
                    <figure key={offer.id}>
                      {offer.businessArt && offer.image ? (
                        <div className="catalog-art-original catalog-business-art">
                          <BusinessOfferArt image={offer.image} />
                        </div>
                      ) : <a href={offer.image} aria-label={`Открыть исходник — ${offer.title}`} className="catalog-art-original" data-art={offer.id}><img src={offer.image} alt="" loading="lazy" /></a>}
                      <figcaption>{offer.title}</figcaption>
                    </figure>
                  ))}
                </div>
                <h4>Обложки на страницах офферов</h4>
                <OfferPageIllustrations />
              </section>
              <OnboardingIllustrations />
            </section>
            <section id="banner-illustrations" className="catalog-art-group" aria-labelledby="banner-illustrations-title">
              <h2 id="banner-illustrations-title">Баннеры и промокарточки</h2>
              <section aria-labelledby="banner-illustration-style-title">
                <h3 id="banner-illustration-style-title">Стиль серии</h3>
                <h4>Цвет, материалы и свет</h4>
                <p>Собираем сцену вокруг одного узнаваемого предмета или действия. Фиолетовые и лавандовые акценты сочетаем с тёплыми оттенками дерева, камня и ткани. Стекло, металл и пластик сохраняют свои свойства. Мягкий свет и контактные тени связывают предметы в сцену.</p>
                <h4>Композиция и кадрирование</h4>
                <p>В баннере оставляем слева место для текста и кнопки, а сцену ставим справа снизу. В промокарточке сцена занимает верхнюю плашку, текст идёт под ней. Проверяем, что главный предмет читается в кадре на широком и узком экране.</p>
                <h4>Формат иллюстрации</h4>
                <p>Экспортируем сцену на прозрачном холсте <strong>3:2</strong> в WebP или PNG. Подложка, текст и кнопка добавляются в интерфейсе.</p>
                <h4 id="banner-json-title">Пример JSON</h4>
                <p>При создании баннера или промокарточки используем этот JSON и правила серии. В разборе собраны шесть исходников с размерами, границами сцены и описанием основных деталей.</p>
                <pre className="catalog-art-json" role="region" aria-labelledby="banner-json-title" tabIndex={0}><code>{bannerStyleJson}</code></pre>
              </section>
              <BannerIllustrations />
            </section>
          </div>
        </CatalogSection>

        <CatalogSection id="dimensions" title="Размеры и скругления">
          <div className="catalog-dimensions">
            <div>
              <h2 id="element-sizes">Размеры элементов</h2>
              <DimensionList tokens={elementSizes} label="Размеры элементов" />
            </div>
            <div>
              <h2>Скругления</h2>
              <div className="catalog-radii">
                {radii.map(([key, label]) => (
                  <div key={key}>
                    <i aria-hidden="true" style={{ borderRadius: `var(--${key})` }} />
                    <div>
                      <strong>{label}</strong>
                      <code>--{key}</code>
                      <span>{key === 'radius-pill' ? 'Полное' : values[key]?.replace('px', ' px')}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CatalogSection>

        <CatalogSection id="spacing" title="Отступы">
          <div className="catalog-dimensions"><DimensionList tokens={spaces} label="Шкала отступов" /></div>
          <h2 className="catalog-spacing-guide-title">Как применять отступы</h2>
          <p>От заголовка блока или строки заголовка с действиями до видимой плашки, карточек или таблицы — <strong>16 px</strong>: <code>--panel-heading-gap</code> (<code>--space-16</code>). Правило действует на всех ширинах: сводка, причины отказов, офферы, информация и новости оффера, воронка, динамика, статистика, параметры потока. Измеряйте от нижнего края самого заголовка: высота строки, дата, счётчик или кнопка рядом не должны добавлять пустой отступ. Заголовок выравнивайте по нижнему краю строки. У таблиц учитывайте расстояние до первой видимой строки.</p>
          <p>От содержимого самостоятельного блока до заголовка следующего внутри общей секции — <strong>32 px</strong> (<code>--space-32</code>), например от карточки меток потока до заголовка «Постбэки».</p>
          <p>От нижнего края блока с заголовком страницы до верхнего края первого блока контента оставляйте <strong>32 px</strong> на любой ширине экрана. Используйте <code>--page-heading-gap</code> (<code>--space-32</code>). Если страница начинается с фильтров, отмеряйте отступ до блока фильтров.</p>
          <p>Исключение для навигационных табов с подчёркиванием: от нижнего края табов до серой плашки контента — <strong>8 px</strong> на любой ширине. Используйте <code>--tabs-panel-gap</code> (<code>--space-8</code>), как в деталях оффера. К этому переходу правило 24 px для фильтров не применяется.</p>
          <p>От нижнего края панели поиска, фильтров или выбора периода до начала контента оставляйте <strong>24 px</strong> на любой ширине экрана: каталог офферов, список потоков, статистика, детали оффера и потока. Отмеряйте до серой панели, карточек, графика или заголовков колонок таблицы. Если таблица показана карточками, отмеряйте до первой карточки. Используйте <code>--table-toolbar-gap</code> (<code>--space-24</code>).</p>
          {[
            { mode: 'desktop', title: 'Десктоп', width: 'От 1280 px', vertical: 40, inset: 24 },
            { mode: 'mobile', title: 'Мобильная версия', width: 'Меньше 1280 px', vertical: 32, inset: 20 },
          ].map(({ mode, title, width, vertical, inset }) => (
            <section className="catalog-spacing-guide" data-layout={mode} aria-labelledby={`spacing-${mode}-title`} key={mode}>
              <div className="catalog-spacing-rules">
                <h2 id={`spacing-${mode}-title`}>{title} · {width}</h2>
                <ul role="list">
                  <li><strong>{vertical} px</strong> от элементов шапки до первого блока и между основными блоками по вертикали.</li>
                  {mode === 'desktop' && <li><strong>16 px</strong> между соседними секциями по горизонтали.</li>}
                  <li><strong>{inset} px</strong> со всех сторон внутри секции.</li>
                  {mode === 'mobile' && <li>Карусель карточек начинается с левого отступа секции и прокручивается до её правого края.</li>}
                  {mode === 'mobile' && <li>Если карусель завершает секцию, оставляйте <strong>20 px</strong> от нижней границы видимых точек до края секции.</li>}
                  <li><strong>16 px</strong> между заголовком секции и её содержимым.</li>
                </ul>
              </div>
              <figure className="catalog-spacing-demo">
                <figcaption>Пример на карточках дашборда</figcaption>
                <div className="catalog-spacing-demo-viewport">
                  <div className="catalog-spacing-demo-layout">
                    <div className="catalog-spacing-demo-row">
                      <EventsPanel id={`spacing-${mode}-events`} />
                      <section className="dashboard-panel catalog-spacing-panel" aria-labelledby={`spacing-${mode}-finance`}>
                        <h3 id={`spacing-${mode}-finance`}>Финансы</h3>
                        <div className="dashboard-finance-totals">
                          <FinanceTotalCard amount={balances.ok.tomorrow} label="Завтра станет доступно" />
                          <FinanceTotalCard amount={balances.ok.held} label="В холде до подтверждения" />
                        </div>
                      </section>
                    </div>
                    <section className="dashboard-panel catalog-spacing-panel" aria-labelledby={`spacing-${mode}-offers`}>
                      <h3 id={`spacing-${mode}-offers`}>Офферы</h3>
                      <div className={mode === 'desktop' ? 'catalog-table-viewport' : undefined}>
                        <OfferTableExample />
                      </div>
                    </section>
                  </div>
                </div>
              </figure>
            </section>
          ))}
        </CatalogSection>

        <CatalogSection id="breakpoints" title="Брейкпоинты">
          <h2>Ширина окна дашборда</h2>
          <div className="catalog-breakpoints">
            {dashboardLayouts.map(({ title, menu, layout, description }) => (
              <article key={title}>
                <div className="catalog-layout-diagram" data-menu={menu} data-layout={layout} aria-hidden="true">
                  <span className="catalog-layout-news" />
                  <span className="catalog-layout-events" />
                  <span className="catalog-layout-finance" />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
          <h2>Ширина контейнера</h2>
          <dl className="catalog-container-rules">
            <div><dt>Офферы · от 800 px</dt><dd>Карточки с горизонтальной прокруткой переходят в строки таблицы.</dd></div>
            <div>
              <dt>Верхний ряд дашборда · от 1020 px внутри контейнера</dt>
              <dd>Баннер «Новости и предложения» занимает две из четырёх колонок, события и финансы — по одной. При раскрытом меню это соответствует окну от 1352 px, плюс ширина полосы прокрутки, если она занимает место.</dd>
            </div>
          </dl>
        </CatalogSection>

        <CatalogSection id="shadows" title="Тени">
          <div className="catalog-shadow">
            <div className="catalog-shadow-sample" aria-hidden="true" />
            <div><strong>Всплывающая панель</strong><code>--shadow-popover</code><span>{values['shadow-popover']}</span></div>
          </div>
        </CatalogSection>

        <CatalogSection id="icons" title="Иконки">
          <p className="catalog-font-name catalog-icon-rules"><a href="https://github.com/untitleduico/icons">Untitled UI Icons на GitHub</a></p>
          {iconGroups.map(([size, description]) => (
            <div className="catalog-icon-group" key={size}>
              <h2 id={`icons-${size}`}>{values[`icon-${size}`]?.replace('px', ' px')}</h2>
              <p>{description} · штрих {values[size === 'large' ? 'icon-stroke-width' : 'icon-stroke-width-inline']?.replace('.', ',').replace('px', ' px')}</p>
              <ul className="catalog-icons" aria-labelledby={`icons-${size}`} role="list">
                {icons.filter(([, , iconSize]) => iconSize === size).map(([name, label]) => (
                  <li key={name}>
                    <FixlyIcon name={name} size={size} />
                    <strong>{label}</strong>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <section className="catalog-icon-group" aria-labelledby="icons-components">
            <h2 id="icons-components">Иконки для компонентов</h2>
            <p>Штрих 1 px</p>
            <ul className="catalog-icons items-start" aria-labelledby="icons-components" role="list">
              <li>
                <FixlyIcon name="file" size="32" />
                <strong>32 × 32 px</strong>
                <span>Выбор файла в FileUpload</span>
              </li>
            </ul>
          </section>
        </CatalogSection>

        <CatalogSection id="accordion" title="Accordion">
          <p>Сворачиваемая панель с круглой кнопкой со стрелкой. Нажатие на строку заголовка раскрывает или сворачивает панель. При наведении на строку заголовок подсвечивается цветом Primary. В строке может быть индикатор прогресса или статус. Анимация учитывает настройку уменьшения движения.</p>
          <div className="grid gap-(--space-16)">
            <ArrowDisclosureExample />
            <ArrowDisclosureExample initiallyOpen={false} />
          </div>
        </CatalogSection>

        <CatalogSection id="alert" title="Alert">
          <AlertExamples />
        </CatalogSection>

        <CatalogSection id="feedback" title="Avatar">
          <AvatarExample />
        </CatalogSection>

        <CatalogSection id="badges" title="Badge">
          <div className="catalog-badges">
            <div className="catalog-sample"><Badge>Активный</Badge><code>default</code></div>
            <div className="catalog-sample"><Badge variant="secondary">На модерации</Badge><code>secondary</code></div>
            <div className="catalog-sample"><Badge variant="outline">3 потока</Badge><code>outline</code></div>
            <div className="catalog-sample"><Badge variant="destructive">Отклонено</Badge><code>destructive</code></div>
            <div className="catalog-sample">
              <div className="grid rounded-(--radius-card) bg-muted p-(--space-8)">
                <Badge variant="white"><FixlyIcon name="clock" size="badge" />20 ноября 2027</Badge>
              </div>
              <code>white · текст и иконка</code>
            </div>
          </div>
        </CatalogSection>

        <CatalogSection id="icon-badge" title="IconBadge">
          <div className="catalog-inline">
            <IconBadge icon={<FixlyIcon name="target" />} label="Топ гео" tone="accent" />
            <IconBadge icon={<FixlyIcon name="check" />} label="Высокий процент подтверждения" tone="positive" />
            <IconBadge icon={<FixlyIcon name="zap" />} label="Высокий спрос" tone="attention" />
          </div>
          <p>Круглая подложка 24 px, иконка 16 px.</p>
        </CatalogSection>

        <CatalogSection id="buttons" title="Button">
          <div className="catalog-component-board catalog-button-board">
            <div className="catalog-component-row catalog-button-state-section">
              <h2 className="catalog-state-label">Состояния</h2>
              <div className="catalog-button-matrix">
                <table aria-label="Состояния кнопок">
                  <thead>
                    <tr><th scope="col">Вариант</th>{buttonStates.map(([state, label]) => <th key={state} scope="col">{state === 'disabled' ? 'Недоступно' : label}</th>)}</tr>
                  </thead>
                  <tbody>
                    {buttonStyles.map((variant) => (
                      <tr key={variant}>
                        <th scope="row"><code>{variant}</code></th>
                        {buttonStates.map(([state, label]) => (
                          <td key={state}>
                            <span className="catalog-button-state-label" aria-hidden="true">{state === 'disabled' ? 'Недоступно' : label}</span>
                            <div inert className="catalog-button-preview catalog-button-state-pair" data-variant={variant}>
                              {(['default', 'sm'] as const).map((size) => (
                                <Button key={size} size={size} variant={variant} data-preview={state} disabled={state === 'disabled'}>
                                  {variant === 'white' ? 'Добавить' : 'Открыть'}
                                </Button>
                              ))}
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="catalog-button-anatomy">
                <h3>Отступы</h3>
                <div className="catalog-button-specimens">
                  {[
                    { height: 40, padding: 16 },
                    { height: 32, padding: 12 },
                  ].map(({ height, padding }) => (
                    <figure className="catalog-sample" key={height}>
                      <figcaption>{height} px</figcaption>
                      <div className="catalog-button-padding" data-size={height} role="img" aria-label={`Горизонтальные отступы по ${padding} пикселей`}>
                        <span className="catalog-button-dimension">{padding} px</span>
                        <span className="catalog-button-dimension">{padding} px</span>
                        <span className="catalog-button-padding-outline">Текст</span>
                      </div>
                    </figure>
                  ))}
                </div>
              </div>
            </div>
            <div className="catalog-component-row">
              <h2>Размеры</h2>
              <div className="catalog-button-specimens">
                <div className="catalog-sample"><div className="catalog-button-preview"><DemoButton size="sm">Подробнее</DemoButton></div><span>32 px · Type 12 Semibold</span></div>
                <div className="catalog-sample"><div className="catalog-button-preview"><DemoButton size="sm-regular" variant="secondary">Директ</DemoButton></div><span>32 px · Type 12</span></div>
                <div className="catalog-sample"><div className="catalog-button-preview"><DemoButton>Подробнее</DemoButton></div><span>40 px · Type 14 Semibold</span></div>
                <div className="catalog-sample"><div className="catalog-button-preview"><DemoButton size="icon" aria-label="Подробнее"><FixlyIcon name="help" data-icon="inline-start" /></DemoButton></div><span>Иконка · 40 px</span></div>
              </div>
              <p>Между соседними компактными кнопками высотой 32 px оставляйте 8 px.</p>
            </div>
            <div className="catalog-component-row">
              <h2>Интерактивные варианты</h2>
              <div className="catalog-button-specimens">
                {buttonStyles.map((variant) => (
                  <div className="catalog-sample" key={variant}>
                    <div className="catalog-button-preview" data-variant={variant}>
                      <DemoButton variant={variant}>{variant === 'white' ? 'Добавить' : 'Открыть'}</DemoButton>
                    </div>
                    <code>{variant}</code>
                  </div>
                ))}
              </div>
            </div>
            <section className="catalog-component-row" id="button-with-icon" aria-labelledby="button-with-icon-title">
              <h2 id="button-with-icon-title">Кнопка фильтра</h2>
              <div className="catalog-button-specimens">
                {([
                  { size: 'default', label: 'Запущенные', typography: '40 px · Type 14 / Type 14 Semibold' },
                  { size: 'sm', label: 'Директ', typography: '32 px · Type 12' },
                ] as const).map(({ size, label, typography }) => (
                  <div className="catalog-sample" key={size}>
                    <div className="catalog-button-preview flex flex-wrap gap-(--space-4)" inert>
                      <FilterButton size={size} pressed={false}>{label}</FilterButton>
                      <FilterButton size={size} pressed>{label}</FilterButton>
                    </div>
                    <span>{typography}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <section className="catalog-button-subsection" id="arrow-button" aria-labelledby="arrow-button-title">
            <h2 id="arrow-button-title">ArrowButton</h2>
            <div className="catalog-component-board">
              <div className="catalog-component-row catalog-button-state-section">
                <h3 className="catalog-state-label">Состояния</h3>
                <dl className="catalog-control-states">
                  {[
                    { state: 'default', label: 'Белая · обычное состояние' },
                    { state: 'hover', label: 'Серая · наведение в карусели' },
                    { state: 'hover', label: 'Светло-фиолетовая · наведение в «Первых шагах»', context: 'setup' },
                    { state: 'disabled', label: 'Недоступна' },
                  ].map(({ state, label, context }) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd className="catalog-arrow-preview" data-context={context} inert>
                        <ArrowButton direction="left" aria-label="Предыдущий слайд" data-preview={state} disabled={state === 'disabled'} />
                        <ArrowButton direction="right" aria-label="Следующий слайд" data-preview={state} disabled={state === 'disabled'} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="catalog-component-row catalog-button-state-section">
                <h3>Интерактивные примеры</h3>
                <div className="catalog-example-grid">
                  <Carousel className="catalog-example" aria-label="Пример переключения слайдов">
                    <CarouselContent>
                      <CarouselItem>Новости</CarouselItem>
                      <CarouselItem>Предложения</CarouselItem>
                    </CarouselContent>
                    <div className="catalog-arrow-preview">
                      <CarouselPrevious className="static m-0" />
                      <CarouselNext className="static m-0" />
                    </div>
                  </Carousel>
                  <ArrowDisclosureExample />
                </div>
              </div>
            </div>
            <p>Кнопка 32 × 32 px, иконка 16 × 16 px.</p>
          </section>
          <div className="catalog-button-subsection" id="icon-button">
            <h2>IconButton</h2>
            <div className="catalog-component-board">
              <div className="catalog-component-row catalog-button-state-section">
                <h2 className="catalog-state-label">Состояния</h2>
                <dl className="catalog-control-states">
                  {buttonStates.map(([state, label]) => (
                    <div key={state}>
                      <dt>{label}</dt>
                      <dd inert><IconButton data-preview={state} disabled={state === 'disabled'} aria-label="Уведомления"><BellIcon /></IconButton></dd>
                    </div>
                  ))}
                  <div>
                    <dt>С уведомлениями</dt>
                    <dd inert><IconButton aria-label="Уведомления, новых 9"><BellIcon /><NotificationCount count={9} /></IconButton></dd>
                  </div>
                </dl>
              </div>
              <div className="catalog-component-row catalog-button-state-section">
                <h2>Primary · основное действие на мобильном</h2>
                <dl className="catalog-control-states">
                  {buttonStates.map(([state, label]) => <div key={state}><dt>{label}</dt><dd inert><IconButton variant="primary" data-preview={state} disabled={state === 'disabled'} aria-label="Редактировать"><Pencil /></IconButton></dd></div>)}
                </dl>
                <p>Кнопка 40 × 40 px, иконка 20 × 20 px, штрих 1,5 px. Первой в адаптивной панели показывайте primary-кнопку, затем остальные действия и прокручиваемые табы.</p>
              </div>
              <div className="catalog-component-row catalog-button-state-section">
                <h2>White · компактный</h2>
                <dl className="catalog-control-states">
                  {[...buttonStates, ['selected', 'Нажатая'] as const].map(([state, label]) => (
                    <div key={state}>
                      <dt>{label}</dt>
                      <dd inert>
                        <IconButton size="sm" variant="white" data-preview={state}
                          disabled={state === 'disabled'} aria-pressed={state === 'selected'} aria-label="Избранное">
                          <HeartIcon />
                        </IconButton>
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="catalog-inline">
                  <div className="catalog-button-preview" data-variant="white"><FavoriteIconButtonExample /></div>
                  <span>32 × 32 px · иконка 16 × 16 px</span>
                </div>
                <p>У кнопки избранного с <code>aria-pressed="true"</code> сердечко залито цветом <code>--primary</code>.</p>
              </div>
              <div className="catalog-component-row catalog-button-state-section">
                <h2>Интерактивный пример</h2>
                <div className="catalog-inline">
                  <EventsBellLinkExamples />
                  <a className={buttonVariants({ variant: 'ghost', size: 'icon' })} href={sitePath('/preview/dashboard#finance')} aria-label="Перейти к выплатам">
                    <IconButtonSurface><HeaderWalletIcon /></IconButtonSurface>
                  </a>
                </div>
              </div>
            </div>
            <p>Secondary · круглая подложка 40 px, иконка 20 px.</p>
          </div>
        </CatalogSection>

        <CatalogSection id="carousel" title="Carousel">
          <ViewportExamples
            desktop={<div className="catalog-carousel"><NewsCarousel basePath={sitePath('/preview/dashboard')} /></div>}
            mobile={<MobileExampleFrame name="carousel" />}
          />
        </CatalogSection>

        <CatalogSection id="carousel-pagination" title="CarouselPagination">
          <p>От нижнего края карточки до верхнего края области нажатия оставляйте 4 px (<code>--space-4</code>). Видимые точки начинаются в 18 px от карточки, поскольку точка диаметром 4 px расположена по центру области высотой 32 px.</p>
          <p>Отступ до следующего блока измеряйте от нижнего края видимых точек. Например, от точек воронки до блока «Динамика» оставляйте 32 px (<code>--space-32</code>).</p>
          <CarouselPaginationExample />
        </CatalogSection>

        <CatalogSection id="checkbox" title="Checkbox">
          <CheckboxExample />
        </CatalogSection>

        <CatalogSection id="overlays" title="Dialog">
          <ViewportExamples desktop={<DialogExample />} mobile={<MobileExampleFrame name="dialog" />} />
          <div className="grid gap-(--space-16)">
            <h2>Подтверждение действия</h2>
            <DialogConfirmationExample />
          </div>
        </CatalogSection>

        <CatalogSection id="drawer" title="Drawer">
          <ViewportExamples desktop={<DrawerExample />} mobile={<MobileExampleFrame name="drawer" />} />
        </CatalogSection>

        <CatalogSection id="dropdown-menu" title="DropdownMenu">
          <p>Выпадающие поля используют те же отступы, что и Input. Стрелка справа имеет размер 16 × 16 px и штрих 1 px. Перед значением можно добавить иконку размером 20 × 20 px со штрихом 1,5 px.</p>
          <p>При множественном выборе показывайте название одного выбранного пункта или количество с названием сущности, например «2 города» или «5 потоков».</p>
          <DropdownMenuExample />
        </CatalogSection>

        <CatalogSection id="fields" title="Field">
          <FormExamples />
        </CatalogSection>

        <CatalogSection id="file-upload" title="FileUpload">
          <FileUploadExample />
        </CatalogSection>

        <CatalogSection id="combobox" title="Combobox">
          <p>Комбобокс использует обводку, отступы и размер правой иконки как у Input и DropdownMenuSelect.</p>
          <p>Если выбрано несколько пунктов, в закрытом поле показывайте количество с названием сущности, например «2 города». При открытии поля доступен поиск.</p>
          <ComboboxExample />
        </CatalogSection>

        <CatalogSection id="input" title="Input">
          <p>Поля ввода и поиск используют обводку в фильтрах и формах Drawer.</p>
          <InputExample />
        </CatalogSection>

        <CatalogSection id="label" title="Label">
          <p>Если лейбл над полем или значением, всегда оставляйте под ним 4 px (<code>--space-4</code>), как в Input.</p>
          <LabelExample />
        </CatalogSection>

        <CatalogSection id="link" title="Link">
          <div className="catalog-example">
            <div className="catalog-example-grid [font:var(--type-14)]">
              <div>
                <p className="supporting-text">Обычное</p>
                <Link href="#alert">Открыть пример Alert</Link>
              </div>
              <div>
                <p className="supporting-text">Наведение</p>
                <Link href="#alert" data-preview="hover">Открыть пример Alert</Link>
              </div>
            </div>
          </div>
        </CatalogSection>

        <CatalogSection id="navigation-item" title="NavigationItem">
          <div className="catalog-component-board">
            <div className="catalog-component-row catalog-button-state-section">
              <h2 className="catalog-state-label">Состояния</h2>
              <dl className="catalog-control-states">
                <div><dt>По умолчанию</dt><dd inert><NavigationItem label="Офферы" icon="tag" /></dd></div>
                <div><dt>Выбран</dt><dd inert><NavigationItem label="Офферы" icon="tag" aria-current="page" /></dd></div>
                <div><dt>Наведение</dt><dd inert><NavigationItem label="Офферы" icon="tag" data-preview="hover" /></dd></div>
                <div><dt>Непрочитанные тикеты</dt><dd inert><NavigationItem label="Тикеты" icon="chat" count={3} /></dd></div>
              </dl>
            </div>
          </div>
        </CatalogSection>

        <CatalogSection id="top-navigation" title="Верхняя навигация">
          <TopNavigationExample />
        </CatalogSection>

        <CatalogSection id="sidebar-navigation" title="Боковое меню">
          <SidebarExample />
        </CatalogSection>

        <CatalogSection id="notification-count" title="NotificationCount">
          <div className="catalog-inline">
            <NotificationCount count={9} />
            <span>20 × 20 px · Type Percent</span>
          </div>
        </CatalogSection>

        <CatalogSection id="pagination" title="Pagination">
          <p>Размещайте постраничную навигацию по центру под таблицей. Активная страница и кнопка под указателем используют заливку.</p>
          <PaginationExample />
        </CatalogSection>

        <CatalogSection id="percent-badge" title="PercentBadge">
          <p>В «Причинах отказов в КЦ» и таблице статистики используйте нейтральную плашку. Её положение в таблице описано в компоненте <Link href="#table">Table</Link>.</p>
          <div className="catalog-inline">
            <PercentBadge>+7%</PercentBadge>
            <PercentBadge tone="positive">+7%</PercentBadge>
            <PercentBadge tone="negative">−12%</PercentBadge>
          </div>
        </CatalogSection>

        <CatalogSection id="progress" title="Progress">
          <ProgressExample />
        </CatalogSection>

        <CatalogSection id="radio-group" title="RadioGroup">
          <RadioGroupExample />
        </CatalogSection>

        <CatalogSection id="card" title="Card">
          <section className="catalog-card-variant" id="event-cards" aria-labelledby="event-cards-title">
            <h2 id="event-cards-title">Event Cards</h2>
            <ViewportExamples heading="h3"
              desktop={<div className="preview-hero catalog-event-cards-desktop"><EventsPanel /></div>}
              mobile={<MobileExampleFrame name="event-cards" />}
            />
          </section>
          <section className="catalog-card-variant" id="offer-card" aria-labelledby="offer-card-title">
            <h2 id="offer-card-title">Offer Card</h2>
            <OfferCardExample />
          </section>
          <section className="catalog-card-variant" id="finance-total-card" aria-labelledby="finance-total-card-title">
            <h2 id="finance-total-card-title">FinanceTotalCard</h2>
            <div className="dashboard-finance-totals catalog-finance-totals">
              <FinanceTotalCard amount={balances.ok.tomorrow} label="Завтра станет доступно" />
              <FinanceTotalCard amount={balances.ok.held} label="В холде до подтверждения" />
            </div>
          </section>
          <section className="catalog-card-variant" id="metric-card" aria-labelledby="metric-card-title">
            <h2 id="metric-card-title">Карточка показателя</h2>
            <p>Раскладку задаёт ширина области содержимого. От 960 px показывайте четыре карточки в ряд, от 520 до 959 px — две. Ниже 520 px показывайте по одной карточке на всю ширину со свайпом и точками переключения.</p>
            <ViewportExamples heading="h3"
              desktop={<div className="catalog-table-viewport"><div className="min-w-[960px]"><MetricCardExample /></div></div>}
              mobile={<div className="catalog-mobile-viewport"><MetricCardExample /></div>}
            />
          </section>
          <section className="catalog-card-variant" id="setup-step-card" aria-labelledby="setup-step-card-title">
            <h2 id="setup-step-card-title">Setup Step Card</h2>
            <SetupStepCardExample />
            <ViewportExamples heading="h3" desktop={<SetupStepsExample />} mobile={<MobileExampleFrame name="setup-steps" />} />
          </section>
        </CatalogSection>

        <CatalogSection id="separator" title="Separator">
          <SeparatorExample />
        </CatalogSection>

        <CatalogSection id="sheet" title="Sheet">
          <ViewportExamples desktop={<SheetExample />} mobile={<MobileExampleFrame name="sheet" />} />
        </CatalogSection>

        <CatalogSection id="skeleton" title="Skeleton">
          <SkeletonExample />
          <p>Примеры состояний без данных и правила оформления собраны на странице <Link href="#empty-states">«Нулевые состояния»</Link>.</p>
        </CatalogSection>

        <CatalogSection id="spinner" title="Spinner">
          <div className="catalog-example"><Spinner /></div>
          <p>Индикатор загрузки размером 24 × 24 px. Цвет задаёт токен <code>--icon-subtle</code>. При поиске спиннер вращается по центру выдачи поверх статичных скелетонов.</p>
        </CatalogSection>

        <CatalogSection id="animation" title="Анимация">
          <div className="grid min-w-0 gap-(--space-32)">
            <ol className="grid list-decimal gap-(--space-8) ps-(--space-20)">
              <li>При наведении и уходе указателя плавно меняйте цвет фона, обводки, текста и иконок, если эти цвета отличаются между состояниями.</li>
              <li>Используйте длительность 150 мс (<code>--interaction-color-duration</code>), кривую <code>ease-in-out</code> (<code>--interaction-color-ease</code>) и нулевую задержку.</li>
              <li>Задавайте переход в основном состоянии компонента, чтобы он работал в обе стороны. Если цвет меняется у вложенного элемента, задавайте переход на нём.</li>
              <li>При переключении вкладки, состояния экрана или показателя, а также при обновлении выдачи после фильтрации, сортировки или поиска плавно проявляйте доступный контент за 150 мс с кривой <code>ease-in-out</code>. При включённом уменьшении движения сохраняйте переход прозрачности. Запускайте переход, когда меняется состав или порядок результатов.</li>
              <li>Во время поиска показывайте статичные скелетоны из нулевого состояния. По центру выдачи поверх них вращается серый спиннер размером 24 × 24 px. В демо выдача обновляется через одну секунду после изменения запроса и сразу после очистки поля.</li>
              <li>При сворачивании и раскрытии меню и аккордеонов одновременно меняйте размер панели и прозрачность содержимого. Используйте кривую бокового меню и длительность 280 мс. При включённом уменьшении движения сократите переход до 160 мс.</li>
            </ol>
            <div className="catalog-inline">
              <a className={buttonVariants({ variant: 'secondary' })} href="#buttons">Примеры кнопок</a>
              <a className={buttonVariants({ variant: 'ghost', outlined: true })} href="#input">Примеры полей</a>
            </div>
            <section className="catalog-viewport-demo" aria-labelledby="animation-state-example">
              <h2 id="animation-state-example">Переключение состояний</h2>
              <Tabs defaultValue="avito" className="gap-(--space-16)">
                <TabsList aria-label="Источник заявок">
                  <TabsTrigger value="avito">Авито</TabsTrigger>
                  <TabsTrigger value="site">Сайт</TabsTrigger>
                </TabsList>
                <TabsContent value="avito">Заявки и звонки с объявлений на Авито</TabsContent>
                <TabsContent value="site">Заявки из формы на сайте</TabsContent>
              </Tabs>
              <Link href={sitePath('/preview/search-animations')}>Сравнить три анимации поиска</Link>
              <Link href={sitePath('/preview/offers')}>Попробовать фильтры и поиск в офферах</Link>
            </section>
          </div>
        </CatalogSection>

        <CatalogSection id="dates" title="Даты">
          <div className="grid min-w-0 gap-(--space-32)">
            <section className="grid gap-(--space-12)" aria-labelledby="date-rules">
              <h2 id="date-rules">Правила</h2>
              <ol className="grid list-decimal gap-(--space-8) ps-(--space-20)">
                <li>Определяйте текущую дату по московскому времени.</li>
                <li>Пишите название месяца полностью. Для текущего года используйте «12 декабря», для другого года добавляйте год, например «12 декабря 2025».</li>
                <li>Используйте «Сегодня» и «Вчера» во вкладках периода, событиях, новостях и карточках сводки. В таблицах пишите календарные даты даже для сегодняшних и вчерашних записей.</li>
                <li>На осях графиков главной и статистики можно сокращать подписи до «12.12».</li>
                <li>В полях даты пишите месяц словом и указывайте год, например «11 декабря 2026». При ручном вводе также принимайте формат «ДД.ММ.ГГГГ».</li>
              </ol>
            </section>
            <DateExamples />
          </div>
        </CatalogSection>

        <CatalogSection id="tab-options" title="Опции во вкладках">
          <ol className="grid list-decimal gap-(--space-8) ps-(--space-20)">
            <li>Если опция в ряду вкладок требует дополнительных данных, открывайте форму в модальном диалоге. Например, «Свой период» на главной и в статистике открывает диалог с двумя датами.</li>
            <li>Обновляйте выбранное значение и подпись опции после нажатия «Применить».</li>
            <li>При отмене сохраняйте текущий выбор.</li>
            <li>После закрытия возвращайте фокус на кнопку, открывшую диалог.</li>
          </ol>
        </CatalogSection>

        <CatalogSection id="responsive-filters" title="Адаптивные фильтры">
          <div className="grid min-w-0 gap-(--space-32)">
            <section className="grid gap-(--space-12)" aria-labelledby="responsive-filter-rules">
              <h2 id="responsive-filter-rules">Правила</h2>
              <ol className="grid list-decimal gap-(--space-8) ps-(--space-20)">
                <li>На десктопе располагайте основные фильтры или поиск слева, а дополнительные фильтры и действия — справа в той же строке.</li>
                <li>На компактной ширине сохраняйте одну строку и ставьте кнопки действий слева. Основное действие <code>primary</code> ставьте первым, затем кнопку фильтра и остальные действия. Если фильтры занимают много места, объедините их под кнопкой с иконкой фильтра. Выделяйте кнопку, когда внутри есть активные фильтры.</li>
                <li>Если есть поиск, размещайте его сразу после кнопок и растягивайте на всё оставшееся место.</li>
                <li>Если поиска нет, размещайте вкладки или другие элементы выбора после кнопок. При нехватке места прокручивайте эту часть горизонтально, оставляя кнопки на месте.</li>
              </ol>
            </section>
            <section className="catalog-viewport-demo">
              <h3>Мобильные действия и периоды</h3>
              <Tabs defaultValue="week" className="flex-row! w-full max-w-[360px] min-w-0 items-center gap-(--space-8)">
                <div className="flex shrink-0 gap-(--space-8)">
                  <IconButton variant="primary" aria-label="Редактировать"><Pencil /></IconButton>
                  <IconButton aria-label="Дублировать"><Copy /></IconButton>
                  <IconButton aria-label="Архивировать"><Archive /></IconButton>
                </div>
                <div className="min-w-0 overflow-x-auto"><TabsList variant="inverted" aria-label="Период примера"><TabsTrigger value="today">Сегодня</TabsTrigger><TabsTrigger value="week">7 дней</TabsTrigger><TabsTrigger value="month">Месяц</TabsTrigger></TabsList></div>
              </Tabs>
            </section>
            <section className="catalog-viewport-demo">
              <h3>Десктоп</h3>
              <GeographyFiltersExample />
            </section>
            <section className="catalog-viewport-demo">
              <h3>Компактная ширина</h3>
              <MobileExampleFrame name="geography-filters" />
            </section>
          </div>
        </CatalogSection>

        <CatalogSection id="empty-states" title="Нулевые состояния">
          <EmptyStateExamples />
        </CatalogSection>

        <CatalogSection id="switch" title="Switch">
          <SwitchExample />
        </CatalogSection>

        <CatalogSection id="table" title="Table">
          <div className="grid min-w-0 gap-(--space-48)">
            <div className="grid min-w-0 gap-(--space-32)">
              <ol className="grid list-decimal gap-(--space-8) ps-(--space-20)">
                <li><strong>Первая колонка всегда выровнена по левому краю.</strong> Её заголовок начинается у левого края таблицы. Названия строк и заголовки мобильных карточек также выравниваются слева.</li>
                <li>Если у таблицы есть заголовок, размещайте его внутри плашки над колонками. В десктопной таблице статистики показывайте изменение к предыдущему периоду в нейтральной плашке <code>PercentBadge</code> слева от основного значения. Основные значения выравнивайте по правому краю.</li>
                <li>В мобильных карточках статистики показатели идут по два в строку. Подпись и основное число используют Type 14. Под каждой подписью выравнивайте число и <code>PercentBadge</code> по левому краю. Число стоит первым, плашка — сразу после него.</li>
                <li>Подписи показателей в карточках офферов используют Type 14 и тот же цвет, что и заголовки колонок таблицы.</li>
                <li>Для сортировки используйте кнопку в заголовке колонки. Стрелка появляется только у текущей колонки и показывает направление. Повторное нажатие меняет направление. Если таблица сворачивается в карточки, управление сортировкой остаётся доступно в компактных настройках.</li>
              </ol>
              <ViewportExamples
                desktop={<div className="catalog-table-viewport"><OfferTableExample showAll /></div>}
                mobile={(
                  <div className="catalog-mobile-viewport grid gap-(--space-32)">
                    <OfferTableExample showAll />
                    <section className="catalog-viewport-demo">
                      <h3>Мобильный вариант 2</h3>
                      <div className="catalog-offer-table catalog-mobile-table-example"><MobileTableExample /></div>
                    </section>
                    <p>Длинные названия и подписи переносятся. Перед каждой следующей парой или последним одиночным значением проходит разделитель.</p>
                  </div>
                )}
              />
            </div>
            <section aria-labelledby="key-value-table-title" className="grid min-w-0 gap-(--space-16)">
              <h2 id="key-value-table-title" className="[font:var(--type-16)] text-heading">Таблица из двух колонок</h2>
              <Card size="sm" className="min-w-0 rounded-(--radius-panel)">
                <CardContent>
                  <SimpleTable aria-label="Пример с двумя колонками" rows={[
                    { label: 'Источники', values: ['Яндекс Директ, SEO, Таргет, Авито, Карты, Маркетплейсы'] },
                    { label: 'Обработка обращений', values: ['Контакт-центр сети'] },
                    { label: 'Время работы', values: ['С 8:00 до 22:00 по местному времени'] },
                  ]} />
                </CardContent>
              </Card>
            </section>
          </div>
        </CatalogSection>

        <CatalogSection id="tabs" title="Tabs">
          <section className="catalog-viewport-demo mb-(--space-32)" aria-labelledby="mobile-tab-rules">
            <h2 id="mobile-tab-rules">Правила для мобильных вкладок</h2>
            <ol className="grid list-decimal gap-(--space-8) ps-(--space-20)">
              <li>Размещайте вкладки в одну строку. Сохраняйте размер текста, высоту и внутренние отступы вкладок.</li>
              <li>Область свайпа занимает всю ширину плашки. Вне плашки она занимает всю ширину экрана.</li>
              <li>Перед первой вкладкой оставляйте отступ по краю содержимого, после последней — 24 px. Оба отступа прокручиваются вместе с вкладками.</li>
              <li>Если вкладки выходят за пределы видимой области, прокручивайте горизонтально только полоску вкладок.</li>
            </ol>
          </section>
          <TabsExample />
        </CatalogSection>

        <CatalogSection id="textarea" title="Textarea">
          <p>Многострочное поле использует обводку, в том числе в формах Drawer.</p>
          <TextareaExample />
        </CatalogSection>

        <CatalogSection id="toast" title="Toast">
          <p>Показывайте результат действия в уведомлении с оформлением Alert. Тост с действиями по выбранным строкам остаётся на экране до снятия выбора или выполнения действия.</p>
          <ToastExample />
        </CatalogSection>

        <CatalogSection id="toggle" title="Toggle">
          <ToggleExample />
        </CatalogSection>

        <CatalogSection id="tooltip" title="Tooltip">
          <div className="catalog-example-grid">
            <section className="catalog-example">
              <h2>Внешний вид</h2>
              <span className="tooltip-surface">Доля подтверждённых лидов за выбранный период</span>
            </section>
            <section className="catalog-example">
              <h2>Интерактивный пример</h2>
              <div>
                <Tooltip>
                  <TooltipTrigger delay={0} aria-describedby="approval-tooltip" render={<Button variant="secondary" />}><FixlyIcon name="help" /> О подтверждении</TooltipTrigger>
                  <TooltipContent id="approval-tooltip">Доля подтверждённых лидов за выбранный период</TooltipContent>
                </Tooltip>
              </div>
            </section>
            <section className="catalog-example">
              <h2>Подсказка к подписи</h2>
              <p>Между подписью и кнопкой подсказки оставляйте 8 px</p>
              <Label hint={<FieldHint label="Подсказка к телефонии">Выберите свой номер, номер системы или приём заявок без номера</FieldHint>}>Телефония</Label>
            </section>
          </div>
        </CatalogSection>
      </main>
    </div>
    </CatalogPage.Provider>
  )
}
