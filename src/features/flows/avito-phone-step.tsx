import { useState } from 'react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FlowSetupCancelLink } from './webhook-field-mapping'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { phoneLines, withPhoneLines, type Flow } from './flows-data'
import { OwnPhoneSetup } from './own-phone-setup'

export function AvitoPhoneStep({ flow, flows, allowed, onCancel, onBack, onFinish }: {
  flow: Flow
  flows: Flow[]
  allowed: boolean
  onCancel?: () => void
  onBack: () => void
  onFinish: (entry: Flow) => void
}) {
  const existing = phoneLines(flow).find(line => line.method !== 'system')
  const hasAds = Boolean(flow.connection?.avitoAds?.length)
  const withoutCalls = () => onFinish(withPhoneLines(flow, [], false))

  const [confirmSkip, setConfirmSkip] = useState(false)
  const title = 'Подключите телефонию'
  return <>
    {allowed ? <OwnPhoneSetup title={title} flow={flow} flows={flows} edit={existing} allowExisting
      onBack={onBack} onCancel={onCancel} onUnverifiedFinish={() => setConfirmSkip(true)}
      onSave={line => onFinish(withPhoneLines(flow, [line], false))}
      description={existing?.outage
        ? 'Проверьте настройки номера и восстановите связь. Если пропустить этот шаг, номер отвяжется от потока'
        : existing ? 'До успешной проверки звонки продолжат поступать на текущий номер. Если пропустить этот шаг, номер отвяжется от потока'
        : hasAds ? 'Подключите один свой номер для звонков с Авито. Если пропустить этот шаг, будут работать только чаты'
        : 'Подключите один свой номер для звонков с Авито. Без номера и выбранных объявлений обращения поступать не будут'}/>
    : <>
      <h3 className="flow-channel-step-title">{title}</h3>
      <section className="webhook-mapping-setting flow-detail-stack">
        <h4>В аккаунте Авито разрешены только чаты</h4>
        <p className="text-muted-foreground">Чтобы принимать звонки, разрешите их в Авито</p>
        {existing && <p className="supporting-text">После сохранения номер {existing.number} отвяжется от потока</p>}
        {!hasAds && <p className="supporting-text">Объявления не выбраны. Поток сохранится без обращений</p>}
      </section>
      <div className="flow-setup-form-footer"><Separator/><div className="flow-detail-inline">
        <Button variant="secondary" onClick={onBack}>Назад</Button>
        <Button onClick={withoutCalls}>Сохранить настройки</Button>
        {onCancel && <FlowSetupCancelLink onCancel={onCancel}/>}
      </div></div>
    </>}
    <Dialog open={confirmSkip} onOpenChange={setConfirmSkip}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Пропустить настройку телефонии?</DialogTitle>
          <DialogDescription>
            {existing && `Номер ${existing.number} отвяжется от потока. `}
            {hasAds
              ? 'Если пропустить этот шаг, будут работать только чаты Авито.'
              : 'Объявления не выбраны. Если пропустить этот шаг, в поток не будут поступать ни чаты, ни звонки.'}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="secondary" onClick={withoutCalls}>Пропустить</Button>
          <DialogClose render={<Button/>}>Настроить</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>
}
