import { useState, type MouseEventHandler } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Field, FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Link } from '@/components/ui/link'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHeader } from '@/components/ui/table'
import { Tabs,TabsList,TabsTrigger,TabsContent } from '@/components/ui/tabs'
import { formatNumber } from '@/lib/number-format'
import { sitePath } from '@/lib/site-path'
import { AvitoAds, AvitoLogin } from './avito-setup'
import { accountFlows, adCount, assignedAds, listings, useAvito, type AvitoAccount } from './avito-data'
import type { Flow } from './flows-data'

type Props = {
  initialAccount?: string | null
  flows: Flow[]
  onSave: (flow:Flow) => void
  onCreate: (account:AvitoAccount, trigger:HTMLElement) => void
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}

function AccountStatus({account}: {account:AvitoAccount}) {
  return <Badge variant="outline" className={account.offline ? 'text-destructive' : 'text-(--text-success)'}>
    {account.offline ? 'Не подключён' : 'Активен'}
  </Badge>
}

export function AvitoAccounts(props: Props) {
  const {accounts} = useAvito()
  const [id,setId] = useState(props.initialAccount ?? '')
  const account = accounts.find(item => item.id === id)
  if (account) return <AccountDetails key={id} {...props} account={account} onBack={() => setId('')}/>
  return <div className="flow-detail-stack w-full grid-cols-1">
    {accounts.length ? <div className="rounded-(--radius-panel) bg-muted p-(--space-12)">
      <Table className="avito-table" rowStyle="cards" mobileLayout="cards" aria-label="Аккаунты Авито">
        <TableHeader><TableRow>
          {['Аккаунт','Статус','Баланс','Объявления','Потоки'].map(title => <TableHead key={title} scope="col">{title}</TableHead>)}
        </TableRow></TableHeader>
        <TableBody role="rowgroup">
          {accounts.map(item => <TableRow key={item.id} role="row" className="cursor-pointer" onClick={() => setId(item.id)}>
            <TableRowHeader role="rowheader">
              <button type="button" className="flow-channel-step-title hover:text-primary" onClick={() => setId(item.id)}>{item.name}</button>
              <p className="supporting-text">ID {item.id}</p>
            </TableRowHeader>
            <TableCell role="cell" mobileLabel="Статус"><AccountStatus account={item}/></TableCell>
            <TableCell role="cell" mobileLabel="Баланс">{formatNumber(item.balance)} ₽</TableCell>
            <TableCell role="cell" mobileLabel="Объявления">{item.count}</TableCell>
            <TableCell role="cell" mobileLabel="Потоки">{accountFlows(props.flows,item).length}</TableCell>
          </TableRow>)}
        </TableBody>
      </Table>
    </div> : <p>Подключите профиль Авито, чтобы распределять чаты из объявлений по потокам</p>}
    <div><AvitoLogin onConnected={item => setId(item.id)}/></div>
  </div>
}

function AccountDetails({account, flows, onSave, onNavigate, onCreate, onBack}: Props & {account:AvitoAccount; onBack:()=>void}) {
  const {updateAccount, prepareDemoListings} = useAvito()
  const [editId,setEditId] = useState('')
  const [query,setQuery] = useState('')
  const linked = accountFlows(flows,account)
  const editing = linked.find(flow => flow.id === editId)
  const owners = new Map<string,string>()
  for (const flow of linked) {
    for (const id of assignedAds(flow,account)) owners.set(id,flow.name)
  }
  const ads = listings(account).filter(ad => Object.values(ad).join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="flow-detail-stack w-full grid-cols-1">
    <div className="flow-detail-inline">
      <Button variant="secondary" size="sm" onClick={onBack}>Все аккаунты</Button>
      <h2 className="[font:var(--type-16)] text-heading">{account.name}</h2>
      <AccountStatus account={account}/>
      <span className="supporting-text">ID {account.id} · Баланс {formatNumber(account.balance)} ₽</span>
    </div>
    {account.offline && <div className="webhook-mapping-setting flow-detail-stack">
      <p role="alert">Проверьте тариф и доступ к Авито. Чаты временно недоступны, звонки продолжают поступать на номера потоков</p>
      <div><AvitoLogin account={account} onConnected={() => setEditId('')}/></div>
    </div>}
    <Tabs defaultValue="flows" className="min-w-0">
      <div className="tab-bar-scroll">
        <TabsList variant="line" aria-label="Аккаунт Авито">
          <TabsTrigger value="flows">Потоки</TabsTrigger>
          <TabsTrigger value="ads">Объявления</TabsTrigger>
          <TabsTrigger value="settings">Настройки</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="flows" className="flow-setup-channel-fields">
        {editing && !account.offline ? <div className="flow-detail-stack">
          <h2 className="[font:var(--type-16)] text-heading">{editing.name}</h2>
          <AvitoAds account={account} flow={editing} flows={flows} onBack={() => setEditId('')}
            onSave={entry => {onSave(entry); setEditId('')}}/>
        </div> : <div className="flow-detail-stack">
          {linked.map(flow => <div key={flow.id} className="webhook-mapping-setting flow-detail-inline justify-between">
            <div className="grid gap-(--space-4)">
              <Link href={sitePath(`/preview/flows/${flow.id}`)} onClick={onNavigate}>{flow.name}</Link>
              <p className="supporting-text">{adCount(assignedAds(flow,account).length)} · Автодобавление {flow.connection?.avitoAll ? 'включено' : 'выключено'}</p>
            </div>
            <Button size="sm" variant="white" disabled={account.offline} onClick={() => {prepareDemoListings(account, flow); setEditId(flow.id)}}>Управлять объявлениями</Button>
          </div>)}
          {!linked.length && <p className="text-muted-foreground">К этому аккаунту пока не привязаны потоки</p>}
          <div><Button disabled={account.offline} onClick={event => onCreate(account,event.currentTarget)}>Создать поток на этом аккаунте</Button></div>
        </div>}
      </TabsContent>
      <TabsContent value="ads" className="flow-detail-stack grid-cols-1">
        <Input variant="search" aria-label="Поиск объявлений" placeholder="Название, адрес или ID" value={query} onValueChange={setQuery}/>
        {ads.length ? <div className="rounded-(--radius-panel) bg-muted p-(--space-12)">
          <Table className="avito-table" rowStyle="cards" mobileLayout="cards" aria-label="Объявления Авито">
            <TableHeader><TableRow><TableHead>Объявление</TableHead><TableHead>Адрес</TableHead><TableHead>Поток</TableHead></TableRow></TableHeader>
            <TableBody role="rowgroup">
              {ads.map(ad => <TableRow key={ad.id} role="row">
                <TableRowHeader role="rowheader">{ad.title}<p className="supporting-text">ID {ad.id}</p></TableRowHeader>
                <TableCell role="cell" mobileLabel="Адрес">{ad.city}, {ad.address}</TableCell>
                <TableCell role="cell" mobileLabel="Поток">{owners.get(ad.id) ?? 'Чаты не подключены'}</TableCell>
              </TableRow>)}
            </TableBody>
          </Table>
        </div> : <p>{account.count ? 'Объявлений не найдено' : 'В этом профиле пока нет объявлений'}</p>}
      </TabsContent>
      <TabsContent value="settings" className="flow-detail-stack max-w-2xl">
        <ApiKeys account={account}/>
        <div className="flow-detail-inline">
          <Dialog>
            <DialogTrigger render={<Button variant="secondary"/>}>Открепить аккаунт</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Открепить аккаунт «{account.name}»?</DialogTitle>
                <DialogDescription>Fixly удалит доступ и ключи API, отвяжет объявления от всех потоков. Чаты перестанут поступать. Потоки сохранят свой статус, историю и номера для звонков</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="secondary"/>}>Отмена</DialogClose>
                <Button onClick={() => {updateAccount(account,true); onBack()}}>Открепить</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {!account.offline && <details className="supporting-text">
            <summary>Сценарий демо</summary>
            <div className="flow-detail-inline">
              <Button size="sm" variant="link" onClick={() => updateAccount({...account,count:account.count+1})}>Добавить объявление</Button>
              <Button size="sm" variant="link" onClick={() => updateAccount({...account,offline:true})}>Отозвать доступ Авито</Button>
            </div>
          </details>}
        </div>
      </TabsContent>
    </Tabs>
  </div>
}

function ApiKeys({account}: {account:AvitoAccount}) {
  const {updateAccount} = useAvito()
  const [editing,setEditing] = useState(!account.keys)
  const [error,setError] = useState('')
  const [id,setId] = useState('')
  const [secret,setSecret] = useState('')
  function finish(keys:boolean) {
    updateAccount({...account,keys})
    setSecret('')
    setId('')
    setError('')
    setEditing(!keys)
  }
  return <div className="webhook-mapping-setting flow-detail-stack fields-on-muted avito-api-keys">
    <h4>Свои ключи API · {account.keys ? 'Подключены' : 'Не подключены'}</h4>
    <p className="text-muted-foreground">Ключи нужны для CPA и привязки звонков к объявлениям. Для привязки звонков включите динамический коллтрекинг в самом Авито</p>
    {editing ? <>
      <p>Откройте <a className="text-primary" href="https://www.avito.ru/professionals/api" target="_blank" rel="noreferrer">раздел API Авито</a> в профиле «{account.name}». Скопируйте ключи или запросите их в блоке «Собственная разработка»</p>
      <p className="supporting-text">Для демо используйте Client ID {account.id} и Client secret demo</p>
      <Field><Label htmlFor="avito-client">Client ID</Label><Input id="avito-client" value={id} onValueChange={setId}/></Field>
      <Field><Label htmlFor="avito-secret">Client secret</Label><Input id="avito-secret" type="password" autoComplete="off" value={secret} onValueChange={setSecret}/></Field>
      {error && <FieldError>{error}</FieldError>}
      <div className="flow-detail-inline">
        <Button size="sm" disabled={account.offline} onClick={() => {
          if (id.trim() !== account.id) return setError('Проверьте Client ID выбранного аккаунта')
          if (secret !== 'demo') return setError('Проверьте Client secret')
          finish(true)
        }}>Проверить и сохранить</Button>
        {account.keys && <Button variant="white" size="sm" onClick={() => finish(true)}>Отмена</Button>}
      </div>
    </> : <>
      <p>{account.tracking ? 'Звонки привязываются к объявлениям' : 'Коллтрекинг в Авито пока недоступен'}</p>
      <div className="flow-detail-inline">
        <Button size="sm" disabled={account.offline} onClick={() => setEditing(true)}>Заменить ключи</Button>
        <Dialog>
          <DialogTrigger render={<Button variant="white" size="sm"/>}>Удалить ключи</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Удалить ключи API?</DialogTitle>
              <DialogDescription>Коллтрекинг и CPA отключатся. Объявления и чаты останутся доступны</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="secondary"/>}>Отмена</DialogClose>
              <Button onClick={() => finish(false)}>Удалить</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>}
  </div>
}
