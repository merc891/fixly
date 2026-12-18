import { useContentTransition } from '@/lib/use-content-transition'
import { useDemoSearch } from '@/lib/use-demo-search'
import { useState, type ReactNode } from 'react'

import { Chevron, FixlyIcon } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { SearchSpinner } from '@/components/ui/spinner'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHeader } from '@/components/ui/table'
import { rubles } from '@/features/dashboard/dashboard-data'
import { geographyFor, groupNames } from './offer-geography-data'

type City = ReturnType<typeof geographyFor>[number]
const cityRateLabel = 'Цена в городе'
const suburbRateLabel = 'Цена в пригороде'

function downloadDirectory(cities: City[]) {
  const rows = [['Город', 'Группа', 'Граница выезда', 'Приём заявок', 'Ставка города, ₽', 'Зона', 'Ставка за лид, ₽']]
  for (const city of cities) {
    for (const zone of city.zones.length ? city.zones : [{ name: 'Весь город', rate: city.rate }]) {
      rows.push([city.name, groupNames[city.group], city.border, city.pausedSince ? 'На паузе' : 'Открыт', String(city.rate), zone.name, String(zone.rate)])
    }
  }
  const csv = rows.map(row => row.join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'География оффера.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function GeographyTable({ children }: { children: ReactNode }) {
  return (
    <Table aria-label="Города и ставки" rowStyle="cards" mobileLayout="cards" className="offer-geo-table">
      <colgroup><col className="w-2/5" /><col /><col /></colgroup>
      <TableHeader>
        <TableRow className="border-0 hover:bg-transparent">
          <TableHead scope="col">Город</TableHead>
          <TableHead scope="col">{cityRateLabel}</TableHead>
          <TableHead scope="col">{suburbRateLabel}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody role="rowgroup">{children}</TableBody>
    </Table>
  )
}

export function OfferGeographyEmpty({ isSearching = false }: { isSearching?: boolean }) {
  return (
    <div className="relative grid gap-(--space-16)">
      <div className="[mask-image:var(--placeholder-fade)]" aria-hidden="true">
        <GeographyTable>
          {[0, 1, 2].map(row => (
            <TableRow key={row} role="row">
              <TableRowHeader role="rowheader"><Skeleton className="h-(--placeholder-line-compact) w-4/5" /></TableRowHeader>
              <TableCell role="cell" mobileLabel={cityRateLabel}><Skeleton className="h-(--placeholder-line-compact) w-1/2" /></TableCell>
              <TableCell role="cell" mobileLabel={suburbRateLabel}><Skeleton className="h-(--placeholder-line-compact) w-1/2" /></TableCell>
            </TableRow>
          ))}
        </GeographyTable>
      </div>
      {isSearching && <SearchSpinner />}
      {!isSearching && <p className="empty-state-message" role="status">По выбранным фильтрам города не найдены</p>}
    </div>
  )
}

export function OfferGeography({ cities }: { cities: City[] }) {
  const [group, setGroup] = useState(-1)
  const { query, setQuery, isSearching } = useDemoSearch()
  const search = query.trim().toLowerCase()
  const visible = cities
    .filter(city => (group === -1 || city.group === group) && city.name.toLowerCase().includes(search))
    .sort((a, b) => a.group - b.group)
  const results = useContentTransition<HTMLDivElement>(isSearching ? null : JSON.stringify(visible.map(city => city.name)))

  const groupMenu = (
    <DropdownMenuContent align="end" sideOffset={8} className="menu-surface w-[min(16rem,var(--available-width))] min-w-0">
      <DropdownMenuRadioGroup aria-label="Группы городов" value={String(group)} onValueChange={value => setGroup(Number(value))}>
        {['Все города', ...groupNames].map((name, i) => {
          const groupIndex = i - 1
          const count = i === 0 ? cities.length : cities.filter(city => city.group === groupIndex).length
          return (
            <DropdownMenuRadioItem key={name} value={String(groupIndex)} label={name} closeOnClick>
              <span className="min-w-0 truncate">{name} · {count}</span>
            </DropdownMenuRadioItem>
          )
        })}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  )

  return (
    <div className="offer-geo">
      <div className="offer-geo-toolbar fields-on-muted mobile-sticky-filters">
        <Input variant="search" aria-label="Поиск по городам" placeholder="Город" value={query} onValueChange={setQuery} />
        <div className="offer-geo-tools">
          <div className="filters-wide">
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" className="dropdown-select-trigger" />}
                aria-label={`Группа городов: ${groupNames[group] ?? 'Все города'}`}>
                <span className="whitespace-nowrap">{groupNames[group] ?? 'Все города'}</span>
                <Chevron direction="down" data-menu-chevron="" />
              </DropdownMenuTrigger>
              {groupMenu}
            </DropdownMenu>
          </div>
          <IconButton type="button" variant="white" aria-label="Скачать географию" title="Скачать географию" onClick={() => downloadDirectory(cities)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" /></svg>
          </IconButton>
          <div className="filters-compact">
            <DropdownMenu>
              <DropdownMenuTrigger render={<IconButton variant="white" className="adaptive-filter-icon" />}
                aria-label="Фильтры городов" title="Фильтры городов" data-filtered={group !== -1 || undefined}>
                <FixlyIcon name="filter" size="large" />
              </DropdownMenuTrigger>
              {groupMenu}
            </DropdownMenu>
          </div>
        </div>
      </div>
      <div ref={results} aria-busy={isSearching || undefined}>
        {!isSearching && visible.length > 0 ? (
          <GeographyTable>
            {visible.map(city => {
              const suburb = city.zones.find(zone => zone.name === 'Пригород')
              return (
                <TableRow key={city.name} role="row">
                  <TableRowHeader role="rowheader">
                    <span className="min-w-0">
                      {city.name}
                      {city.pausedSince && <small className="block [font:var(--type-12)] text-muted-foreground">На паузе</small>}
                    </span>
                  </TableRowHeader>
                  <TableCell className="text-end" role="cell" mobileLabel={cityRateLabel}>{rubles(city.rate)}</TableCell>
                  <TableCell className="text-end" role="cell" mobileLabel={suburbRateLabel}>{suburb ? rubles(suburb.rate) : <span aria-label="Ставка не указана">—</span>}</TableCell>
                </TableRow>
              )
            })}
          </GeographyTable>
        ) : <OfferGeographyEmpty isSearching={isSearching} />}
      </div>
    </div>
  )
}
