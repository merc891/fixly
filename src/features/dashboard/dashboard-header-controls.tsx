import { useId, useState, type ReactElement } from 'react'

import managerPortrait from '../../../assets/events/mgrDmitry.webp'
import { Chevron, FixlyIcon, HeaderWalletIcon, ManagerChatIcon, ProfileIcon } from '@/components/fixly-icon'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { IconButton, IconButtonSurface } from '@/components/ui/icon-button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'

import { formatNumber, getAnalytics, rubles, sum } from './dashboard-data'
import { EventsBellLink, useDashboardEvents } from './events-panel'
import { balances } from './finance-panel'

type Events = ReturnType<typeof useDashboardEvents>
type DashboardState = keyof typeof balances

const topics = ['Вопрос по потоку или телефонии', 'Индивидуальные ставки и гео', 'Спорный лид или статистика', 'Выплаты и реквизиты']

export function ManagerContact({ onSend }: { onSend: Events['addTicket'] }) {
  return (
    <div className="dashboard-manager">
      <Avatar><AvatarImage src={managerPortrait} alt="" /><AvatarFallback>Д</AvatarFallback></Avatar>
      <span><strong>Дмитрий</strong><small>Личный менеджер</small></span>
      <ManagerContactDialog onSend={onSend}
        trigger={<IconButton aria-label="Написать личному менеджеру Дмитрию"><ManagerChatIcon /></IconButton>} />
    </div>
  )
}

export function ManagerContactDialog({
  onSend, trigger, title = 'Написать менеджеру', description = 'Дмитрий · ответ придёт в раздел «Тикеты»',
}: {
  onSend: Events['addTicket']
  trigger: ReactElement
  title?: string
  description?: string
}) {
  const [submitted, setSubmitted] = useState(false)
  const id = useId()

  return (
    <Dialog onOpenChange={(open) => { if (!open) setSubmitted(false) }}>
      <DialogTrigger render={trigger} />
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{submitted ? 'Обращение создано' : title}</DialogTitle>
          <DialogDescription>{submitted ? 'Обращение появилось во вкладке «Тикеты» в предпросмотре.' : description}</DialogDescription>
        </DialogHeader>
        {submitted ? (
          <DialogFooter><DialogClose render={<Button />}>Готово</DialogClose></DialogFooter>
        ) : (
          <form className="grid gap-4" onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            const message = String(data.get('message')).trim()
            if (!message) return
            onSend(String(data.get('topic')), message)
            setSubmitted(true)
          }}>
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor={`${id}-topic`}>Тема обращения</FieldLabel>
                <NativeSelect className="w-full" id={`${id}-topic`} name="topic">{topics.map((topic) => <NativeSelectOption key={topic} value={topic}>{topic}</NativeSelectOption>)}</NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor={`${id}-message`}>Сообщение</FieldLabel>
                <Textarea id={`${id}-message`} name="message" required maxLength={2000}
                  onChange={(event) => event.target.setCustomValidity(event.target.value && !event.target.value.trim() ? 'Введите текст обращения' : '')} />
              </Field>
            </FieldGroup>
            <DialogFooter>
              <DialogClose render={<Button variant="secondary" />}>Отмена</DialogClose>
              <Button type="submit">Отправить в тикеты</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function ProfileOverview({ moderation, open, onOpenChange, analyticsHref }: { moderation: boolean; open: boolean; onOpenChange: (open: boolean) => void; analyticsHref: string }) {
  const analytics = getAnalytics('today')
  const leads = moderation ? 0 : sum(analytics.metrics.leads.current)
  const accrued = moderation ? 0 : sum(analytics.metrics.money.current)
  const confirmed = moderation ? 0 : sum(analytics.metrics.confirmed.current)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>Профиль</DialogTitle><DialogDescription>Алексей · ID 45348</DialogDescription></DialogHeader>
        <dl className="dashboard-daily-totals" aria-label="Лиды и доход за сегодня по московскому времени">
          <div><dt>Лиды сегодня</dt><dd>{formatNumber(leads)}</dd></div>
          <div><dt>Начислено</dt><dd>{rubles(accrued)}</dd></div>
          <div><dt>Подтверждено</dt><dd>{formatNumber(confirmed)}</dd></div>
        </dl>
        <DialogFooter><DialogClose nativeButton={false} render={<a className={buttonVariants({ variant: 'secondary' })} href={analyticsHref} />}>Открыть сводку</DialogClose></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const profileDemoActions = {
  integrations: { title: 'Постбэки и API-ключ', description: 'Настройки интеграций доступны в рабочем кабинете.' },
  logout: { title: 'Выйти', description: 'В предпросмотре нет активной сессии аккаунта.' },
} as const

export function ProfileMenu({ state, dashboardPath = '', triggerId }: { state: DashboardState; dashboardPath?: string; triggerId?: string }) {
  const [overviewOpen, setOverviewOpen] = useState(false)
  const [demoAction, setDemoAction] = useState<keyof typeof profileDemoActions | null>(null)
  const demo = demoAction ? profileDemoActions[demoAction] : null

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger id={triggerId} render={<Button variant="ghost" className="dashboard-profile-trigger" />} aria-label="Профиль Алексея">
          <IconButtonSurface><ProfileIcon /></IconButtonSurface>
          <span className="dashboard-profile-text"><strong>Алексей</strong><small>ID 45348</small></span>
          <Chevron direction="down" data-menu-chevron="" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="dashboard-profile-menu menu-surface">
          <DropdownMenuItem onClick={() => setOverviewOpen(true)}><FixlyIcon name="user" />Профиль</DropdownMenuItem>
          <DropdownMenuItem render={<a href={`${dashboardPath}#finance`} />}><FixlyIcon name="bank" />Реквизиты для выплат</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setDemoAction('integrations')}><FixlyIcon name="key" />Постбэки и API-ключ</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setDemoAction('logout')}><FixlyIcon name="logout" />Выйти</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ProfileOverview moderation={state === 'moderation'} open={overviewOpen} onOpenChange={setOverviewOpen} analyticsHref={`${dashboardPath}#analytics`} />
      <Dialog open={demo !== null} onOpenChange={(open) => { if (!open) setDemoAction(null) }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader><DialogTitle>{demo?.title}</DialogTitle><DialogDescription>{demo?.description}</DialogDescription></DialogHeader>
          <DialogFooter><DialogClose render={<Button variant="secondary" />}>Закрыть</DialogClose></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function DashboardHeaderControls({ state, inbox, dashboardPath = '' }: { state: DashboardState; inbox: Events; dashboardPath?: string }) {
  const { available } = balances[state]
  const moderation = state === 'moderation'

  return (
    <div className="dashboard-header-controls">
      <EventsBellLink controller={inbox} moderation={moderation} />
      <a href={`${dashboardPath}#finance`} className={buttonVariants({ variant: 'ghost', className: 'dashboard-header-balance' })} aria-label={`Доступно к выплате ${rubles(available)}. Перейти к выплатам`}>
        <IconButtonSurface><HeaderWalletIcon /></IconButtonSurface>
        <span><strong>{rubles(available)}</strong><small>Можно вывести</small></span>
      </a>
      <Separator orientation="vertical" aria-hidden="true" className="dashboard-profile-divider" />
      <ProfileMenu state={state} dashboardPath={dashboardPath} />
    </div>
  )
}
