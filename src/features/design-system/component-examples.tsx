import { useId, useState } from 'react'

import managerPortrait from '../../../assets/events/mgrDmitry.webp'
import { sitePath } from '@/lib/site-path'
import { Chevron, FixlyIcon } from '@/components/fixly-icon'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverClose, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { Progress, ProgressLabel } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ProfileMenu } from '@/features/dashboard/dashboard-header-controls'

export function FormExamples() {
  const [emailError, setEmailError] = useState(false)
  const [valid, setValid] = useState(false)

  return (
    <div className="catalog-example-grid">
      <form className="catalog-example catalog-field-states" aria-label="Пример формы обращения" noValidate onSubmit={(event) => {
        event.preventDefault()
        const email = event.currentTarget.elements.namedItem('email') as HTMLInputElement
        setEmailError(!email.validity.valid)
        setValid(email.validity.valid)
        if (!email.validity.valid) email.focus()
      }}>
        <FieldGroup className="gap-4">
          <TopicDropdown outlined icons={false} />
          <Field className="gap-1" data-invalid={emailError || undefined}>
            <FieldLabel htmlFor="catalog-email">Электронная почта</FieldLabel>
            <Input required type="email" id="catalog-email" name="email" placeholder="partner@example.ru" aria-invalid={emailError || undefined} aria-describedby={emailError ? 'catalog-email-error' : 'catalog-email-description'} onChange={() => { setEmailError(false); setValid(false) }} />
            {emailError
              ? <FieldError id="catalog-email-error">Укажи адрес в формате name@example.ru</FieldError>
              : <FieldDescription id="catalog-email-description">На этот адрес придёт ответ</FieldDescription>}
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="catalog-message">Сообщение</FieldLabel>
            <Textarea id="catalog-message" name="message" placeholder="Опиши вопрос или укажи номер потока" />
          </Field>
        </FieldGroup>
        <div className="catalog-inline">
          <Button type="submit" variant="secondary">Проверить поля</Button>
          <output>{valid ? 'Адрес корректный' : ''}</output>
        </div>
      </form>
    </div>
  )
}

const periods = {
  today: { label: 'Сегодня', leadCount: 32 },
  week: { label: '7 дней', leadCount: 243 },
  month: { label: 'Месяц', leadCount: 1031 },
} as const

export function AvatarExample() {
  return (
    <div className="catalog-example">
      <div className="catalog-person">
        <Avatar><AvatarImage src={managerPortrait} alt="" /><AvatarFallback aria-hidden="true">Д</AvatarFallback></Avatar>
        <div><strong>Дмитрий</strong><small>Личный менеджер</small></div>
      </div>
    </div>
  )
}

export function CollapsibleExample() {
  return (
    <div className="catalog-example">
      <Collapsible>
        <CollapsibleTrigger render={<Button variant="secondary" />}>Первые шаги <Chevron direction="down" /></CollapsibleTrigger>
        <CollapsibleContent className="catalog-step-list">
          <ul>
            <li>Заполни реквизиты <Badge variant="outline">Готово</Badge></li>
            <li>Выбери оффер</li>
            <li>Создай поток</li>
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

export function DropdownMenuExample() {
  return (
    <>
      <div className="catalog-dropdown-variants">
        <section className="catalog-example">
          <h2>Без обводки</h2>
          <div className="grid justify-items-start gap-1">
            <Label htmlFor="catalog-profile-dropdown">Профиль</Label>
            <ProfileMenu state="ok" dashboardPath={sitePath('/preview/dashboard')} triggerId="catalog-profile-dropdown" />
          </div>
        </section>
        <section className="catalog-example">
          <h2>С обводкой</h2>
          <TopicDropdown outlined icons={false} />
        </section>
      </div>
      <DropdownMenuPlayground />
    </>
  )
}

const dropdownTopics = [
  { label: 'Вопрос по потоку', icon: 'branch' },
  { label: 'Выплаты', icon: 'wallet' },
  { label: 'Другой вопрос', icon: 'chat' },
] as const

function TopicDropdown({ outlined, icons }: { outlined: boolean; icons: boolean }) {
  const id = useId()
  const [selected, setSelected] = useState<string>(dropdownTopics[0].label)
  const topic = dropdownTopics.find(({ label }) => label === selected) ?? dropdownTopics[0]

  return (
    <Field className="gap-1">
      <Label htmlFor={id}>Тема обращения</Label>
      <DropdownMenu>
        <DropdownMenuTrigger id={id} render={<Button variant="ghost" className="catalog-dropdown-trigger" data-outlined={outlined || undefined} />} aria-label={`Тема обращения: ${topic.label}`}>
          {icons && <FixlyIcon name={topic.icon} />}
          <span>{topic.label}</span>
          <Chevron direction="down" data-menu-chevron="" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="menu-surface catalog-topic-menu" sideOffset={8}>
          <DropdownMenuRadioGroup value={selected} onValueChange={setSelected} aria-label="Тема обращения">
            {dropdownTopics.map(({ label, icon }) => (
              <DropdownMenuRadioItem key={label} value={label} showIndicator={icons} closeOnClick>
                {icons && <FixlyIcon name={icon} />}
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </Field>
  )
}

function DropdownMenuPlayground() {
  const [outlined, setOutlined] = useState(false)
  const [icons, setIcons] = useState(false)

  return (
    <section className="catalog-example catalog-dropdown-playground" aria-labelledby="dropdown-playground">
      <h2 id="dropdown-playground">Интерактивный пример</h2>
      <div className="catalog-inline catalog-dropdown-options">
        <Label htmlFor="dropdown-outline">
          <Switch id="dropdown-outline" checked={outlined} onCheckedChange={setOutlined} />
          Обводка
        </Label>
        <Label htmlFor="dropdown-icons">
          <Switch id="dropdown-icons" checked={icons} onCheckedChange={setIcons} />
          Иконки
        </Label>
      </div>
      <TopicDropdown outlined={outlined} icons={icons} />
    </section>
  )
}

export function EmptyExample() {
  return (
    <div className="catalog-example">
      <Empty className="gap-2 p-4">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FixlyIcon name="stats" /></EmptyMedia>
          <EmptyTitle>Событий пока нет</EmptyTitle>
          <EmptyDescription>Новые уведомления появятся здесь</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}

export function LabelExample() {
  return (
    <div className="catalog-example">
      <Field data-disabled>
        <Label htmlFor="catalog-account">ID аккаунта</Label>
        <Input id="catalog-account" disabled value="45348" />
      </Field>
    </div>
  )
}

export function PopoverExample() {
  const [from, setFrom] = useState('2026-11-18')
  const [to, setTo] = useState('2026-11-24')

  return (
    <div className="catalog-example">
      <div>
        <Popover>
          <PopoverTrigger render={<Button variant="secondary" />}>Свой период <Chevron direction="down" /></PopoverTrigger>
          <PopoverContent align="start">
            <PopoverHeader><PopoverTitle>Выбор периода</PopoverTitle></PopoverHeader>
            <div className="catalog-date-fields">
              <Field><FieldLabel htmlFor="catalog-from">С</FieldLabel><Input type="date" id="catalog-from" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} /></Field>
              <Field><FieldLabel htmlFor="catalog-to">По</FieldLabel><Input type="date" id="catalog-to" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} /></Field>
            </div>
            <PopoverClose render={<Button size="sm" />}>Готово</PopoverClose>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}

export function ProgressExample() {
  return (
    <div className="catalog-example">
      <Progress className="catalog-step-progress" value={3} max={5} aria-valuetext="3 из 5 шагов">
        <ProgressLabel>Первые шаги</ProgressLabel><span aria-hidden="true">3 из 5</span>
      </Progress>
    </div>
  )
}

export function SeparatorExample() {
  return (
    <div className="catalog-example">
      <Separator />
      <p>Горизонтальная линия под шапкой появляется при прокрутке. Вертикальная линия отделяет баланс от профиля.</p>
    </div>
  )
}

export function DialogExample({ defaultOpen = false }: { defaultOpen?: boolean }) {
  return (
    <div className="catalog-example">
      <Dialog defaultOpen={defaultOpen}>
        <DialogTrigger render={<Button variant="secondary" className="w-fit" />}>Открыть диалог</DialogTrigger>
        <DialogContent initialFocus={defaultOpen ? false : undefined}>
          <DialogHeader>
            <DialogTitle>Уничтожение клопов</DialogTitle>
            <DialogDescription>1800 ₽ за подтверждённый лид</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>Закрыть</DialogClose>
            <a href={sitePath('/preview/offers')} className={buttonVariants()}>Смотреть офферы</a>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function SheetExample({ defaultOpen = false }: { defaultOpen?: boolean }) {
  return (
    <div className="catalog-example">
      <Sheet defaultOpen={defaultOpen}>
        <SheetTrigger render={<Button variant="secondary" className="w-fit" />}>Открыть боковую панель</SheetTrigger>
        <SheetContent side="left" initialFocus={defaultOpen ? false : undefined}>
          <SheetHeader><SheetTitle>Меню кабинета</SheetTitle><SheetDescription>Перейти в раздел Fixly</SheetDescription></SheetHeader>
          <nav className="catalog-sheet-links" aria-label="Разделы кабинета">
            <a href={sitePath('/preview/dashboard')}><FixlyIcon name="grid" size="large" />Главная</a>
            <a href={sitePath('/preview/offers')}><FixlyIcon name="tag" size="large" />Офферы</a>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  )
}

export function SkeletonExample() {
  return (
    <div className="catalog-example">
      <div className="catalog-person" role="status" aria-label="Загрузка события">
        <Skeleton className="size-(--size-36) shrink-0 rounded-full" />
        <div aria-hidden="true"><Skeleton className="h-(--placeholder-line-compact) w-(--size-120)" /><Skeleton className="h-(--placeholder-line-compact) w-(--size-96)" /></div>
      </div>
    </div>
  )
}

export function TabsExample() {
  return (
    <div className="catalog-tabs-examples">
      {(['desktop', 'mobile'] as const).map(view => (
        <section className="catalog-tabs-demo" data-viewport={view} key={view}>
          <h2>{view === 'mobile' ? 'Мобильный вариант' : 'Десктопный вариант'}</h2>
          <div className="catalog-tabs-surface">
            <Tabs defaultValue="avito">
              <TabsList aria-label={`Источник заявок, ${view === 'mobile' ? 'мобильный' : 'десктопный'} вариант`}>
                <TabsTrigger value="avito">Авито</TabsTrigger>
                <TabsTrigger value="site">Сайт</TabsTrigger>
              </TabsList>
              <TabsContent className="catalog-tab-content" value="avito">Заявки и звонки с объявлений на Авито.</TabsContent>
              <TabsContent className="catalog-tab-content" value="site">Заявки из формы на сайте.</TabsContent>
            </Tabs>
          </div>
        </section>
      ))}
    </div>
  )
}

export function TextareaExample() {
  const [labeled, setLabeled] = useState(true)
  const states = [
    { key: 'default', label: 'Обычное' },
    { key: 'hover', label: 'Наведение' },
    { key: 'focus', label: 'Фокус ввода' },
    { key: 'invalid', label: 'Ошибка' },
    { key: 'disabled', label: 'Недоступно' },
  ]

  return (
    <div className="catalog-example catalog-field-states">
      <div className="catalog-inline catalog-input-options">
        <Label htmlFor="textarea-show-label">
          <Switch id="textarea-show-label" checked={labeled} onCheckedChange={setLabeled} />
          С лейблом
        </Label>
      </div>
      <FieldGroup className="catalog-example-grid">
        {states.map(({ key, label }) => {
          const invalid = key === 'invalid'
          const disabled = key === 'disabled'
          const id = `textarea-${key}`

          return (
            <Field key={key} className="gap-1" data-invalid={invalid || undefined} data-disabled={disabled || undefined}>
              <span className="supporting-text" id={`${id}-state`}>{label}</span>
              {labeled && <FieldLabel htmlFor={id}>Сообщение</FieldLabel>}
              <Textarea id={id} data-preview={key} placeholder="Опишите вопрос или укажите номер потока" disabled={disabled}
                aria-label={labeled ? undefined : 'Сообщение'}
                aria-invalid={invalid || undefined} aria-describedby={invalid ? `${id}-state ${id}-error` : `${id}-state`} />
              {invalid && <FieldError id={`${id}-error`}>Введите сообщение</FieldError>}
            </Field>
          )
        })}
      </FieldGroup>
    </div>
  )
}

export function ToggleExample() {
  const [onlyNew, setOnlyNew] = useState(false)

  return (
    <div className="catalog-example">
      <div className="catalog-inline">
        <Toggle size="sm" variant="outline" pressed={onlyNew} onPressedChange={setOnlyNew}>Только новые</Toggle>
        <span aria-live="polite">{onlyNew ? '3 новых события' : '9 событий'}</span>
      </div>
    </div>
  )
}

export function ToggleGroupExample() {
  const [period, setPeriod] = useState<keyof typeof periods>('today')

  return (
    <div className="catalog-example">
      <ToggleGroup size="sm" spacing={1} className="segmented-control" aria-label="Период статистики" value={[period]} onValueChange={([next]) => {
        if (next === 'today' || next === 'week' || next === 'month') setPeriod(next)
      }}>
        {Object.entries(periods).map(([key, { label }]) => <ToggleGroupItem key={key} value={key}>{label}</ToggleGroupItem>)}
      </ToggleGroup>
      <p aria-live="polite">Лидов за период <strong>{periods[period].leadCount.toLocaleString('ru-RU')}</strong></p>
    </div>
  )
}

export function AlertExamples() {
  return (
    <div className="catalog-example-grid">
      <Alert>
        <FixlyIcon name="check" />
        <AlertTitle>Поток сохранён</AlertTitle>
        <AlertDescription>Подключите источник, чтобы получать заявки.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <FixlyIcon name="help" />
        <AlertTitle>Источник недоступен</AlertTitle>
        <AlertDescription>Проверьте ссылку на объявление и попробуйте снова.</AlertDescription>
      </Alert>
    </div>
  )
}

export function AlertDialogExample({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const [active, setActive] = useState(true)

  return (
    <div className="catalog-example">
      <div className="catalog-inline">
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogTrigger render={<Button variant="secondary" />}>
            {active ? 'Приостановить поток' : 'Возобновить поток'}
          </AlertDialogTrigger>
          <AlertDialogContent initialFocus={defaultOpen ? false : undefined}>
            <AlertDialogHeader>
              <AlertDialogTitle>{active ? 'Приостановить поток?' : 'Возобновить поток?'}</AlertDialogTitle>
              <AlertDialogDescription>{active ? 'Новые заявки перестанут поступать в этот поток.' : 'Поток снова будет принимать заявки.'}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction onClick={() => { setOpen(false); setActive(!active) }}>Подтвердить</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Badge role="status" variant="secondary">{active ? 'Активный' : 'Приостановлен'}</Badge>
      </div>
    </div>
  )
}
