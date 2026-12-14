import { PercentBadge } from '@/components/ui/percent-badge'
import { rubles } from '@/features/dashboard/dashboard-data'
import { DashboardMetricCard, DashboardMetricCards } from '@/features/dashboard/dashboard-metric-card'

const labels = ['Лиды', 'Конверсии', 'Начислено', 'Охват гео']

export function MetricCardExample() {
  return (
    <div className="@container/preview-main">
      <div className="preview-analytics">
        <DashboardMetricCards label="Карточки показателей" labels={labels}>
          <DashboardMetricCard label={labels[0]} value="94" trend={<PercentBadge tone="positive">+4%</PercentBadge>}
            details={[['Формы', '48'], ['Звонки', '46']]} />
          <DashboardMetricCard label={labels[1]} value="51" details={[['Подтверждено', '40']]} />
          <DashboardMetricCard label={labels[2]} value={rubles(72000)} details={[['В холде', rubles(19800)]]} />
          <DashboardMetricCard label={labels[3]} value="4 из 4" details={[['Городов с лидами', '4']]} />
        </DashboardMetricCards>
      </div>
    </div>
  )
}
