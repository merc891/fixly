import { useRef, useState } from 'react'

import { buttonVariants } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { DashboardSetupDialog, type SetupProgress } from '@/features/dashboard/dashboard-setup'
import { OfferDirectoryPlaceholder } from '@/features/offers/offer-directory'
import { OfferGeographyEmpty } from '@/features/offers/offer-geography'
import { OfferStatisticsEmpty } from '@/features/offers/offer-statistics'
import { sitePath } from '@/lib/site-path'

export function EmptyStateExamples() {
  const [flowOpen, setFlowOpen] = useState(false)
  const [progress, setProgress] = useState<SetupProgress>({})
  const flowTrigger = useRef<HTMLElement>(null)

  return (
    <div className="grid min-w-0 gap-(--space-32)">
      <section className="grid gap-(--space-12)" aria-labelledby="empty-state-rules">
        <h2 id="empty-state-rules">Правила</h2>
        <ol className="grid list-decimal gap-(--space-8) ps-(--space-20)">
          <li>Начинайте с превью будущего содержимого. Повторяйте сетку, отступы и пропорции рабочих карточек или строк. Для аналитики показывайте реальные нулевые значения и подписи показателей.</li>
          <li>Скрывайте декоративные заглушки от скринридера через <code>aria-hidden</code>. Используйте <code>Skeleton</code>, токен <code>--placeholder-gradient</code> и при необходимости <code>--placeholder-fade</code> для затухания снизу.</li>
          <li>Под превью размещайте сообщение по центру. Используйте Type 14 и цвет <code>--text-caption</code>. Объясняйте, каких данных пока нет или почему поиск ничего не нашёл.</li>
          <li>Если пользователь может добавить данные или вернуться к результатам, предложите одно основное действие под сообщением. Поиск и фильтры оставляйте доступны.</li>
          <li>Показывайте нулевое состояние после получения пустого результата. При загрузке показывайте скелетон, при ошибке сообщайте о сбое и доступном способе продолжить.</li>
        </ol>
      </section>

      <section className="grid min-w-0 gap-(--space-16)">
        <h2>Пустое избранное</h2>
        <div className="preview-column" data-section="offers">
          <Empty className="offer-directory-empty">
            <OfferDirectoryPlaceholder />
            <div className="grid justify-items-center gap-(--space-12)">
              <p className="empty-state-message">Добавьте офферы в избранное</p>
              <a className={buttonVariants()} href={sitePath('/preview/offers')}>Перейти к офферам</a>
            </div>
          </Empty>
        </div>
      </section>

      <section className="grid min-w-0 gap-(--space-16)">
        <h2>География без результатов</h2>
        <div className="preview-analytics">
          <OfferGeographyEmpty />
        </div>
      </section>

      <section className="@container/offer-detail grid min-w-0 gap-(--space-16)">
        <h2>Статистика оффера без потоков</h2>
        <div className="preview-analytics">
          <OfferStatisticsEmpty onCreateFlow={trigger => {
            flowTrigger.current = trigger
            setFlowOpen(true)
          }} />
        </div>
      </section>

      <DashboardSetupDialog action={flowOpen ? 'flow' : null} requestedOffer="other-insects"
        progress={progress} onSave={setProgress} onClose={() => setFlowOpen(false)} finalFocus={flowTrigger} />
    </div>
  )
}
