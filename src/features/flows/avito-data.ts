import { createContext, useContext } from 'react'
import { formatCount } from '@/lib/number-format'
import type { Flow } from './flows-data'

export type AvitoAccount = {
  id: string
  name: string
  balance: number
  count: number
  offline?: boolean
  keys?: boolean
  tracking?: boolean
}

export const listingDemoAccount: AvitoAccount = {id:'624170', name:'Демо · Сервис техники', balance:0, count:6}

export const demoAccounts: AvitoAccount[] = [
  {id:'482915', name:'Мастерская «Ремонт»', balance:12850, count:12},
  {id:'731820', name:'Сервис на дому', balance:3200, count:120, tracking:true},
  {id:'504612', name:'Частный мастер', balance:0, count:0},
  {id:'316842', name:'Ремонт плюс', balance:825, count:6},
]
export const accountStorage = 'fixly-avito-accounts-v1'

function readStored<T>(key: string, fallback: T): T {
  try { return JSON.parse(sessionStorage.getItem(key) ?? 'null') ?? fallback }
  catch { return fallback }
}

export function loadAccounts(): AvitoAccount[] {
  const saved = readStored<AvitoAccount[] | null>(accountStorage, null)
  if (saved) return saved
  const old = readStored<string[]>('fixly-preview-avito-profiles', [])
  return [demoAccounts[0], {...demoAccounts[3], offline:true},
    ...old.map((name,index) => ({id:String(800000+index), name, balance:0, count:3}))]
}

export const AvitoContext = createContext<{
  accounts: AvitoAccount[]
  prepareDemoListings: (account: AvitoAccount, flow: Flow) => void
  updateAccount: (account: AvitoAccount, remove?: boolean) => void
} | null>(null)

export function useAvito() {
  const store = useContext(AvitoContext)
  if (!store) throw new Error('AvitoContext is required')
  return store
}

const cities = ['Москва','Казань','Санкт-Петербург','Новосибирск']
const titles = ['Ремонт стиральных машин','Ремонт холодильников','Ремонт техники на дому','Ремонт посудомоечных машин','Установка кондиционеров']
const streets = ['Лесная','Садовая','Центральная','Полевая','Солнечная','Зелёная']

export function listings(account: AvitoAccount) {
  return Array.from({length:account.count}, (_,i) => ({
    id:account.id.startsWith('8') ? String(601+i) : account.id + String(i+1).padStart(3,'0'),
    title:titles[i % titles.length], city:cities[i % cities.length],
    address:'ул. ' + streets[i % streets.length] + ', ' + (8+i),
  }))
}

export function adCount(n: number) {
  return formatCount(n, ['объявление','объявления','объявлений'])
}

export function accountFlows(flows: Flow[], account: AvitoAccount) {
  return flows.filter(flow => flow.source === 'Авито' && flow.status !== 'archive' &&
    flow.connection?.avitoAccount === account.id)
}

export function assignedAds(flow: Flow, account: AvitoAccount) {
  if (flow.connection?.avitoAccount !== account.id) return []
  if (flow.connection.avitoAll) return listings(account).map(ad => ad.id)
  return flow.connection.avitoAds ?? []
}

// Migrate the original prototype's per-flow selection once, including its phone choice.
export function loadAvitoFlow(flow: Flow, accounts: AvitoAccount[]): Flow {
  if (flow.source !== 'Авито' || flow.connection?.avitoAds) return flow
  const old = readStored<{account?:string; ads?:string[]; number?:string}>('fixly-source-settings-'+flow.id, {})
  const account = accounts.find(item => item.name === old.account)
  const phones = old.number ? [old.number === 'Свой номер' ? '+7 (495) 120-45-68' : '+7 (495) 790-15-62'] : flow.phones
  const avitoAds = account ? old.ads ?? [] : []
  return {...flow, phones,
    phoneTool:old.number === 'Свой номер' ? 'Свой номер' : old.number ? 'Номер системы' : flow.phoneTool,
    connection:{...flow.connection, phoneChecked:flow.connection?.phoneChecked ?? Boolean(phones?.length),
      avitoAccount:account?.id, avitoConnected:Boolean(account && !account.offline), avitoAds,
      avitoAll:Boolean(account && avitoAds.length && avitoAds.length === account.count)}}
}

// Commit both sides of a confirmed transfer in the same flow-list update.
export function saveAvitoSelection(flows: Flow[], entry: Flow, account: AvitoAccount) {
  const claimed = new Set(assignedAds(entry,account))
  return flows.map(flow => {
    if (flow.id === entry.id) return entry
    if (flow.source !== 'Авито' || flow.connection?.avitoAccount !== account.id) return flow
    const previous = assignedAds(flow,account)
    const remaining = previous.filter(id => !claimed.has(id))
    if (remaining.length === previous.length) return flow
    return {...flow, connection:{...flow.connection, avitoAds:remaining, avitoAll:false}}
  })
}
