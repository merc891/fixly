import { useState } from 'react'

import payoutSetupArt from '../../../assets/onboarding/payout-card-lavender-outline-1px.webp'
import { Chevron } from '@/components/fixly-icon'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { rubles } from './dashboard-data'

export { payoutSetupArt }

export const balances = {
  ok: { available: 194900, tomorrow: 35800, held: 77750 },
  moderation: { available: 0, tomorrow: 0, held: 0 },
  zero_payout: { available: 0, tomorrow: 12600, held: 24800 },
}

type Balance = (typeof balances)[keyof typeof balances]

export function BalanceTable({ balance = balances.ok }: { balance?: Balance }) {
  const rows = [
    ['Доступно к выплате', balance.available],
    ['Станет доступно завтра', balance.tomorrow],
    ['В холде до подтверждения', balance.held],
  ] as const

  return (
    <Table aria-label="Разбивка баланса">
      <TableHeader><TableRow><TableHead scope="col">Статус</TableHead><TableHead scope="col" className="text-right">Сумма</TableHead></TableRow></TableHeader>
      <TableBody>
        {rows.map(([label, amount]) => <TableRow key={label}><TableCell>{label}</TableCell><TableCell className="text-right tabular-nums">{rubles(amount)}</TableCell></TableRow>)}
      </TableBody>
    </Table>
  )
}

function BalanceValue({ amount }: { amount: number }) {
  return <div className="dashboard-balance-value"><strong>{rubles(amount)}</strong><span>Доступно к выплате</span></div>
}

function PayoutBalanceCard({ amount, accountTail = '4477' }: { amount: number; accountTail?: string }) {
  const [open, setOpen] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const confirmation = <Alert className="dashboard-payout-message" role="status"><AlertDescription>Выплата подтверждена в демо</AlertDescription></Alert>

  return (
    <>
      <Card className="dashboard-balance">
        <BalanceValue amount={amount} />
        <div className="dashboard-payout-controls">
          {confirmed && <div className="dashboard-payout-status-desktop">{confirmation}</div>}
          <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger render={<Button className="dashboard-payout-action" aria-label="Вывести" />}>
              <span>Вывести</span>
              <small>на счёт •••• {accountTail} <svg viewBox="0 0 18 12" role="img" aria-label="Mastercard"><circle cx="6" cy="6" r="6" fill="#EB001B" /><circle cx="12" cy="6" r="6" fill="#F79E1B" /><path d="M9 .804a6 6 0 0 1 0 10.392 6 6 0 0 1 0-10.392Z" fill="#FF5F00" /></svg>, завтра</small>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Подтвердить выплату {rubles(amount)}?</AlertDialogTitle>
                <AlertDialogDescription>Демонстрационное подтверждение запроса на выплату.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Отмена</AlertDialogCancel>
                <AlertDialogAction onClick={() => { setOpen(false); setConfirmed(true) }}>Подтвердить в демо</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </Card>
      {confirmed && <div className="dashboard-payout-status-mobile">{confirmation}</div>}
    </>
  )
}

export function FinanceTotalCard({ amount, label }: { amount: number; label: string }) {
  return (
    <Card className="dashboard-finance-total">
      <strong>{rubles(amount)}</strong>
      <span className="supporting-text">{label}</span>
    </Card>
  )
}

export function FinancePanel({ state, payoutTail, onPayoutSetup }: { state: keyof typeof balances; payoutTail?: string; onPayoutSetup: (trigger: HTMLElement) => void }) {
  const balance = balances[state]

  return (
    <section className="dashboard-panel dashboard-finance" id="finance" aria-labelledby="dashboard-finance-heading">
      <header className="dashboard-panel-header">
        <Dialog>
          <h2 id="dashboard-finance-heading"><DialogTrigger className="dashboard-panel-link" aria-label="Открыть баланс">Финансы <Chevron /></DialogTrigger></h2>
          <DialogContent showCloseButton={false}>
            <DialogHeader><DialogTitle>Финансы</DialogTitle><DialogDescription>Текущий баланс кабинета</DialogDescription></DialogHeader>
            <BalanceTable balance={balance} />
            <DialogFooter><DialogClose render={<Button variant="secondary" />}>Закрыть</DialogClose></DialogFooter>
          </DialogContent>
        </Dialog>
      </header>
      <div className="dashboard-finance-content">
        {state === 'ok' ? (
          <PayoutBalanceCard amount={balance.available} accountTail={payoutTail} />
        ) : (
          <Card className="dashboard-balance">
            {state === 'moderation' ? (
              <>
                <h3>{payoutTail ? 'Реквизиты сохранены' : 'Укажите реквизиты для выплат'}</h3>
                <img className="dashboard-balance-art" src={payoutSetupArt} alt="" decoding="async" />
                {payoutTail && <span>Счёт •••• {payoutTail}</span>}
                <Button variant="white" onClick={(event) => onPayoutSetup(event.currentTarget)}>{payoutTail ? 'Изменить' : 'Добавить'}</Button>
              </>
            ) : (
              <>
                <BalanceValue amount={balance.available} />
                <div className="dashboard-payout-controls">
                  <Button className="dashboard-payout-action" variant="secondary" disabled><span>Вывод недоступен</span><small>Минимальная сумма — 1000 ₽</small></Button>
                </div>
              </>
            )}
          </Card>
        )}
        <div className="dashboard-finance-totals">
          <FinanceTotalCard amount={balance.tomorrow} label="Завтра станет доступно" />
          <FinanceTotalCard amount={balance.held} label="В холде до подтверждения" />
        </div>
      </div>
    </section>
  )
}
