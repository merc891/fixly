import { FixlyIcon } from '@/components/fixly-icon'
import { PercentBadge } from '@/components/ui/percent-badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { refusalReasonKeys, refusalReasons, type RefusalReason } from '@/features/contact-center/refusal-reasons'

import { formatNumber, percent, splitToTotal } from './dashboard-data'

const demoWeights = {
  spam: 58,
  duplicate: 9,
  unreachable: 14,
  geography: 5,
  reconsidered: 11,
  otherProvider: 3,
} satisfies Record<RefusalReason, number>

export function RefusalSummary({ count, leads, today, moderation }: { count: number; leads: number; today: boolean; moderation: boolean }) {
  const weights = refusalReasonKeys.map((reason) => demoWeights[reason])
  const minimum = Number(today && count >= refusalReasonKeys.length)
  const amounts = splitToTotal(weights, count - minimum * refusalReasonKeys.length)
  const reasons = refusalReasonKeys.map((reason, index) => ({ reason, amount: amounts[index] + minimum }))
    .sort((a, b) => a.amount - b.amount)
  const segmentCount = 48
  let cumulative = 0
  const segments = count ? reasons.flatMap(({ reason, amount }) => {
    const start = Math.round(cumulative * segmentCount / count)
    cumulative += amount
    const end = Math.round(cumulative * segmentCount / count)
    return Array.from({ length: end - start }, () => reason)
  }) : []
  const shares = reasons.map(({ amount }) => count ? amount / count * 100 : 0)
  const displayedShares = shares.map(Math.floor)
  const remainders = shares.map((value, index) => ({ index, fraction: value - displayedShares[index] })).sort((a, b) => b.fraction - a.fraction)
  const residue = count ? 100 - displayedShares.reduce((sum, value) => sum + value, 0) : 0
  remainders.slice(0, residue).forEach(({ index }) => { displayedShares[index]++ })

  return (
    <section className="dashboard-refusals" aria-labelledby="dashboard-refusal-title">
      <header className="dashboard-stat-heading">
        <h2 id="dashboard-refusal-title">Причины отказов в КЦ</h2>
        <Tooltip>
          <TooltipTrigger delay={0} render={<Button size="icon-xs" variant="ghost" />} aria-label="Что означают причины отказов"><FixlyIcon name="help" /></TooltipTrigger>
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
            {refusalReasonKeys.map((reason) => <Skeleton className="dashboard-analytics-placeholder" aria-hidden="true" key={reason} />)}
          </div>
        ) : count ? (
          <ul className="dashboard-refusal-list">
            {reasons.map(({ reason, amount }, index) => (
              <li key={reason}>
                <i data-reason={reason} aria-hidden="true" />
                <span>{refusalReasons[reason]}</span>
                <span className="dashboard-refusal-values"><PercentBadge>{displayedShares[index]}%</PercentBadge><b>{formatNumber(amount)}</b></span>
              </li>
            ))}
          </ul>
        ) : <p className="empty-state-message grid flex-1 place-items-center">Отказов за период нет</p>}
      </Card>
    </section>
  )
}
