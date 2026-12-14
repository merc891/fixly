import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHeader } from '@/components/ui/table'
import { rubles } from '@/features/dashboard/dashboard-data'

export type OfferPrice = readonly [service: string, company: number, contractor: number]

const companyLabel = 'Компания'
const contractorLabel = 'Частный мастер'

export function OfferPriceTable({ prices }: { prices: readonly OfferPrice[] }) {
  return (
    <Table aria-label="Прайс-лист" rowStyle="cards" mobileLayout="cards">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Услуга</TableHead>
          <TableHead scope="col">{companyLabel}</TableHead>
          <TableHead scope="col">{contractorLabel}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody role="rowgroup">
        {prices.map(([service, company, contractor]) => (
          <TableRow key={service} role="row">
            <TableRowHeader role="rowheader">{service}</TableRowHeader>
            <TableCell className="text-end" role="cell" mobileLabel={companyLabel}>от {rubles(company)}</TableCell>
            <TableCell className="text-end" role="cell" mobileLabel={contractorLabel}>от {rubles(contractor)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
