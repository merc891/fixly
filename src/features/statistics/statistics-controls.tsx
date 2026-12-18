import { useId, useRef, useState, type FormEvent, type ReactNode, type Ref } from 'react'
import { ArrowDown, ArrowUp, Layers, Save, Star, Trash2 } from 'lucide-react'

import { FixlyIcon } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { Checkbox, CheckboxOption } from '@/components/ui/checkbox'
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from '@/components/ui/combobox'
import { DropdownMenuFieldTrigger, DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { FilterButton } from '@/components/ui/filter-button'
import { DateInput, dateInputToISO, parseDateInput } from '@/components/ui/date-input'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Drawer, DrawerBody, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { rangeLabel, type DateRange } from '@/features/dashboard/dashboard-data'

import {
  availableRange, dateLabel, filterKeys, getReportRange, getReportTableGroup, groups, markFields, periods, quickPeriods, recordsForFilters, reportGroupLabel,
  type ReportFilters, type ReportGroup, type ReportPeriod, type ReportSort, type SortKey,
} from './statistics-data'

function ReportMenu({ label, value, icon, children, triggerRef }: {
  label: string; value: string; icon: ReactNode; children: ReactNode; triggerRef?: Ref<HTMLButtonElement>
}) {
  return (
    <DropdownMenu>
      <DropdownMenuFieldTrigger ref={triggerRef} icon={icon} className="statistics-menu-trigger" aria-label={`${label}: ${value}`}>
        {value}
      </DropdownMenuFieldTrigger>
      <DropdownMenuContent className="menu-surface statistics-menu" sideOffset={8}>{children}</DropdownMenuContent>
    </DropdownMenu>
  )
}

export function PeriodControl({ value, isCustom, onChange, compact = false, presets = quickPeriods.map((key) => ({ value: key, label: periods[key] })), onPresetSelect }: {
  value: ReportPeriod; isCustom: boolean; onChange: (value: DateRange) => void
  compact?: boolean
  presets?: readonly { value: keyof typeof periods; label: string }[]
  onPresetSelect?: (value: keyof typeof periods) => void
}) {
  const [dialog, setDialog] = useState(false)
  const [error, setError] = useState('')
  const [range, setRange] = useState<DateRange>(availableRange)
  const [draft, setDraft] = useState<{ from?: Date; to?: Date }>({})
  const id = useId()
  const minDate = new Date(`${availableRange.from}T00:00:00`)
  const maxDate = new Date(`${availableRange.to}T00:00:00`)
  const customLabel = isCustom ? rangeLabel(getReportRange(value)) : 'Свой период'

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const from = parseDateInput(String(fields.get('from')))
    const to = parseDateInput(String(fields.get('to')))
    if (!from || !to) {
      setError('Введите обе даты или выберите их в календаре')
      return
    }
    const next = { from: dateInputToISO(from), to: dateInputToISO(to) }
    if (next.from > next.to) {
      setError('Дата начала должна быть не позже даты окончания')
      return
    }
    if (next.from < availableRange.from || next.to > availableRange.to) {
      setError('Выберите диапазон в пределах доступных дат')
      return
    }
    onChange(next)
    setDialog(false)
  }

  function openCustomPeriod() {
    const selected = getReportRange(value)
    const next = selected.from <= selected.to ? selected : { from: selected.to, to: selected.to }
    setRange(next)
    setDraft({ from: new Date(`${next.from}T00:00:00`), to: new Date(`${next.to}T00:00:00`) })
    setError('')
    setDialog(true)
  }

  return (
    <Dialog open={dialog} onOpenChange={(open) => { if (open) openCustomPeriod(); else setDialog(false) }} disablePointerDismissal={false}>
      {compact ? <DropdownMenuSelect label="Период" fullWidth value={isCustom ? 'custom' : String(value)}
        options={[...presets, { value: 'custom', label: customLabel }]} onValueChange={(next) => {
          if (next === 'custom') openCustomPeriod()
          else if (onPresetSelect) onPresetSelect(next as keyof typeof periods)
          else onChange(getReportRange(next as keyof typeof periods))
        }} /> : <div className="tab-bar-scroll">
        <TabsList aria-label="Период отчёта" variant="inverted" activateOnFocus={false} className="justify-start">
          {presets.map(({ value: key, label }) => <TabsTrigger key={key} value={key}>{label}</TabsTrigger>)}
          <TabsTrigger value="custom" render={<DialogTrigger />}
            aria-label={isCustom ? `Свой период: ${customLabel}` : 'Свой период'}>
            {customLabel}
          </TabsTrigger>
        </TabsList>
      </div>}
      <DialogContent>
        <DialogHeader><DialogTitle>Свой период</DialogTitle></DialogHeader>
        <form className="grid gap-(--space-24)" onSubmit={apply}>
          <FieldGroup className="statistics-date-fields">
            {(['from', 'to'] as const).map((key) => (
              <Field key={key}>
                <FieldLabel htmlFor={id + key}>{key === 'from' ? 'Начало' : 'Конец'}</FieldLabel>
                <DateInput id={id + key} name={key} defaultValue={dateLabel(range[key])}
                  minDate={key === 'to' && draft.from && draft.from >= minDate && draft.from <= maxDate ? draft.from : minDate}
                  maxDate={key === 'from' && draft.to && draft.to >= minDate && draft.to <= maxDate ? draft.to : maxDate}
                  aria-invalid={Boolean(error)} aria-describedby={error ? id + 'error' : undefined} onDateChange={(date) => {
                    setDraft((previous) => ({ ...previous, [key]: date }))
                    setError('')
                  }} />
              </Field>
            ))}
          </FieldGroup>
          <FieldError id={id + 'error'}>{error}</FieldError>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="secondary" />}>Отмена</DialogClose>
            <Button type="submit">Применить</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function GroupControl({ value, days, onChange }: {
  value: ReportGroup; days: number; onChange: (value: ReportGroup) => void
}) {
  const options = (Object.keys(groups) as ReportGroup[]).filter((key) => getReportTableGroup(key, days) === key)
  return (
    <ReportMenu label="Группировка" value={reportGroupLabel(value, days)} icon={<Layers />}>
      <DropdownMenuRadioGroup aria-label="Группировка" value={value}
        onValueChange={(group) => onChange(group as ReportGroup)}>
        {options.map((key) => {
          const label = reportGroupLabel(key, days)
          return <DropdownMenuRadioItem key={key} value={key} label={label} closeOnClick>{label}</DropdownMenuRadioItem>
        })}
      </DropdownMenuRadioGroup>
    </ReportMenu>
  )
}

const metricSortLabels = {
  leads: 'По лидам', rejected: 'По отказам в КЦ', conversions: 'По конверсиям',
  confirmed: 'По подтверждённым', approval: 'По доле подтверждений', earned: 'По начислениям',
} satisfies Record<Exclude<SortKey, 'key'>, string>

export function SortControl({ group, value, onChange }: {
  group: ReportGroup; value: ReportSort; onChange: (value: ReportSort) => void
}) {
  const labels = { key: groups[group][0].split(' · ')[0], ...metricSortLabels }
  const direction = value.direction === 1 ? 'ascending' : 'descending'
  return (
    <ReportMenu label="Сортировка" value={labels[value.key]} icon={value.direction === 1 ? <ArrowUp /> : <ArrowDown />}>
      <DropdownMenuRadioGroup aria-label="Показатель сортировки" value={value.key}
        onValueChange={(key) => onChange({ ...value, key: key as SortKey })}>
        {Object.entries(labels).map(([key, label]) => (
          <DropdownMenuRadioItem key={key} value={key} label={label} closeOnClick>{label}</DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuRadioGroup aria-label="Направление сортировки" value={direction}
        onValueChange={(next) => onChange({ ...value, direction: next === 'ascending' ? 1 : -1 })}>
        <DropdownMenuRadioItem value="ascending" label="По возрастанию" closeOnClick>По возрастанию</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="descending" label="По убыванию" closeOnClick>По убыванию</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </ReportMenu>
  )
}

const markExamples = {
  sub1: 'Например, camp_42',
  sub2: 'Например, group_2',
  sub3: 'Например, creative_2',
  client: '1712345678901234567',
  click: '16891234567890123456',
} satisfies Record<keyof typeof markFields, string>

export function ReportFilterPanel({ value, onApply, triggerRef, assemblies }: {
  value: ReportFilters
  onApply: (value: ReportFilters, view?: string) => void
  triggerRef?: Ref<HTMLButtonElement>
  assemblies: {
    value: string
    defaultView: string
    standardDescription: string
    views: (DescribedView & { filters: ReportFilters })[]
    onDefaultChange: (id: string) => void
    onDelete: (id: string) => void
  }
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<ReportFilters>({})
  const [draftView, setDraftView] = useState<string>()
  const [deleteTarget, setDeleteTarget] = useState<ViewOption>()
  const deleteTrigger = useRef<HTMLButtonElement>(null)
  const applyButton = useRef<HTMLButtonElement>(null)
  const [marks, setMarks] = useState<Partial<Record<keyof typeof markFields, string>>>({})
  const [marksHintOpen, setMarksHintOpen] = useState(false)
  const marksHintTouch = useRef(false)
  const id = useId()
  const count = filterKeys.filter((key) => value[key]?.length).length

  const allRecords = recordsForFilters({})
  const offers = [...new Set(allRecords.map((record) => record.offer))]
  const tools = [...new Set(allRecords.map((record) => record.tool))]
  const eligible = recordsForFilters({ offer: draft.offer })
  const cities = [...new Set(eligible.map((record) => record.city))].sort((a, b) => a.localeCompare(b, 'ru'))
  const flows = [...new Set(eligible.map((record) => record.flow))].sort((a, b) => a.localeCompare(b, 'ru', { numeric: true }))

  function loadFilters(filters: ReportFilters) {
    setDraft(filters)
    setMarks(Object.fromEntries(Object.keys(markFields).map((key) => [
      key, filters[key as keyof typeof markFields]?.join(', ') ?? '',
    ])))
  }

  function toggleFilter(key: 'offer' | 'tool', value: string) {
    setDraft((current) => {
      const selected = current[key] ?? []
      const next = { ...current, [key]: selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value] }
      if (key === 'offer') {
        const eligible = recordsForFilters({ offer: next.offer })
        next.flow = next.flow?.filter((flow) => eligible.some((record) => record.flow === flow))
        next.city = next.city?.filter((city) => eligible.some((record) => record.city === city))
      }
      return next
    })
  }

  return (
    <Drawer open={open} onOpenChange={(next) => {
      setMarksHintOpen(false)
      marksHintTouch.current = false
      if (next) {
        setDraftView(undefined)
        loadFilters(value)
      }
      setOpen(next)
    }}>
      <DrawerTrigger ref={triggerRef} render={<IconButton className="statistics-filter-trigger" />} data-filtered={count > 0 || undefined}
        data-assembly-selected={assemblies.value !== 'standard' || undefined}
        aria-label={count ? `Фильтры: ${count}` : 'Фильтры'} title="Фильтры">
        <FixlyIcon name="filter" size="large" />
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Фильтры</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <FieldGroup>
            {assemblies.views.length > 0 && (
              <FieldSet className="md:hidden">
                <FieldLegend id={id + '-assemblies'}>Сборки</FieldLegend>
                <RadioGroup variant="filled-cards" value={draftView ?? assemblies.value} aria-labelledby={id + '-assemblies'}
                  onValueChange={(next) => {
                    setDraftView(next)
                    loadFilters(assemblies.views.find(({ id }) => id === next)?.filters ?? {})
                  }}>
                  {[{ id: 'standard', name: 'Стандартный вид', description: assemblies.standardDescription }, ...assemblies.views]
                    .map((item) => (
                      <SavedViewOption key={item.id} item={item} isDefault={item.id === assemblies.defaultView}
                        onDefaultChange={assemblies.onDefaultChange} onDelete={(item, trigger) => {
                          deleteTrigger.current = trigger
                          setDeleteTarget(item)
                        }} />
                    ))}
                </RadioGroup>
              </FieldSet>
            )}
            <FieldSet className="gap-(--space-4)">
              <FieldLegend variant="label" className="mb-(--space-4)">Офферы</FieldLegend>
              {offers.map((offer) => (
                <CheckboxOption key={offer} checked={draft.offer?.includes(offer) ?? false}
                  onCheckedChange={() => toggleFilter('offer', offer)}>{offer}</CheckboxOption>
              ))}
            </FieldSet>
            <Field className="gap-(--space-4)">
              <FieldLabel htmlFor={id + 'flow'}>Поток</FieldLabel>
              <Combobox multiple items={flows} value={draft.flow ?? []}
                onValueChange={(flow: string[]) => setDraft((current) => ({ ...current, flow }))}>
                <ComboboxInput id={id + 'flow'} placeholder="Все потоки" countForms={['поток', 'потока', 'потоков']} />
                <ComboboxContent emptyLabel="Потоки не найдены">
                  {(flow: string) => <ComboboxItem key={flow} value={flow} checkbox>{flow}</ComboboxItem>}
                </ComboboxContent>
              </Combobox>
            </Field>
            <DropdownMenuSelect label="Города" options={cities} value={draft.city ?? []}
              onValueChange={(city) => setDraft((current) => ({ ...current, city }))} placeholder="Все города"
              multiple countForms={['город', 'города', 'городов']} fullWidth />
            <FieldSet className="gap-(--space-4)">
              <FieldLegend variant="label" className="mb-(--space-4)">Инструмент</FieldLegend>
              <div className="flex flex-wrap gap-(--space-4)">
                {tools.map((tool) => (
                  <FilterButton key={tool} size="sm" pressed={draft.tool?.includes(tool) ?? false}
                    onClick={() => toggleFilter('tool', tool)}>{tool}</FilterButton>
                ))}
              </div>
            </FieldSet>
            <FieldSet>
              <FieldLegend>
                <span className="field-hint-label">
                  Метки
                  <Tooltip open={marksHintOpen && open} triggerId={id + '-marks-help'} onOpenChange={(next, details) => {
                    if (details.reason !== 'trigger-hover' || !marksHintTouch.current) setMarksHintOpen(next)
                  }}>
                    <TooltipTrigger delay={0} id={id + '-marks-help'} type="button"
                      className="inline-grid size-(--size-24) place-items-center rounded-full text-muted-foreground focus-visible:outline-ring"
                      aria-label="Подсказка по меткам" closeOnClick={false}
                      onPointerDown={(event) => { marksHintTouch.current = event.pointerType === 'touch' }}
                      onPointerUp={(event) => { if (event.pointerType === 'touch') setMarksHintOpen((current) => !current) }}
                      onClick={(event) => { if (event.detail === 0) setMarksHintOpen(true) }}>
                      <FixlyIcon name="help" />
                    </TooltipTrigger>
                    <TooltipContent className="grid gap-(--space-4)">
                      <p>SubID берётся из ссылки или полей формы, Client ID и Click ID — из источника</p>
                      <p>Несколько значений можно ввести через запятую</p>
                    </TooltipContent>
                  </Tooltip>
                </span>
              </FieldLegend>
              <FieldGroup className="statistics-mark-fields">
                {(Object.keys(markFields) as (keyof typeof markFields)[]).map((key) => (
                  <Field className="gap-(--space-4)" key={key}>
                    <FieldLabel htmlFor={id + key}>{markFields[key]}</FieldLabel>
                    <Input id={id + key} autoComplete="off" placeholder={markExamples[key]} value={marks[key] ?? ''}
                      onChange={(event) => setMarks({ ...marks, [key]: event.target.value })} />
                  </Field>
                ))}
              </FieldGroup>
            </FieldSet>
          </FieldGroup>
        </DrawerBody>
        <DrawerFooter>
          <Button type="button" variant="link" className="me-auto px-0" onClick={() => { setDraft({}); setMarks({}) }}>Сбросить</Button>
          <DrawerClose render={<Button type="button" variant="secondary" />}>Отмена</DrawerClose>
          <Button ref={applyButton} type="button" onClick={() => {
            const values = { ...draft, ...Object.fromEntries(Object.entries(marks).map(([key, value]) =>
              [key, [...new Set(value.split(',').map((part) => part.trim()).filter(Boolean))]])) }
            onApply(values, draftView)
            setOpen(false)
          }}>Применить</Button>
        </DrawerFooter>
        <DeleteViewDialog target={deleteTarget} onClose={() => setDeleteTarget(undefined)}
          finalFocus={() => deleteTrigger.current?.isConnected ? deleteTrigger.current : applyButton.current}
          onDelete={(id) => {
            if ((draftView ?? assemblies.value) === id) {
              setDraftView('standard')
              loadFilters({})
            }
            assemblies.onDelete(id)
          }} />
      </DrawerContent>
    </Drawer>
  )
}

export type ViewOption = { id: string; name: string }
type DescribedView = ViewOption & { description: string }

function SavedViewOption({ item, isDefault, onDefaultChange, onDelete }: {
  item: DescribedView
  isDefault: boolean
  onDefaultChange: (id: string) => void
  onDelete: (item: ViewOption, trigger: HTMLButtonElement) => void
}) {
  return (
    <RadioGroupOption value={item.id} description={isDefault ? item.description + ' · По умолчанию' : item.description}
      action={<div className="flex gap-(--space-4)">
        <IconButton type="button" size="sm" variant="white" aria-pressed={isDefault}
          aria-label={`Сборка по умолчанию: ${item.name}`}
          title="Сборка по умолчанию" onClick={() => onDefaultChange(item.id)}>
          <Star className={isDefault ? 'fill-primary text-primary' : undefined} />
        </IconButton>
        {item.id !== 'standard' && (
          <IconButton type="button" size="sm" variant="white" aria-label={`Удалить «${item.name}»`}
            onClick={(event) => onDelete(item, event.currentTarget)}><Trash2 /></IconButton>
        )}
      </div>}>
      {item.name}
    </RadioGroupOption>
  )
}

function DeleteViewDialog({ target, onClose, onDelete, finalFocus }: {
  target?: ViewOption; onClose: () => void; onDelete: (id: string) => void; finalFocus: () => HTMLElement | null
}) {
  const cancelDeletion = useRef<HTMLButtonElement>(null)
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => { if (!open) onClose() }} disablePointerDismissal>
      <DialogContent initialFocus={cancelDeletion} finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle>Удалить сборку?</DialogTitle>
          <DialogDescription>Сборка «{target?.name}» будет удалена из списка сохранённых сборок.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose ref={cancelDeletion} render={<Button type="button" variant="secondary" />}>Отмена</DialogClose>
          <Button type="button" onClick={() => {
            if (target) onDelete(target.id)
            onClose()
          }}>Удалить</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ViewControl({ value, views, defaultView, onChange, onManage, triggerRef }: {
  value: string; views: ViewOption[]; defaultView: string; onChange: (value: string) => void; onManage: () => void
  triggerRef?: Ref<HTMLButtonElement>
}) {
  const label = views.find(({ id }) => id === value)?.name ?? 'Стандартный вид'
  return (
    <ReportMenu label="Вид" value={label} icon={null} triggerRef={triggerRef}>
      <DropdownMenuRadioGroup aria-label="Вид" value={value}>
        <DropdownMenuRadioItem value="standard" label="Стандартный вид" closeOnClick onClick={() => onChange('standard')}>Стандартный вид</DropdownMenuRadioItem>
        {views.map(({ id, name }) => (
          <DropdownMenuRadioItem key={id} value={id} label={name} closeOnClick onClick={() => onChange(id)}>
            {name}{id === defaultView && <small className="text-muted-foreground">По умолчанию</small>}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      {views.length > 0 && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuGroup><DropdownMenuItem onClick={onManage}>Управление сборками</DropdownMenuItem></DropdownMenuGroup>
        </>
      )}
    </ReportMenu>
  )
}

export function ManageViews({ open, onOpenChange, views, standardDescription, value, defaultView, onApply, onDefaultChange, onDelete, finalFocus }: {
  open: boolean; onOpenChange: (open: boolean) => void; views: DescribedView[]; value: string; defaultView: string
  standardDescription: string
  onApply: (value: string) => void
  onDefaultChange: (value: string) => void; onDelete: (value: string) => void
  finalFocus: () => HTMLElement | null
}) {
  const [query, setQuery] = useState('')
  const [draftView, setDraftView] = useState<string>()
  const [deleteTarget, setDeleteTarget] = useState<ViewOption>()
  const deleteTrigger = useRef<HTMLButtonElement>(null)
  const cancelManagement = useRef<HTMLButtonElement>(null)
  const selectedView = draftView ?? value
  const search = query.trim().toLocaleLowerCase('ru')
  const showStandard = views.length === 0 || !search
  const visible = views.filter(({ name }) => name.toLocaleLowerCase('ru').includes(search))
  return (
    <Drawer open={open} onOpenChange={(next) => {
      if (!next) {
        setQuery('')
        setDraftView(undefined)
      }
      onOpenChange(next)
    }}>
      <DrawerContent finalFocus={finalFocus}>
        <DrawerHeader><DrawerTitle>Мои сборки</DrawerTitle></DrawerHeader>
        <DrawerBody className="grid content-start gap-(--space-16)">
          {(views.length > 6 || (views.length > 0 && query)) && (
            <Input variant="search" aria-label="Найти сборку" placeholder="Найти сборку" value={query} onValueChange={setQuery} />
          )}
          {showStandard || visible.length > 0 ? (
            <RadioGroup variant="filled-cards" value={selectedView} onValueChange={setDraftView} aria-label="Сборки">
              {(showStandard ? [{ id: 'standard', name: 'Стандартный вид', description: standardDescription }, ...visible] : visible)
                .map((item) => (
                  <SavedViewOption key={item.id} item={item} isDefault={item.id === defaultView}
                    onDefaultChange={onDefaultChange} onDelete={(item, trigger) => {
                      deleteTrigger.current = trigger
                      setDeleteTarget(item)
                    }} />
                ))}
            </RadioGroup>
          ) : <p className="empty-state-message" role="status">Сборки не найдены</p>}
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose ref={cancelManagement} render={<Button type="button" variant="secondary" />}>Отмена</DrawerClose>
          <DrawerClose render={<Button type="button"
            onClick={() => onApply(selectedView)} />}>Применить</DrawerClose>
        </DrawerFooter>
        <DeleteViewDialog target={deleteTarget} onClose={() => setDeleteTarget(undefined)}
          finalFocus={() => deleteTrigger.current?.isConnected ? deleteTrigger.current : cancelManagement.current}
          onDelete={(id) => {
            if (draftView === id) setDraftView(undefined)
            onDelete(id)
          }} />
      </DrawerContent>
    </Drawer>
  )
}

export function SaveView({ onSave, atLimit, triggerRef }: {
  onSave: (name: string, isDefault: boolean) => void; atLimit: boolean; triggerRef?: Ref<HTMLButtonElement>
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [isDefault, setIsDefault] = useState(false)
  const id = useId()

  return (
    <Drawer open={open} onOpenChange={(next) => {
      if (next) { setName(''); setIsDefault(false) }
      setOpen(next)
    }}>
      <DrawerTrigger ref={triggerRef} aria-label="Сохранить как сборку" title="Сохранить как сборку" render={<IconButton />}><Save /></DrawerTrigger>
      <DrawerContent>
        <DrawerHeader><DrawerTitle>Сохранить как сборку</DrawerTitle></DrawerHeader>
        <DrawerBody>
          {atLimit ? <p>Можно сохранить до 30 сборок. Удалите одну через «Управление сборками».</p> : (
            <form id={id + '-form'} onSubmit={(event) => {
              event.preventDefault()
              if (!name.trim()) return
              onSave(name.trim(), isDefault)
              setOpen(false)
            }}>
              <FieldGroup className="gap-(--space-20)">
                <Field className="gap-(--space-4)">
                  <FieldLabel htmlFor={id}>Название</FieldLabel>
                  <Input id={id} required maxLength={70} value={name} onChange={(event) => setName(event.target.value)} />
                </Field>
                <Field orientation="horizontal" className="gap-(--space-8)">
                  <Checkbox id={id + 'default'} checked={isDefault} onCheckedChange={setIsDefault} />
                  <FieldLabel htmlFor={id + 'default'}>Открывать по умолчанию</FieldLabel>
                </Field>
              </FieldGroup>
            </form>
          )}
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose render={<Button type="button" variant="secondary" />}>{atLimit ? 'Закрыть' : 'Отмена'}</DrawerClose>
          {!atLimit && <Button type="submit" form={id + '-form'} disabled={!name.trim()}>Сохранить</Button>}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
