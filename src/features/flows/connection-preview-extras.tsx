import { useState } from 'react'
import { ChevronDown, ShieldCheck, Send, Inbox, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Field } from './connection-preview'

const tools = [
  {id:'snippet', title:'Защита сайта', info:'Код на сайте помогает отсеивать спам и сохранять источник обращения.', icon:ShieldCheck},
  {id:'hook', title:'Заявки с сайта или CRM', info:'Передавайте заявки из формы прямо оператору Fixly через вебхук.', icon:Inbox},
  {id:'tracking',title:'Номера для посетителей',info:'Подменяйте номер на сайте, чтобы связать звонок с визитом и рекламой.',icon:Phone},
  {id:'postback',title:'Передача статусов',info:'Сообщайте своему трекеру или CRM, когда меняется статус лида. Это называется постбэком.',icon:Send},
] as const
const values=['+7 (900) 000-00-00','Анна','Москва']
type Saved = {snippet?:string;hook?:string[];tracking?:string;postback?:{url:string;status:string}}
export function ConnectionExtras({storageKey,site}:{storageKey:string;site:boolean}){
  const [saved,setSaved]=useState<Saved>(()=>JSON.parse(sessionStorage.getItem(storageKey)||'{}'))
  const [open,setOpen]=useState('')
  const [siteName,setSiteName]=useState(saved.snippet||'')
  const [url,setUrl]=useState(saved.postback?.url||'')
  const [status,setStatus]=useState(saved.postback?.status||'Подтверждён')
  const [sample,setSample]=useState(false)
  const [fields,setFields]=useState(saved.hook||values)
  const [pool,setPool]=useState(saved.tracking||'3 номера')
  const [message,setMessage]=useState('')
  const [checked,setChecked]=useState(false)
  const hookAddress='https://demo.fixly.example/forms/'+storageKey.split('-')[3]
  function save(changes:Partial<Saved>){const data={...saved,...changes};setSaved(data);sessionStorage.setItem(storageKey,JSON.stringify(data));setMessage('Настройки сохранены.');setChecked(false)}
  return <div>{tools.filter(t=>site||t.id==='postback').map(({id,title,info,icon:Icon})=><section className="cp-tool" key={id}><button className="cp-tool-toggle" aria-expanded={open===id} onClick={()=>{setOpen(open===id?'':id);setMessage('');setChecked(false)}}><Icon size={20}/><span><b>{title}</b><small>{saved[id]?'Подключено':'Не подключено'}</small></span><ChevronDown size={16}/></button><p>{info}</p>
  {open===id&&<div className="cp-box">
    {id==='snippet'&&<><h3>Установка JS-сниппета</h3><Field title="Адрес вашего сайта"><Input value={siteName} placeholder="site.ru" onChange={e=>{setSiteName(e.target.value);setChecked(false)}}/></Field><details><summary>Код для специалиста</summary><code>{'<script defer src="https://demo.fixly.example/site/'+storageKey.split('-')[3]+'.js"></script>'}</code></details><p>Передайте код тому, кто ведёт сайт. После установки откройте страницу сайта, чтобы Fixly увидел первый визит.</p><Button disabled={!/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(siteName)} onClick={()=>{if(checked)save({snippet:siteName});else {setChecked(true);setMessage('Ждём первый визит с сайта.')}}}>{checked?'Показать тестовый визит':'Проверить установку'}</Button></>}
    {id==='hook'&&<><Field title="Адрес для отправки формы"><Input readOnly value={hookAddress} onFocus={e=>e.target.select()}/></Field><p>Вставьте адрес в настройки отправки формы, затем заполните форму один раз.</p><Button variant="secondary" onClick={()=>setSample(true)}>Получить пример заявки</Button>{sample&&<><h3>Как оператор увидит заявку</h3>{['Телефон клиента','Имя','Город'].map((label,i)=><Field key={label} title={label}><NativeSelect value={fields[i]} onChange={e=>setFields(fields.map((v,j)=>j===i?e.target.value:v))}>{i>0&&<option value="">Пропустить</option>}{values.map(v=><option key={v}>{v}</option>)}</NativeSelect></Field>)}<p>{fields[0]!==values[0]?'Выберите поле с номером телефона.':[fields[1]||'Новый контакт',fields[0],fields[2]||'Нет города'].join(' · ')}</p><Button disabled={fields[0]!==values[0]} onClick={()=>save({hook:fields})}>Сохранить поля</Button></>}</>}
    {id==='tracking'&&<><p>Для подмены нужен код защиты сайта и несколько номеров. Выберите пул для потока.</p><Field title="Пул номеров"><NativeSelect value={pool} onChange={e=>setPool(e.target.value)}><option>3 номера</option><option>5 номеров</option></NativeSelect></Field>{!saved.snippet&&<p>Сначала установите код в разделе «Защита сайта».</p>}<Button disabled={!saved.snippet} onClick={()=>save({tracking:pool})}>Подключить подмену</Button></>}
    {id==='postback'&&<><Field title="Адрес из вашего трекера"><Input value={url} placeholder="https://tracker.example/status" onChange={e=>{setUrl(e.target.value);setChecked(false);setMessage('')}}/></Field><Field title="Когда отправлять статус"><NativeSelect value={status} onChange={e=>{setStatus(e.target.value);setChecked(false);setMessage('')}}><option>Подтверждён</option><option>Отклонён</option><option>В обработке</option></NativeSelect></Field><p>Пример отправки: заявка № 1042 → {status}.</p><Button disabled={!/^https?:\/\/[^\s/]+\.[^\s/]+/.test(url)} onClick={()=>{if(checked)save({postback:{url,status}});else{setChecked(true);setMessage('Тестовая доставка успешна (демо).')}}}>{checked?'Сохранить постбэк':'Проверить отправку'}</Button></>}
    {saved[id]&&<Button variant="link" onClick={()=>{save(id==='snippet'?{snippet:undefined,tracking:undefined}:{[id]:undefined});setMessage('Отключено.')}}>Отключить</Button>}<span role="status">{message}</span>
  </div>}</section>)}</div>
}
