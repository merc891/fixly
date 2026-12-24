import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Chevron } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Field, FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const outcomes = [
  {
    value: 'found',
    label: 'Код этого потока найден',
    hint: 'Откройте любую страницу сайта в браузере, чтобы Fixly получил первый визит.',
  },
  {
    value: 'other-flow',
    label: 'Найден код другого потока',
    hint: 'Вернитесь к инструкции и скопируйте код этого потока. Замените код на сайте и переопубликуйте страницы.',
  },
  {
    value: 'missing',
    label: 'Код не найден',
    hint: 'Проверьте, что код вставлен в <head>, и переопубликуйте страницы сайта.',
  },
  {
    value: 'unavailable',
    label: 'Сайт не удалось проверить автоматически',
    hint: 'Если сайт закрыт от роботов или код добавлен через Google Tag Manager, откройте страницу в браузере и дождитесь первого визита.',
  },
] as const

function parseDomain(value: string) {
  const address = value.trim()
  if (!address || /\s/.test(address)) return

  try {
    const url = new URL(address.includes('://') ? address : 'https://' + address)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return

    const domain = url.hostname.replace(/\.$/, '')
    const labels = domain.split('.')
    if (domain.length <= 253 && labels.length > 1 && /[a-z]/i.test(labels.at(-1) ?? '') &&
      labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return domain
  } catch {
    return
  }
}

export function SnippetDomainCheck({heading, children, open, onOpenChange, onVerifiedDomainChange}: {
  heading: ReactNode
  children: ReactNode
  open: boolean
  onOpenChange: (open: boolean) => void
  onVerifiedDomainChange: (domain?: string) => void
}) {
  const id = useId()
  const [address, setAddress] = useState('')
  const [scenario, setScenario] = useState<string>('found')
  const [result, setResult] = useState<typeof outcomes[number] | null>(null)
  const [invalid, setInvalid] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const domain = parseDomain(address)
    setInvalid(!domain)
    if (!domain) return

    const outcome = outcomes.find(item => item.value === scenario) ?? outcomes[0]
    setResult(outcome)
    onVerifiedDomainChange(outcome.value === 'found' ? domain : undefined)
  }

  return <>
    <header className="flow-webhook-step-heading min-w-0">
      <div className="min-w-0 flex-1">{heading}</div>
      {open && <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" size="sm-regular" variant="link" className="ms-auto h-auto p-0" />}>
          Сценарий демо<Chevron direction="down" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="menu-surface w-fit">
          <DropdownMenuRadioGroup aria-label="Результат проверки" value={scenario} onValueChange={value => {
            setScenario(value)
            setResult(null)
            onVerifiedDomainChange(undefined)
          }}>
            {outcomes.map(({value, label}) => <DropdownMenuRadioItem key={value} value={value} closeOnClick>
              {label}
            </DropdownMenuRadioItem>)}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>}
    </header>
    {children}
    <Collapsible open={open} onOpenChange={onOpenChange} className="min-w-0">
      <CollapsibleTrigger render={<Button type="button" variant="link"
        className="h-auto p-0 text-start whitespace-normal [--button-font:var(--type-14)]" />}>
        {open ? 'Вернуться к ожиданию первого визита' : 'Проверить сайт по домену'}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <form className="snippet-domain-check webhook-mapping-setting flow-detail-stack mt-(--space-8)" aria-label="Проверка сайта" onSubmit={submit}>
          <Field className="gap-(--space-4)" data-invalid={invalid || undefined}>
            <Label htmlFor={id}>Домен сайта</Label>
            <Input id={id} placeholder="site.ru" inputMode="url" autoCapitalize="none" spellCheck={false}
              value={address} aria-invalid={invalid || undefined}
              aria-describedby={invalid ? id + '-error' : undefined}
              onChange={event => {
                setAddress(event.target.value)
                setInvalid(false)
                setResult(null)
                onVerifiedDomainChange(undefined)
              }} />
            {invalid && <FieldError id={id + '-error'}>Введите домен, например site.ru</FieldError>}
          </Field>
          <div><Button type="submit" size="sm">Проверить сайт</Button></div>
          {result && <div role="status" className="grid gap-(--space-4) rounded-(--radius-card) bg-card p-(--space-12)">
            <strong className={result.value === 'found' ? 'text-(--text-success)' : 'text-heading'}>{result.label}</strong>
            <p className="text-muted-foreground">{result.hint}</p>
          </div>}
        </form>
      </CollapsibleContent>
    </Collapsible>
  </>
}
