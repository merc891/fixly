import { useState, useEffect, type FormEvent, type ReactNode } from 'react'
import { Activity, Check, ChevronRight, CircleCheck, Cable, Layers } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DetailPanel } from '@/features/offers/offer-detail-panel'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { DrawerBody, DrawerHeader, DrawerFooter, DrawerTitle } from '@/components/ui/drawer'
import { Separator } from '@/components/ui/separator'
import { flowListTabs, getFlowListTab, supportsFlowSnippet, type Flow, type FlowListTab } from './flows-data'
import { ConnectionExtras } from './connection-preview-extras'
import { useFlowBasics } from './flow-basics-fields'
import '@/styles/connection-preview.css'

const counters = ['Сайт услуг · 84210650', 'Посадочная страница · 84210651']
const ads = [
  { id: '601', title: 'Ремонт техники', city: 'Москва', address: 'ул. Лесная, 8' },
  { id: '602', title: 'Мастер на дом', city: 'Казань', address: 'ул. Садовая, 12' },
  { id: '603', title: 'Сервис бытовой техники', city: 'Москва', address: 'ул. Мира, 3' },
]
export function Field({title,children}:{title:string;children:ReactNode}) {
  return <label className="cp-field"><span>{title}</span>{children}</label>
}
type BasicFlowCreatorProps = {
  entry: Flow
  offerId: string | null
  editingDraft?: boolean
  onSave: (flow: Flow) => void
  onFinish: (flow: Flow) => void
  onExit: (tab?: FlowListTab) => void
  page?: { locked: boolean; onEdit: () => void; stepped?: boolean }
}

export function BasicFlowCreator({entry,offerId,editingDraft,onSave,onFinish,onExit,page}:BasicFlowCreatorProps) {
  const {draft, canSubmit, getUpdatedFlow, nameInput, commentInput, offerInputs, scenarioInput, sourceInput} =
    useFlowBasics(entry, {offerId, preserveName:editingDraft, focusName:!page})

  function saveDraft(flow: Flow) {
    onSave({...flow, name:flow.name.trim() || 'Новый поток · № ' + flow.id, basicsComplete:false, draftProgress:'Основные данные'})
    onExit('draft')
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmit || page?.locked) return
    const current = getUpdatedFlow()
    onFinish({...current, basicsComplete:true, draftProgress:current.status === 'active' ? undefined : 'Не подключён'})
  }
  const nameAndComment = <>{nameInput}{commentInput}</>
  const offerFields = <section className="creator-panel"><h2>Офферы</h2>{offerInputs}</section>
  const sourceAndScenario = <>
    <section className="creator-panel"><h2>Сценарий</h2>{scenarioInput}</section>
    <section className="creator-panel"><h2>Источник</h2>{sourceInput}</section>
  </>
  const actions = <>
    <Button type="button" variant="secondary" onClick={()=>{
      if (page?.stepped) {
        const current = {...entry, ...draft, connection:{...entry.connection,
          comment:draft.connection?.comment, customName:draft.connection?.customName}}
        if (entry.basicsComplete && canSubmit) {
          onSave({...current, basicsComplete:true, name:draft.name.trim()})
          onExit('unfinished')
        } else saveDraft(current)
        return
      }
      if (entry.basicsComplete) onExit()
      else saveDraft(draft)
    }}>{entry.basicsComplete && !page?.stepped ? (page ? 'Выйти' : 'Отмена') : 'Сохранить и выйти'}</Button>
    <Button type="submit" disabled={!canSubmit}>Перейти к подключению</Button>
  </>

  if (page?.stepped) return <form className="flow-create-panel" onSubmit={submit}>
    <div className="dashboard-setup flow-create-sections">
      <DetailPanel title="Общие параметры">
        <div className="creator-panel">{nameAndComment}{scenarioInput}</div>
      </DetailPanel>
      <DetailPanel title="Офферы"><div className="creator-panel">{offerInputs}</div></DetailPanel>
      <DetailPanel title="Источник">{sourceInput}</DetailPanel>
    </div>
    <div className="flow-create-footer"><Separator /><div className="flow-create-actions">{actions}</div></div>
  </form>

  if (page) return <form className="dashboard-setup flow-create-panel" onSubmit={submit}>
    <header className="dashboard-setup-header">
      <h2>Создание</h2>
      {page.locked && <Button variant="link" size="sm-regular" onClick={page.onEdit}>Изменить</Button>}
    </header>
    <div className="flow-create-fields" inert={page.locked}>
      <Card className="flow-create-fields-card">{nameAndComment}{offerFields}</Card>
      <Card className="flow-create-fields-card">{sourceAndScenario}</Card>
    </div>
    {!page.locked && <div className="flow-create-footer"><Separator /><div className="flow-create-actions">{actions}</div></div>}
  </form>

  return <form className="cp-create flex min-h-0 flex-1 flex-col" onSubmit={submit}>
    <DrawerHeader><DrawerTitle>{entry.basicsComplete ? 'Редактировать поток' : 'Новый поток'}</DrawerTitle></DrawerHeader>
    <DrawerBody className="flow-creator">
      {nameAndComment}
      {offerFields}
      {sourceAndScenario}
    </DrawerBody>
    <DrawerFooter>{actions}</DrawerFooter>
  </form>
}

export function Workspace({flow,flows,onStatus}:{flow:Flow;flows:Flow[];onStatus:(active:boolean, tool?:string)=>void}){
  const id=flow.id
  const avito=flow.source==='Авито'
  const defaults={account:'',counter:'',ads:[] as string[],number:'',ready:false,active:false,site:true}
  const key='fixly-source-settings-'+id
  const [settings,setSettings]=useState<typeof defaults>(()=>{try{return {...defaults,...JSON.parse(sessionStorage.getItem(key)||'{}')}}catch{return defaults}})
  const [step,setStep]=useState(settings.active?2:settings.ready?1:0)
  const [test,setTest]=useState('')
  const [outcome,setOutcome]=useState('ok')
  const [search,setSearch]=useState('')
  const [city,setCity]=useState('')
  const [transfer,setTransfer]=useState('')
  function adOwner(adId:string){
    const owner=flows.find(f=>{
      if(f.source!=='Авито'||f.id===id||f.status==='archive')return false
      const other=JSON.parse(sessionStorage.getItem('fixly-source-settings-'+f.id)||'{}')
      return other.account===settings.account&&other.ads?.includes(adId)
    })
    if(owner)return {index:owner.id,name:owner.name}
    const released=sessionStorage.getItem('fixly-preview-ad-released-'+settings.account)
    if(adId==='603'&&!released&&!settings.ads.includes(adId))return {index:'',name:'Ремонт в Москве'}
  }
  function takeAd(){
    const owner=adOwner(transfer)
    if(owner?.index){
      const otherKey='fixly-source-settings-'+owner.index
      const other=JSON.parse(sessionStorage.getItem(otherKey)||'{}')
      sessionStorage.setItem(otherKey,JSON.stringify({...other,ads:other.ads.filter((a:string)=>a!==transfer)}))
    }
    if(transfer==='603')sessionStorage.setItem('fixly-preview-ad-released-'+settings.account,'1')
    edit({ads:[...new Set([...settings.ads,transfer])]})
    setTransfer('')
  }
  const [login,setLogin]=useState(false)
  const knownProfiles: string[]=JSON.parse(sessionStorage.getItem('fixly-preview-avito-profiles')||'[]')
  const [profile,setProfile]=useState('Рабочий аккаунт')
  const [counter,setCounter]=useState(settings.counter || counters[0])
  useEffect(()=>{sessionStorage.setItem(key,JSON.stringify(settings))},[key,settings])
  function edit(changes:Partial<typeof defaults>){setSettings({...settings,...changes,ready:false,active:false});setTest('');if(flow.status==='active')onStatus(false)}
  const steps=['Подключение источника','Проверка и запуск','Дополнительные опции']
  const Icons=[Cable,Activity,Layers]
  const titles=avito?['Объявления и звонки','Проверка обращений',steps[2]]:[settings.site?'Яндекс Метрика':'Номер для обращений','Проверка подключения',steps[2]]
  const account= settings.account
  const number= settings.number==='Свой номер'?'+7 (495) 120-45-68':'+7 (495) 790-15-62'
  const hasChannel=avito?Boolean(account&&settings.number):settings.site?Boolean(settings.counter):Boolean(settings.number)
  return <><div className="cp-meta"><span className="cp-pill">{flowListTabs[getFlowListTab(flow)].statusLabel}</span>{flow.project && <span>{flow.project}</span>}<span>{flow.offer}</span>{flow.scenario && <span>{flow.scenario}</span>}<span>·</span><span>{flow.source}</span></div>
    <div className="cp-layout"><Card className="cp-nav"><h2>Настройка потока</h2>{steps.map((title,i)=>{const Icon=Icons[i];return <button key={title} aria-current={step===i?'step':undefined} disabled={i===1&&!settings.ready||i===2&&!settings.active} onClick={()=>setStep(i)}><Icon size={18}/><span><b>{title}</b><small>{i===0?(settings.ready?'Настроено':'Основные данные'):i===1?(settings.active?'Проверено':'Перед запуском'):'По желанию'}</small></span><ChevronRight size={15}/></button>})}</Card>
    <Card className="cp-panel"><div className="cp-heading"><span className="cp-icon">{step===0?<Cable/>:step===1?<Activity/>:<Layers/>}</span><div><small>{step===2?'После запуска':flow.source}</small><h2>{titles[step]}</h2></div></div>
    {step===0 && <>{!avito&&<Field title="Куда ведёт реклама"><NativeSelect value={settings.site?'site':'card'} onChange={e=>edit({site:e.target.value==='site'})}><option value="site">На сайт со счётчиком Метрики</option><option value="card">На карточку или объявление без сайта</option></NativeSelect></Field>}
    {(settings.site||avito)&&<><p>{avito?'Выберите профиль, из которого будут приходить чаты. Один профиль можно использовать в нескольких потоках.':'Fixly передаст в ваш счётчик звонки и подтверждённые заявки. Так вы увидите, какая реклама приводит клиентов.'}</p>
    {!account ? <div className="cp-box"><h3>{avito?'Аккаунт Авито':'Аккаунт Яндекса'}</h3><p>{avito?'Авито подключит профиль, открытый в вашем браузере. Проверьте его перед входом.':'Понадобится доступ на редактирование счётчика, чтобы создавать цели и передавать обращения.'}</p>{avito&&knownProfiles.map(name=><Button key={name} variant="secondary" onClick={()=>edit({account:name})}>Использовать профиль «{name}»</Button>)}{!login?<Button onClick={()=>setLogin(true)}>Войти через {avito?'Авито':'Яндекс'}</Button>:<><Field title="Профиль для подключения"><NativeSelect value={profile} onChange={e=>setProfile(e.target.value)}><option>Рабочий аккаунт</option><option>{avito?'Другой профиль':'Аккаунт без счётчиков'}</option></NativeSelect></Field><Button onClick={()=>{edit({account:profile});if(avito)sessionStorage.setItem('fixly-preview-avito-profiles',JSON.stringify([...new Set([...knownProfiles,profile])]));setLogin(false)}}>Разрешить доступ</Button></>}</div>:<div className="cp-row"><CircleCheck size={18}/><b>{account}</b><Button variant="link" onClick={()=>{edit({account:'',ads:[],counter:''});setTransfer('')}}>Сменить аккаунт</Button></div>}
    </>}
    {account&&settings.site&&!avito&&(settings.counter?<div className="cp-box"><h3>Метрика подключена</h3><p>{settings.counter} · Созданы цели «Звонок» и «Квал лид».</p><Button variant="link" onClick={()=>edit({counter:''})}>Сменить счётчик</Button><Button variant="link" onClick={()=>edit({account:'',counter:''})}>Отключить</Button></div>:account==='Аккаунт без счётчиков'?<p>В этом аккаунте нет счётчиков. Войдите в другой аккаунт или создайте счётчик для сайта в Метрике.</p>:<div className="cp-box"><Field title="Счётчик вашего сайта"><NativeSelect value={counter} onChange={e=>setCounter(e.target.value)}>{counters.map(c=><option key={c}>{c}</option>)}<option disabled>Партнёрский сайт · только просмотр</option></NativeSelect></Field><p>Рабочий аккаунт может редактировать выбранный счётчик. Для счётчиков с доступом на просмотр создать цели нельзя.</p><Button onClick={()=>edit({counter})}>Подключить счётчик</Button></div>)}
    {avito&&account&&<div className="cp-box"><h3>Объявления для чатов</h3><div className="cp-row"><Input aria-label="Поиск объявлений" placeholder="Название, адрес или ID" value={search} onChange={e=>setSearch(e.target.value)}/><NativeSelect aria-label="Город" value={city} onChange={e=>setCity(e.target.value)}><option value="">Все города</option><option>Москва</option><option>Казань</option></NativeSelect></div>
    {ads.filter(a=>(!city||city===a.city)&&Object.values(a).join(' ').toLowerCase().includes(search.toLowerCase())).map(a=><div key={a.id} className="cp-ad"><label><input type="checkbox" disabled={Boolean(adOwner(a.id))} checked={settings.ads.includes(a.id)} onChange={e=>edit({ads:e.target.checked?[...settings.ads,a.id]:settings.ads.filter(x=>x!==a.id)})}/><span><b>{a.title}</b><small>{a.city}, {a.address} · № {a.id}</small></span></label>{Boolean(adOwner(a.id))&&<Button variant="link" onClick={()=>setTransfer(a.id)}>Занято: {adOwner(a.id)?.name} · перенести</Button>}</div>)}
    {transfer&&<div><p>Чаты по объявлению «{ads.find(a=>a.id===transfer)?.title}» перестанут приходить в поток «{adOwner(transfer)?.name}».</p><Button onClick={takeAd}>Подтвердить перенос</Button><Button variant="ghost" onClick={()=>setTransfer('')}>Отмена</Button></div>}
    <p>{settings.ads.length===3?'Выбраны все объявления. Новые будут добавляться автоматически.':settings.ads.length?'Новые чаты будут приходить только по выбранным объявлениям.':'Без выбранных объявлений будут поступать только звонки.'}</p></div>}
    {(avito&&account||!avito&&!settings.site)&&<div className="cp-box"><Field title="Номер для звонков"><NativeSelect value={settings.number} onChange={e=>edit({number:e.target.value})}><option value="">Выберите номер</option><option>Номер Fixly</option><option>Свой номер</option></NativeSelect></Field>{settings.number&&<p>Укажите <b>{number}</b> в объявлениях. По нему звонки попадут в этот поток.</p>}</div>}
    {hasChannel&&<div className="cp-actions"><Button onClick={()=>{const next={...settings,ready:true};sessionStorage.setItem(key,JSON.stringify(next));setSettings(next);setStep(1)}}>Перейти к проверке <ChevronRight size={16}/></Button></div>}</>}
    {step===1&&<><p>{avito||!settings.site?'Проверьте, что звонок по номеру объявления попадёт в этот поток.':'Проверим, что счётчик доступен и в него можно передать цели.'}</p><div className="cp-box"><h3>{avito||!settings.site?number:settings.counter}</h3><p>{avito?'Объявлений для чатов: '+settings.ads.length:settings.site?'Цели для проверки: звонок и подтверждённая заявка.':'Номер закреплён за потоком.'}</p><details><summary>Сценарий демонстрации</summary><Field title="Результат пробной проверки"><NativeSelect value={outcome} onChange={e=>{setOutcome(e.target.value);setTest('')}}><option value="ok">Успешное подключение</option><option value="fail">Нет связи с источником</option></NativeSelect></Field></details><Button variant="secondary" onClick={()=>setTest(outcome==='fail'?'error':'success')}>{test==='error'?'Повторить проверку':'Проверить подключение'}</Button>
    <p role="status">{test==='error'?'Нет связи. Проверьте выбранный аккаунт или номер и повторите проверку.':test==='success'||settings.active?'Проверка пройдена. Источник готов к работе.':''}</p></div><Button disabled={test!=='success'&&!settings.active} onClick={()=>{setSettings({...settings,active:true});onStatus(true,avito?'Авито и номер для звонков':settings.site?'Яндекс Метрика':'Номер для звонков');setStep(2)}}>{settings.active?'К дополнительным опциям':'Запустить поток'}</Button></>}
    {step===2&&<><div className="cp-success"><Check size={18}/> Поток запущен. Инструменты ниже можно подключить позже.</div><ConnectionExtras storageKey={key+'-extras'} site={!avito&&settings.site} supportsSnippet={supportsFlowSnippet(flow.source)}/></>}
    </Card></div></>
}
