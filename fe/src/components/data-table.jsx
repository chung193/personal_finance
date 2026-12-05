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
                        Cột hiển thị
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded">
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>Chọn cột</DropdownMenuLabel>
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
            <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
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
                                                ({row.subRows.length} giao dịch)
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