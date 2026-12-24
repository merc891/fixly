import { useEffect, useRef, useState, type MouseEventHandler } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import snippetArt from '../../../assets/onboarding/step-js-snippet.png'
import phoneArt from '../../../assets/onboarding/step-telephony.png'
import noLeadsArt from '../../../assets/onboarding/step-no-leads.png'
import { sitePath } from '@/lib/site-path'
import type { PhoneLine } from './flows-data'

type Reminder = {kind: 'phone'; line: PhoneLine} | {kind: 'snippet'; restore: boolean} | {kind: 'quiet'}

export function FlowReminderDialog({flowId, reminder, onConnect, onLater, onNavigate}: {
  flowId: string
  reminder: Reminder
  onConnect: () => void
  onLater?: () => void
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}) {
  const {kind} = reminder
  const content = kind === 'phone' ? {
    image: phoneArt,
    action: 'Настроить телефонию',
    title: 'Риск отключения номера',
    description: `Номер ${reminder.line.number} могут отключить. ${reminder.line.outage?.reason}`,
  } : kind === 'quiet' ? {
    image: noLeadsArt,
    title: 'Нет заявок',
    description: 'За последние 7 дней в этот поток не поступило ни одной заявки. Проверьте трафик в статистике и настройки потока.',
  } : reminder.restore ? {
    image: snippetArt,
    title: 'Верните защиту от спама',
    description: 'Fixly не получает данные с сайта уже три дня или дольше. Проверьте, остался ли JS-сниппет на страницах сайта.',
    action: 'Открыть настройки',
  } : {
    image: snippetArt,
    action: 'Подключить',
    title: <>Поток готов, защитите его от спама <span className="block whitespace-nowrap">за 1 минуту</span></>,
    description: 'Установите JS-сниппет на сайт. Он поможет отличить клиентов от ботов и отсеять спам до того, как заявки попадут в колл-центр.',
  }
  const [open, setOpen] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setOpen(true), 200)
    return () => window.clearTimeout(timer)
  }, [flowId, kind])

  function dismiss() {
    setOpen(false)
    onLater?.()
  }

  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogContent ref={dialogRef} initialFocus={dialogRef} className="flow-reminder-dialog">
      <div className="dashboard-setup-art flow-reminder-art" data-reminder={kind}>
        <img src={content.image} alt="" />
      </div>
      <DialogHeader>
        <DialogTitle>{content.title}</DialogTitle>
        <DialogDescription>{content.description}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="secondary" onClick={dismiss}>Напомнить позже</Button>
        {kind === 'quiet'
          ? <Button nativeButton={false} render={<a href={sitePath(`/preview/statistics?flow=${flowId}`)} onClick={onNavigate} />}>Открыть статистику</Button>
          : <Button onClick={() => {setOpen(false); onConnect()}}>{content.action}</Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>
}
