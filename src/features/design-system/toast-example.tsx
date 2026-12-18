import { Button } from '@/components/ui/button'
import { Toaster, useToast } from '@/components/ui/toast'

function ToastExampleControls() {
  const toast = useToast()

  return (
    <div className="catalog-inline">
      <Button variant="secondary" onClick={() => toast.add({
        id: 'toast-example-result', type: 'success', title: 'Копия создана', description: 'Поток сохранён в незавершённых',
      })}>Показать уведомление</Button>
      <Button variant="secondary" onClick={() => toast.add({
        id: 'toast-example-selection', type: 'selection', title: 'Выбрано: 2', timeout: 0,
        data: {
          closeLabel: 'Снять выбор',
          actions: [
            { label: 'Дублировать', onClick: () => finish('Копии созданы') },
            { label: 'Архивировать', onClick: () => finish('Потоки архивированы') },
          ],
        },
      })}>Показать действия с выбранными</Button>
    </div>
  )

  function finish(title: string) {
    toast.close('toast-example-selection')
    toast.add({ id: 'toast-example-result', type: 'success', title })
  }
}

export function ToastExample() {
  return <Toaster position="center"><ToastExampleControls /></Toaster>
}
