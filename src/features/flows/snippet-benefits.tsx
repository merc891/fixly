import { CheckIcon } from '@/components/fixly-icon'
import { cn } from '@/lib/utils'

const benefits = [
  'Отсеивает спам до колл-центра. Если большинство заявок — спам, Fixly может заблокировать поток',
  'Подменяет номера в динамическом режиме телефонии. Достаточно этого же кода',
  'Собирает UTM-метки и данные визитов для постбэков в трекер или CRM',
  'Сохраняет дизайн и формы сайта. Заявки по-прежнему идут на вебхук',
]

export function SnippetBenefits({ className }: { className?: string }) {
  return <ul role="list" className={cn('grid list-none gap-(--space-8) text-muted-foreground', className)}>
    {benefits.map(text => <li key={text} className="flex items-start gap-(--space-8)">
      <span className="flex h-[1lh] shrink-0 items-center"><CheckIcon /></span>
      <span>{text}</span>
    </li>)}
  </ul>
}
