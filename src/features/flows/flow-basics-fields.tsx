import { useId, useState } from 'react'
import { CheckboxOption } from '@/components/ui/checkbox'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { connectableOffers, offerOptionDescription, offerProjects, projectForOffer } from '@/features/offers/offer-catalog'
import { flowSources, type Flow } from './flows-data'
import '@/styles/flow-creator.css'

function suggestedName(offers: string[], id: string) {
  if (!offers.length) return ''
  const more = offers.length > 1 ? ' и ещё ' + (offers.length - 1) : ''
  return offers[0] + more + ' · № ' + id
}

export function useFlowBasics(entry: Flow, { offerId, preserveName, focusName }: {
  offerId?: string | null
  preserveName?: boolean
  focusName?: boolean
} = {}) {
  const nameId = useId()
  const commentId = useId()
  const savedOffers = entry.offers ?? (entry.offer ? [entry.offer] : [])
  const initialOffer = connectableOffers.find(offer => savedOffers.includes(offer.title))
    ?? connectableOffers.find(offer => offer.id === offerId)
  const initialProject = entry.project ?? (initialOffer ? projectForOffer(initialOffer.id) : '')
  const [draft,setDraft] = useState(() => {
    const offers = entry.offers ?? (entry.offer ? savedOffers : initialOffer ? [initialOffer.title] : [])
    const customName = entry.connection?.customName ?? Boolean(preserveName && entry.name)
    return {...entry, offers, name:entry.name || suggestedName(offers,entry.id), project:initialProject,
      connection:{...entry.connection, customName}}
  })

  function change(updates: Partial<typeof draft>) {
    const updated = {...draft,...updates}
    if (!updated.connection?.customName) updated.name = suggestedName(updated.offers,updated.id)
    updated.offer = updated.offers.join(', ')
    setDraft(updated)
  }
  const canSubmit = draft.name.trim().length >= 3 && draft.offers.length > 0 && Boolean(draft.scenario && draft.source)

  function getUpdatedFlow(): Flow {
    const {name, project, offers, offer, source, scenario, connection} = draft
    const current = entry.id === draft.id ? entry : draft
    return {...current, name:name.trim(), project, offers, offer, source, scenario,
      connection:{...current.connection, comment:connection.comment, customName:connection.customName}}
  }

  const nameInput = (
    <Field className="creator-name-field">
      <Label htmlFor={nameId}>Название потока</Label>
      <Input id={nameId} autoFocus={focusName} value={draft.name} placeholder="Заполнится при выборе оффера"
        onChange={e=>change({name:e.target.value,connection:{...draft.connection,customName:Boolean(e.target.value)}})}/>
      {draft.name.length > 0 && draft.name.trim().length < 3 && <small>Введите хотя бы три символа.</small>}
    </Field>
  )
  const commentInput = (
    <Field className="creator-name-field">
      <Label htmlFor={commentId}>Комментарий оператору · Необязательно</Label>
      <Textarea id={commentId} placeholder="Например, в объявлении указана скидка 10% на диагностику" value={draft.connection?.comment ?? ''}
        onChange={e=>change({connection:{...draft.connection,comment:e.target.value}})}/>
    </Field>
  )
  const projectOffers = connectableOffers.filter(offer => projectForOffer(offer.id) === draft.project)
  const projectOfferTitles = projectOffers.map(offer => offer.title)
  const savedOfferTitles = draft.project === initialProject
    ? savedOffers.filter(title => !projectOfferTitles.includes(title))
    : []
  const selectedProjectOfferCount = projectOfferTitles.filter(title => draft.offers.includes(title)).length
  const allProjectOffersSelected = selectedProjectOfferCount === projectOffers.length

  function changeOffer(title: string, checked: boolean) {
    change({ offers: checked ? [...draft.offers, title] : draft.offers.filter(offer => offer !== title) })
  }

  const offerInputs = <>
    <DropdownMenuSelect fullWidth hideLabel label="Проект" placeholder="Выберите проект" options={offerProjects}
      value={draft.project} onValueChange={project=>{if(project!==draft.project) change({project,offers:[]})}}/>
    {(projectOffers.length > 0 || savedOfferTitles.length > 0) && <fieldset className="cp-offers">
      <legend className="sr-only">Офферы</legend>
      {projectOffers.length > 0 && <CheckboxOption checked={allProjectOffersSelected}
        indeterminate={selectedProjectOfferCount > 0 && !allProjectOffersSelected}
        onCheckedChange={checked => change({
          offers: checked
            ? [...new Set([...draft.offers, ...projectOfferTitles])]
            : draft.offers.filter(title => !projectOfferTitles.includes(title)),
        })}>
        Выбрать все офферы
      </CheckboxOption>}
      {projectOffers.map(offer=>
        <CheckboxOption key={offer.id} description={offerOptionDescription(offer)} checked={draft.offers.includes(offer.title)}
          onCheckedChange={checked => changeOffer(offer.title, checked)}>
          {offer.title}
        </CheckboxOption>)}
      {savedOfferTitles.map(title => <CheckboxOption key={title} checked={draft.offers.includes(title)}
        onCheckedChange={checked => changeOffer(title, checked)}>{title}</CheckboxOption>)}
    </fieldset>}
  </>
  const scenarioInput = (
      <RadioGroup<NonNullable<Flow['scenario']> | ''> aria-label="Сценарий" variant="filled-cards"
        value={draft.scenario ?? ''} onValueChange={scenario=>change({scenario:scenario || undefined})}>
        <RadioGroupOption value="Компания" description="Оператор представится сервисной компанией">Компания</RadioGroupOption>
        <RadioGroupOption value="Частный мастер" description="Оператор ответит от имени мастера">Частный мастер</RadioGroupOption>
      </RadioGroup>
  )
  const sourceInput = <DropdownMenuSelect fullWidth hideLabel label="Источник" placeholder="Выберите источник"
    options={flowSources} value={draft.source} onValueChange={source=>change({source})}/>

  return { draft, canSubmit, getUpdatedFlow, nameInput, commentInput, offerInputs, scenarioInput, sourceInput }
}
