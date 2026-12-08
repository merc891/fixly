import { useId, useState, type ComponentProps } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from '@/components/ui/combobox'
import { DateInput, parseDateInput } from '@/components/ui/date-input'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const inputTypes = [
  { key: 'text', title: 'Текст', label: 'Название потока', type: 'text', placeholder: 'Введите название', sample: 'Директ · Москва', error: 'Введите название потока' },
  { key: 'mask', title: 'С маской', label: 'КПП', type: 'text', placeholder: '000-000-000', sample: '770-101-001', pattern: '[0-9]{3}-[0-9]{3}-[0-9]{3}', error: 'Введите 9 цифр КПП' },
  { key: 'password', title: 'Пароль', label: 'Пароль', type: 'password', placeholder: 'Введите пароль', sample: 'example-28', error: 'Введите пароль' },
  { key: 'phone', title: 'Телефон', label: 'Телефон', type: 'tel', placeholder: '+7 000 000-00-00', sample: '+7 999 123-45-67', pattern: '\\+7 [0-9]{3} [0-9]{3}-[0-9]{2}-[0-9]{2}', error: 'Введите номер целиком' },
  { key: 'date', title: 'Дата', label: 'Дата начала', type: 'text', sample: '08.12.2026', error: 'Введите дату в формате ДД.ММ.ГГГГ или выберите её в календаре' },
] as const

type InputVariant = typeof inputTypes[number]

function formatNumberInput(value: string, phone: boolean) {
  let digits = value.replace(/\D/g, '')
  if (phone) {
    if (value.startsWith('+7') || (digits.length >= 11 && /^[78]/.test(digits))) digits = digits.slice(1)
    digits = digits.slice(0, 10)
    if (!digits) return ''
    return '+7 ' + [digits.slice(0, 3), [digits.slice(3, 6), digits.slice(6, 8), digits.slice(8)].filter(Boolean).join('-')].filter(Boolean).join(' ')
  }
  return digits.slice(0, 9).match(/.{1,3}/g)?.join('-') ?? ''
}

function VariantInput({ variant, revealPassword, onDateChange, ...props }: ComponentProps<typeof Input> & {
  variant: InputVariant
  revealPassword?: boolean
  onDateChange?: () => void
}) {
  const format = variant.key === 'mask' || variant.key === 'phone'

  if (variant.key === 'date') {
    return <DateInput {...props} onDateChange={onDateChange} />
  }

  return (
    <Input
      {...props}
      type={revealPassword ? 'text' : variant.type}
      inputMode={format ? (variant.key === 'phone' ? 'tel' : 'numeric') : undefined}
      pattern={'pattern' in variant ? variant.pattern : undefined}
      placeholder={'placeholder' in variant ? variant.placeholder : undefined}
    />
  )
}

export function InputExample() {
  const [labeled, setLabeled] = useState(true)
  const [disabled, setDisabled] = useState(false)

  return (
    <div className="catalog-field-states">
      <section className="catalog-example" aria-labelledby="input-variants-title">
        <h2 id="input-variants-title">Варианты поля</h2>
        <FieldGroup className="catalog-input-variants">
          {inputTypes.map((variant) => (
            <Field className="gap-1" key={variant.key}>
              <FieldLabel htmlFor={`input-sample-${variant.key}`}>{variant.title}</FieldLabel>
              <VariantInput id={`input-sample-${variant.key}`} variant={variant} defaultValue={variant.sample} readOnly />
            </Field>
          ))}
        </FieldGroup>
      </section>

      <section className="catalog-example catalog-input-interactive" aria-labelledby="interactive-input-title">
        <h2 id="interactive-input-title">Интерактивный пример</h2>
        <Tabs defaultValue="text">
          <TabsList aria-label="Тип поля" className="flex-wrap justify-start">
            {inputTypes.map(({ key, title }) => <TabsTrigger key={key} value={key}>{title}</TabsTrigger>)}
          </TabsList>
          <div className="catalog-inline catalog-input-options">
            <Label htmlFor="input-show-label">
              <Switch id="input-show-label" checked={labeled} onCheckedChange={setLabeled} />
              С лейблом
            </Label>
            <Label htmlFor="input-disable">
              <Switch id="input-disable" checked={disabled} onCheckedChange={setDisabled} />
              Недоступно
            </Label>
          </div>
          {inputTypes.map((variant) => (
            <TabsContent value={variant.key} key={variant.key} keepMounted>
              <InteractiveInput variant={variant} labeled={labeled} disabled={disabled} />
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  )
}

function InteractiveInput({ variant, labeled, disabled }: { variant: InputVariant; labeled: boolean; disabled: boolean }) {
  const id = useId()
  const [status, setStatus] = useState<'idle' | 'invalid' | 'valid'>('idle')
  const [revealed, setRevealed] = useState(false)
  const invalid = status === 'invalid' && !disabled
  const canReveal = variant.key === 'password'

  return (
    <form className="catalog-input-playground" aria-label={variant.label} noValidate onSubmit={(event) => {
      event.preventDefault()
      const input = event.currentTarget.elements.namedItem('sample') as HTMLInputElement
      const valid = input.validity.valid && (variant.key !== 'date' || Boolean(parseDateInput(input.value)))
      setStatus(valid ? 'valid' : 'invalid')
      if (!valid) input.focus()
    }}>
      <FieldGroup>
        <Field className="gap-1" data-invalid={invalid || undefined} data-disabled={disabled || undefined}>
          {labeled && <FieldLabel htmlFor={id}>{variant.label}</FieldLabel>}
          <div className={canReveal ? 'catalog-input-password' : undefined}>
            <VariantInput
              id={id}
              variant={variant}
              name="sample"
              revealPassword={canReveal && revealed}
              required
              disabled={disabled}
              aria-label={labeled ? undefined : variant.label}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? `${id}-error` : undefined}
              onDateChange={() => setStatus('idle')}
              onChange={(event) => {
                if (variant.key === 'mask' || variant.key === 'phone') {
                  const input = event.currentTarget
                  const before = input.value.slice(0, input.selectionStart ?? input.value.length)
                  const phone = variant.key === 'phone'
                  const value = formatNumberInput(input.value, phone)
                  const caret = formatNumberInput(before, phone).length
                  input.value = value
                  input.setSelectionRange(caret, caret)
                }
                setStatus('idle')
              }}
            />
            {canReveal && (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={revealed ? 'Скрыть пароль' : 'Показать пароль'}
                disabled={disabled}
                onClick={() => setRevealed(!revealed)}
              >
                <FixlyIcon name={revealed ? 'eyeOff' : 'eye'} />
              </Button>
            )}
          </div>
          {invalid && <FieldError id={`${id}-error`}>{variant.error}</FieldError>}
        </Field>
      </FieldGroup>
      <div className="catalog-inline">
        <Button type="submit" variant="secondary" disabled={disabled}>Проверить поле</Button>
        <output>{status === 'valid' && !disabled ? 'Поле заполнено корректно' : ''}</output>
      </div>
    </form>
  )
}

const cities = ['Москва', 'Санкт-Петербург', 'Казань', 'Екатеринбург', 'Новосибирск']

export function ComboboxExample() {
  return (
    <div className="catalog-example catalog-field-states">
      <h2>Интерактивный пример</h2>
      <FieldGroup>
        <Field className="gap-1">
          <FieldLabel htmlFor="combobox-city">Город</FieldLabel>
          <Combobox items={cities}>
            <ComboboxInput id="combobox-city" placeholder="Начните вводить название" />
            <ComboboxContent>
              {(city: string) => <ComboboxItem key={city} value={city}>{city}</ComboboxItem>}
            </ComboboxContent>
          </Combobox>
        </Field>
      </FieldGroup>
    </div>
  )
}
