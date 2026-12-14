import { Table, TableBody, TableCell, TableRow, TableRowHeader } from '@/components/ui/table'

const values = [
  ['Лиды', '18'],
  ['Конверсии', '12'],
  ['Подтверждено', '8'],
  ['Начислено', '14 400 ₽'],
  ['В холде', '7200 ₽'],
] as const

export function MobileTableExample() {
  return (
    <Table aria-label="Числовые показатели потока" rowStyle="cards" mobileLayout="cards">
      <TableBody role="rowgroup">
        <TableRow role="row">
          <TableRowHeader role="rowheader">Поток 1</TableRowHeader>
          {values.map(([label, value]) => (
            <TableCell key={label} role="cell" mobileLabel={label}>{value}</TableCell>
          ))}
        </TableRow>
      </TableBody>
    </Table>
  )
}
