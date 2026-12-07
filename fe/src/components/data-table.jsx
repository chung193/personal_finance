"use client"

import { useTable } from "@tanstack/react-table"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { bi } from "@/lib/bilingual"
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown, ChevronRight, Columns3 } from "lucide-react"

import { features } from "../features/wallet/data-table-features"


export function DataTable({
    columns,
    data,
    grouping,
    groupLabel,
    showAllRows = false,
    initialColumnVisibility = {},
}) {
    const table = useTable({
        features,
        data,
        columns,
        initialState: {
            ...(Object.keys(initialColumnVisibility).length
                ? {
                    columnVisibility: initialColumnVisibility,
                }
                : {}),
            ...(grouping?.length
                ? {
                    grouping,
                    expanded: true,
                }
                : {}),
            ...(showAllRows
                ? {
                    pagination: {
                        pageIndex: 0,
                        pageSize: Infinity,
                    },
                }
                : {}),
        },
        ...(grouping?.length
            ? {
                groupedColumnMode: false,
            }
            : {}),
    })

    return (
        <div>
            <div className="mb-3 flex justify-end">
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <Button
                                type="button"
                                variant="outline"
                                className="rounded border-border bg-background text-foreground hover:border-ring hover:bg-muted"
                            />
                        }
                    >
                        <Columns3 aria-hidden="true" />
                        {bi("Cột hiển thị", "Visible columns")}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded">
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>{bi("Chọn cột", "Select columns")}</DropdownMenuLabel>
                            {table.getAllLeafColumns().filter((column) => column.getCanHide()).map((column) => (
                                <DropdownMenuCheckboxItem
                                    key={column.id}
                                    checked={column.getIsVisible()}
                                    onCheckedChange={(visible) => column.toggleVisibility(visible)}
                                >
                                    {column.columnDef.meta?.label ?? column.id}
                                </DropdownMenuCheckboxItem>
                            ))}
                        </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <div className="space-y-3 md:hidden">
                {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => {
                        if (row.getIsGrouped()) {
                            const groupValue = row.groupingValue
                            return (
                                <div
                                    key={row.id}
                                    className="flex items-center justify-between rounded-lg border border-border bg-muted/60 px-3 py-2 text-sm font-semibold"
                                >
                                    <span>{groupLabel?.(groupValue) ?? String(groupValue)}</span>
                                    <span className="text-xs font-normal text-muted-foreground">
                                        {row.subRows.length} giao dịch
                                    </span>
                                </div>
                            )
                        }

                        const cells = row.getVisibleCells()
                        const selectionCell = cells.find((cell) => cell.column.id === "select")
                        const actionCell = cells.find((cell) => cell.column.id === "actions")
                        const dataCells = cells.filter((cell) => !["select", "actions"].includes(cell.column.id))
                        const titleCell = dataCells.find((cell) => ["name", "note"].includes(cell.column.id))
                            ?? dataCells[0]
                        const prominentCell = dataCells.find((cell) => ["current_balance", "amount"].includes(cell.column.id))
                        const detailCells = dataCells.filter((cell) => cell !== titleCell && cell !== prominentCell)

                        return (
                            <article
                                key={row.id}
                                className="min-w-0 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-sm"
                                data-state={row.getIsSelected() && "selected"}
                            >
                                <div className="flex min-w-0 items-start gap-2">
                                    {selectionCell && (
                                        <div className="pt-0.5">
                                            <table.FlexRender cell={selectionCell} />
                                        </div>
                                    )}
                                    <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
                                        {titleCell && (
                                            <div className="min-w-0 break-words font-medium">
                                                <table.FlexRender cell={titleCell} />
                                            </div>
                                        )}
                                        {prominentCell && (
                                            <div className="shrink-0 text-right text-sm tabular-nums">
                                                <span className="sr-only">
                                                    {prominentCell.column.columnDef.meta?.label ?? prominentCell.column.id}:{" "}
                                                </span>
                                                <table.FlexRender cell={prominentCell} />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {detailCells.length > 0 && (
                                    <dl className="mt-3 grid min-w-0 grid-cols-2 gap-x-3 gap-y-2 border-t border-border pt-3 text-sm">
                                        {detailCells.map((cell) => (
                                            <div key={cell.id} className="min-w-0">
                                                <dt className="text-xs text-muted-foreground">
                                                    {cell.column.columnDef.meta?.label ?? cell.column.id}
                                                </dt>
                                                <dd className="mt-0.5 min-w-0 break-words">
                                                    <table.FlexRender cell={cell} />
                                                </dd>
                                            </div>
                                        ))}
                                    </dl>
                                )}

                                {actionCell && (
                                    <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3 [&_button]:min-h-9">
                                        <table.FlexRender cell={actionCell} />
                                    </div>
                                )}
                            </article>
                        )
                    })
                ) : (
                    <div className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
                        Không có kết quả.
                    </div>
                )}
            </div>
            <div className="hidden overflow-hidden rounded-xl border border-border bg-card text-card-foreground md:block">
                <Table>
                    <TableHeader className="bg-muted">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow
                                key={headerGroup.id}
                                className="border-border hover:bg-muted/50"
                            >
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead
                                            key={header.id}
                                            className="font-semibold text-foreground"
                                        >
                                            {header.isPlaceholder ? null : (
                                                <table.FlexRender header={header} />
                                            )}
                                        </TableHead>
                                    )
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => row.getIsGrouped() ? (
                                <TableRow
                                    key={row.id}
                                    className="bg-muted text-foreground hover:bg-muted/80"
                                >
                                    <TableCell
                                        colSpan={table.getVisibleLeafColumns().length}
                                        className="py-2 font-semibold text-foreground"
                                    >
                                        <button
                                            type="button"
                                            className="flex items-center gap-2"
                                            aria-expanded={row.getIsExpanded()}
                                            onClick={row.getToggleExpandedHandler()}
                                        >
                                            {row.getIsExpanded()
                                                ? <ChevronDown aria-hidden="true" className="size-4" />
                                                : <ChevronRight aria-hidden="true" className="size-4" />}
                                            <span>{groupLabel?.(row.groupingValue) ?? String(row.groupingValue)}</span>
                                            <span className="font-normal text-muted-foreground">
                                                ({row.subRows.length} {bi("giao dịch", "transactions")})
                                            </span>
                                        </button>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && "selected"}
                                    className="hover:bg-muted/50 data-[state=selected]:bg-accent"
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            <table.FlexRender cell={cell} />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={table.getVisibleLeafColumns().length} className="h-24 text-center">
                                    Không có kết quả.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
