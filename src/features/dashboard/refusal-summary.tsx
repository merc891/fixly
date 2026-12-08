import { FixlyIcon } from '@/components/fixly-icon'
import { PercentBadge } from '@/components/ui/percent-badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import { formatNumber, percent, splitToTotal } from './dashboard-data'

const reasons = [
  { label: 'Спам', weight: 58 },
  { label: 'Не устроила цена', weight: 25 },
  { label: 'Не устроили условия', weight: 11 },
  { label: 'Не удалось связаться', weight: 4 },
  { label: 'Другая причина', weight: 2 },
]

export function RefusalSummary({ count, leads, today, moderation }: { count: number; leads: number; today: boolean; moderation: boolean }) {
  const weights = reasons.map((reason) => reason.weight)
  const useMinimum = today && count >= reasons.length
  const amounts = useMinimum ? splitToTotal(weights, count - reasons.length).map((value) => value + 1) : splitToTotal(weights, count)
  const segmentCount = 48
  const segments = count ? splitToTotal(amounts, segmentCount).flatMap((total, index) => Array.from({ length: total }, () => index)) : []
  const shares = count ? amounts.map((value) => value / count * 100) : amounts
  const displayedShares = shares.map(Math.floor)
  const remainders = shares.map((value, index) => ({ index, fraction: value - displayedShares[index] })).sort((a, b) => b.fraction - a.fraction)
  const residue = count ? 100 - displayedShares.reduce((sum, value) => sum + value, 0) : 0
  remainders.slice(0, residue).forEach(({ index }) => { displayedShares[index]++ })

  return (
    <section className="dashboard-refusals" aria-labelledby="dashboard-refusal-title">
      <header className="dashboard-stat-heading">
        <h2 id="dashboard-refusal-title">Причины отказов в КЦ</h2>
        <Tooltip>
          <TooltipTrigger render={<Button size="icon-xs" variant="ghost" />} aria-label="Что означают причины отказов"><FixlyIcon name="help" /></TooltipTrigger>
          <TooltipContent>Отказы после получения лидов в колл-центре</TooltipContent>
        </Tooltip>
      </header>
      <Card className="dashboard-refusal-card">
        <div className="dashboard-gauge">
          <svg viewBox="0 0 240 240" aria-hidden="true">
            {Array.from({ length: segmentCount }, (_, index) => (
              <path key={index} data-reason={segments[index]} transform={`rotate(${(index + .5) * 360 / segmentCount} 120 120)`} d="M120 15v19" />
            ))}
          </svg>
          <div className="dashboard-gauge-caption">
            <strong>{formatNumber(count)}</strong>
            <span>Отказов в КЦ</span>
            {!moderation && leads > 0 && <PercentBadge>{percent(count, leads)}%</PercentBadge>}
          </div>
        </div>
        {moderation ? (
          <div className="dashboard-refusal-placeholders">
            <p className="sr-only">Пока нет данных о причинах отказов</p>
            {reasons.map(({ label }) => <Skeleton className="dashboard-analytics-placeholder" aria-hidden="true" key={label} />)}
          </div>
        ) : count ? (
          <ul className="dashboard-refusal-list">
            {reasons.map(({ label }, index) => (
              <li key={label}>
                <i data-reason={index} aria-hidden="true" />
                <span>{label}</span>
                <span className="dashboard-refusal-values"><PercentBadge>{displayedShares[index]}%</PercentBadge><b>{amounts[index]}</b></span>
              </li>
            ))}
          </ul>
        ) : <Empty className="p-0"><EmptyHeader><EmptyTitle className="empty-state-message">Отказов за период нет</EmptyTitle></EmptyHeader></Empty>}
      </Card>
    </section>
  )
}
