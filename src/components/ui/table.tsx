"use client"

import * as React from "react"
import { ArrowDown, ArrowUp } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

type TableProps = React.ComponentProps<"table"> & {
  rowStyle?: "cards"
  mobileLayout?: "cards"
}

function Table({ className, rowStyle, mobileLayout, ...props }: TableProps) {
  return (
    <div
      data-slot="table-container"
      data-mobile-layout={mobileLayout}
      className="relative w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        data-row-style={rowStyle}
        role={mobileLayout === "cards" ? "table" : undefined}
        className={cn("w-full caption-bottom [font:var(--type-14)]", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-12 px-3 text-left align-middle [font:var(--type-12)] text-muted-foreground [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function SortableTableHead({ direction, onSort, children, ...props }: Omit<React.ComponentProps<"th">, "aria-sort" | "scope"> & {
  direction?: 1 | -1
  onSort: (direction: 1 | -1) => void
}) {
  const Arrow = direction === 1 ? ArrowUp : ArrowDown

  return (
    <TableHead {...props} scope="col" aria-sort={direction === undefined ? undefined : direction === 1 ? "ascending" : "descending"}>
      <button type="button" data-slot="table-sort-button" className="flex items-center gap-(--space-4) hover:text-foreground"
        onClick={() => onSort(direction === 1 ? -1 : 1)}>
        {children}
        {direction !== undefined && <Arrow aria-hidden="true" className="size-(--size-12) shrink-0" />}
      </button>
    </TableHead>
  )
}

function TableRowHeader({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-row-header"
      scope="row"
      className={cn("text-start align-middle [font:var(--type-14-semibold)] [overflow-wrap:anywhere]", className)}
      {...props}
    />
  )
}

function TableCell({ className, mobileLabel, children, ...props }: React.ComponentProps<"td"> & { mobileLabel?: string }) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-3 align-middle [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    >
      {mobileLabel && <span data-slot="table-cell-label">{mobileLabel}</span>}
      {children}
    </td>
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 [font:var(--type-12)] text-muted-foreground", className)}
      {...props}
    />
  )
}

type SimpleTableRow = {
  label: string
  values: readonly [React.ReactNode]
  key?: string
}

function SimpleTable({ columns, rows, empty, className, rowStyle, ...props }: Omit<TableProps, "children"> & {
  columns?: readonly [string, string]
  rows: readonly SimpleTableRow[]
  empty?: React.ReactNode
}) {
  return (
    <Table data-variant="simple" {...props} rowStyle={rowStyle} className={cn("table-fixed", className)}>
      <colgroup>
        <col className="w-2/5 sm:w-[calc(var(--size-120)+var(--size-32))]" />
        <col />
      </colgroup>
      {columns && (
        <TableHeader>
          <tr data-slot="table-row">
            {columns.map((column, index) => (
              <TableHead key={column} scope="col" className={cn("h-auto px-0 py-(--space-12) [overflow-wrap:anywhere]", index > 0 && "ps-(--space-12)")}>
                {column}
              </TableHead>
            ))}
          </tr>
        </TableHeader>
      )}
      <TableBody>
        {rows.map(({ label, values: [value], key }, index) => (
          <React.Fragment key={key ?? label}>
            {index > 0 && rowStyle !== "cards" && (
              <tr aria-hidden="true">
                <td colSpan={2} className="p-0"><Separator /></td>
              </tr>
            )}
            <tr data-slot="table-row">
              <th scope="row" className="py-(--space-12) text-start align-top font-normal text-muted-foreground [overflow-wrap:anywhere]">{label}</th>
              <TableCell className="p-0 py-(--space-12) ps-(--space-12) align-top [overflow-wrap:anywhere]">{value}</TableCell>
            </tr>
          </React.Fragment>
        ))}
        {rows.length === 0 && empty && (
          <tr data-slot="table-row"><TableCell colSpan={2} className="px-0 text-muted-foreground">{empty}</TableCell></tr>
        )}
      </TableBody>
    </Table>
  )
}

function KeyValueTable({ rows, ...props }: Omit<TableProps, "children"> & {
  rows: readonly (readonly [label: string, value: React.ReactNode, key?: string])[]
}) {
  return <SimpleTable {...props} data-variant="key-value" rows={rows.map(([label, value, key]) => ({ label, values: [value], key }))} />
}

export {
  Table,
  SimpleTable,
  KeyValueTable,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  SortableTableHead,
  TableRowHeader,
  TableRow,
  TableCell,
  TableCaption,
}
