"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, CornerDownRight, Pencil, Trash2 } from "lucide-react"
import { DynamicIcon, iconNames } from "lucide-react/dynamic"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { formatMoney } from "@/utils/common"

const columnHelper = createColumnHelper()

function sortableHeader(label) {
    return ({ column }) => {
        if (!column.getCanSort()) return label

        const sorted = column.getIsSorted()
        const SortIcon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown

        return (
            <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-2"
                aria-label={`Sắp xếp theo ${label}`}
                onClick={column.getToggleSortingHandler()}
            >
                {label}
                <SortIcon aria-hidden="true" />
            </Button>
        )
    }
}

export function createTransactionColumns({
    selectedIds,
    onToggleSelected,
    onToggleAll,
    onEdit,
    onDelete,
}) {
    const selectedIdSet = new Set(selectedIds.map(String))

    return columnHelper.columns([
        columnHelper.display({
            id: "select",
            enableSorting: false,
            enableHiding: false,
            header: ({ table }) => {
                const rows = table.getRowModel().rows
                const selectedCount = rows.filter((row) => selectedIdSet.has(String(row.original.id))).length
                const checked = rows.length > 0 && selectedCount === rows.length
                    ? true
                    : selectedCount > 0
                        ? "indeterminate"
                        : false

                return (
                    <Checkbox
                        aria-label="Chọn tất cả danh mục"
                        checked={checked}
                        onCheckedChange={(value) => onToggleAll(value === true)}
                    />
                )
            },
            cell: ({ row }) => (
                <Checkbox
                    aria-label={`Chọn danh mục ${row.original.name}`}
                    checked={selectedIdSet.has(String(row.original.id))}
                    onCheckedChange={(value) => onToggleSelected(row.original.id, value === true)}
                />
            ),
        }),
        columnHelper.accessor("note", {
            header: sortableHeader("Nội dung"),
            enableSorting: true,
            meta: { label: "Nội dung" },
            cell: ({ row, getValue }) => (
                <div
                    className="flex items-center"
                    style={{ paddingLeft: `${(row.original.depth ?? 0) * 1.25}rem` }}
                >
                    {row.original.depth > 0 && (
                        <CornerDownRight
                            aria-hidden="true"
                            className="mr-2 size-4 shrink-0 text-muted-foreground"
                        />
                    )}
                    <span>{getValue()}</span>
                </div>
            ),
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("amount", {
            header: sortableHeader("Số tiền"),
            enableSorting: true,
            meta: { label: "Số tiền" },
            cell: ({ getValue }) => {
                const amount = getValue()
                return amount ? formatMoney(amount) : "Không xác định"
            },
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("event.name", {
            header: sortableHeader("Sự kiện"),
            enableSorting: true,
            meta: { label: "Sự kiện" },
            cell: ({ getValue }) => {
                const eventName = getValue()
                return eventName ?? "Không xác định"
            },
            sortFn: "basic",
        }),
        columnHelper.accessor("category.name", {
            header: sortableHeader("Danh mục"),
            enableSorting: true,
            meta: { label: "Danh mục" },
            cell: ({ getValue }) => {
                const categoryName = getValue()
                return categoryName ?? "Không xác định"
            },
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("category.type", {
            header: sortableHeader("Loại danh mục"),
            enableSorting: true,
            meta: { label: "Loại danh mục" },
            cell: ({ getValue }) => {
                const categoryType = getValue()
                return categoryType ?? "Không xác định"
            },
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("wallet.name", {
            header: sortableHeader("Ví"),
            enableSorting: true,
            meta: { label: "Ví" },
            cell: ({ getValue }) => {
                const walletName = getValue()
                return walletName ?? "Không xác định"
            },
            sortFn: "alphanumeric",
        }),
        columnHelper.display({
            id: "actions",
            enableSorting: false,
            enableHiding: false,
            header: "Thao tác",
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Sửa giao dịch ${row.original.note}`}
                        onClick={() => onEdit(row.original)}
                    >
                        <Pencil aria-hidden="true" />
                        Sửa
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        aria-label={`Xóa giao dịch ${row.original.note}`}
                        onClick={() => onDelete(row.original)}
                    >
                        <Trash2 aria-hidden="true" />
                        Xóa
                    </Button>
                </div>
            ),
        }),
    ])
}
