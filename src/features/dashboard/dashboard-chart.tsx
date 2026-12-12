import { useEffect, useId, useRef, useState } from 'react'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import { formatNumber, percent, sum } from './dashboard-data'

export function DashboardChart({ labels, pointLabels, current, previous, title, currentLabel, previousLabel, format, previousPointLabels, formatAxis, showAverage = true }: {
  labels: string[]
  pointLabels: string[]
  current: number[]
  previous: number[]
  title: string
  currentLabel: string
  previousLabel: string
  format: (value: number) => string
  previousPointLabels?: string[]
  formatAxis?: (value: number) => string
  showAverage?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const id = useId()
  const [{ width, height }, setSize] = useState({ width: 280, height: 220 })
  const [active, setActive] = useState<number>()

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([{ contentRect }]) => setSize({ width: contentRect.width, height: contentRect.height }))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const left = 40
  const right = Math.max(left + 1, width - 8)
  const top = 16
  const bottom = height - 32
  const peak = Math.max(1, ...current, ...previous)
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, peak / 4)))
  const step = ([1, 2, 2.5, 5, 10].find((factor) => factor * magnitude >= peak / 4) ?? 10) * magnitude
  const points = labels.length
  const x = (index: number) => points === 1 ? (left + right) / 2 : left + (right - left) * index / (points - 1)
  const y = (value: number) => bottom - (bottom - top) * value / (step * 4)
  const path = (values: number[]) => values.map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index)},${y(value)}`).join(' ')
  const labelStep = Math.max(1, Math.ceil(48 / ((right - left) / (points - 1))))
  const chart = ref.current
  const previousValue = active === undefined ? undefined : previous[active]
  const anchor = active !== undefined && chart ? {
    contextElement: chart,
    getBoundingClientRect: () => {
      const bounds = chart.getBoundingClientRect()
      const value = Math.max(current[active], previousValue ?? 0)
      return new DOMRect(bounds.left + x(active), bounds.top + y(value), 0, 0)
    },
  } : undefined
  const change = active !== undefined && previousValue ? percent(current[active] - previousValue, previousValue) : undefined

  return (
    <figure className="dashboard-figure" aria-label={title}>
      <figcaption className="dashboard-chart-legend">
        <ul aria-label="Легенда графика" role="list">
          <li data-series="current">{currentLabel}</li>
          {previous.length > 0 && <li data-series="previous">{previousLabel}</li>}
          {showAverage && <li data-series="average">Среднее в день</li>}
        </ul>
      </figcaption>
      <div className="dashboard-chart" ref={ref} onMouseLeave={() => {
        if (!ref.current?.contains(document.activeElement)) setActive(undefined)
      }} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setActive(undefined)
      }}>
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((tick) => {
            const value = tick * step
            return (
              <g key={tick} className="dashboard-chart-grid">
                <line data-baseline={tick === 0} x1={left} x2={right} y1={y(value)} y2={y(value)} />
                <text x="0" y={y(value) + 4}>{formatAxis ? formatAxis(value) : value >= 1000 ? `${(value / 1000).toLocaleString('ru-RU', { useGrouping: 'min2' })}к` : formatNumber(value)}</text>
              </g>
            )
          })}
          <path className="dashboard-chart-fill" d={`${path(current)} L${x(points - 1)},${bottom} L${x(0)},${bottom} Z`} />
          {showAverage && <line className="dashboard-chart-plot" data-series="average" x1={left} x2={right} y1={y(sum(current) / current.length)} y2={y(sum(current) / current.length)} />}
          {previous.length > 0 && <path className="dashboard-chart-plot" data-series="previous" d={path(previous)} />}
          <path className="dashboard-chart-plot" data-series="current" d={path(current)} />
          {active !== undefined && <line className="dashboard-chart-cursor" x1={x(active)} x2={x(active)} y1={top} y2={bottom} />}
          {current.map((value, index) => (
            <circle key={index} className="dashboard-chart-point" cx={x(index)} cy={y(value)} r={active === index ? 5 : 3} />
          ))}
          {points === 1 && previous[0] !== undefined && <circle className="dashboard-chart-point" data-series="previous" cx={x(0)} cy={y(previous[0])} r={active === 0 ? 5 : 3} />}
          {labels.map((label, index) => {
            const last = index === points - 1
            if (!last && (index % labelStep !== 0 || x(points - 1) - x(index) < 48)) return null
            return <text key={index} x={x(index)} y={height - 4} textAnchor={last && points > 1 ? 'end' : 'middle'}>{label}</text>
          })}
        </svg>
        <Tooltip open={active !== undefined} triggerId={active === undefined ? undefined : `${id}-${active}`} disableHoverablePopup>
          <div className="dashboard-chart-targets" style={{ gridTemplateColumns: `repeat(${points}, minmax(0, 1fr))` }}>
            {pointLabels.map((label, index) => (
                <TooltipTrigger type="button" id={`${id}-${index}`} key={index} closeOnClick={false}
                  aria-label={`${label}. ${currentLabel} ${format(current[index])}.${previous[index] === undefined ? '' : ` ${previousLabel} ${format(previous[index])}.`}`}
                  aria-describedby={active === index ? `${id}-tooltip` : undefined}
                  onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)} onClick={() => setActive(index)}
                  onKeyDown={(event) => { if (event.key === 'Escape') setActive(undefined) }} />
            ))}
          </div>
          {active !== undefined && (
            <TooltipContent id={`${id}-tooltip`} className="dashboard-chart-tooltip" anchor={anchor} sideOffset={12}>
              <div>{pointLabels[active]}: {format(current[active])}</div>
              {previousValue !== undefined && <div className="dashboard-chart-tooltip-previous">
                {previousPointLabels?.[active] ?? 'Прошлый период'}: {format(previousValue)}
                {change !== undefined && <span className="dashboard-chart-change" data-negative={change < 0}>{change < 0 ? '−' : '+'}{formatNumber(Math.abs(change))}%</span>}
              </div>}
            </TooltipContent>
          )}
        </Tooltip>
      </div>
    </figure>
  )
}
