"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, CornerDownRight, Pencil, Trash2, Wallet } from "lucide-react"
import { DynamicIcon, iconNames } from "lucide-react/dynamic"
import { format, isValid, parseISO } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { formatMoney } from "@/utils/common"
import { getWalletIconUrl } from "@/utils/walletIcons"

const columnHelper = createColumnHelper()
const categoryTypes = {
    expense: {
        label: "Chi phí",
        className: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300",
    },
    income: {
        label: "Thu nhập",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300",
    },
}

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
                className="-ml-2 rounded"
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
        columnHelper.accessor("date", {
            header: sortableHeader("Ngày"),
            enableSorting: true,
            meta: { label: "Ngày" },
            cell: ({ row, getValue }) => {
                const value = getValue()
                const date = value instanceof Date
                    ? value
                    : typeof value === "string"
                        ? parseISO(value)
                        : null

                return (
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
                        <span>{date && isValid(date) ? format(date, "dd/MM/yyyy") : "Không xác định"}</span>
                    </div>
                )
            },
            sortFn: "alphanumeric",
        }),

        columnHelper.accessor("amount", {
            header: sortableHeader("Số tiền"),
            enableSorting: true,
            meta: { label: "Số tiền" },
            cell: ({ getValue }) => {
                const amount = getValue()
                return amount ? <strong>{formatMoney(amount)}</strong> : "Không xác định"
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
            cell: ({ row, getValue }) => {
                const categoryName = getValue()
                const iconName = row.original.category?.icon

                return (
                    <div className="flex items-center gap-2">
                        {iconNames.includes(iconName) && (
                            <DynamicIcon
                                name={iconName}
                                aria-hidden="true"
                                className="size-4 shrink-0"
                            />
                        )}
                        <span>{categoryName ?? "Không xác định"}</span>
                    </div>
                )
            },
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("category.type", {
            header: sortableHeader("Loại danh mục"),
            enableSorting: true,
            meta: { label: "Loại danh mục" },
            cell: ({ getValue }) => {
                const categoryType = categoryTypes[getValue()]
                return (
                    <Badge
                        variant="outline"
                        className={categoryType?.className}
                    >
                        {categoryType?.label ?? "Không xác định"}
                    </Badge>
                )
            },
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("wallet.name", {
            header: sortableHeader("Ví"),
            enableSorting: true,
            meta: { label: "Ví" },
            cell: ({ row, getValue }) => {
                const walletName = getValue()
                const iconSrc = getWalletIconUrl(row.original.wallet?.icon)

                return (
                    <div className="flex items-center gap-2">
                        {iconSrc
                            ? <img src={iconSrc} alt="" className="size-5 shrink-0 object-contain" />
                            : <Wallet aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
                        <span>{walletName ?? "Không xác định"}</span>
                    </div>
                )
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
                        className="rounded border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-950 dark:hover:text-blue-200"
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
                        className="rounded"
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
