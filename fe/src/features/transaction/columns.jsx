"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpDown, CornerDownRight, Pencil, Trash2, Wallet } from "lucide-react"
import { DynamicIcon } from "@/components/CategoryGlyph"
import { iconNames } from "@/utils/categoryIcons"
import { format, isValid, parseISO } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { bi } from "@/lib/bilingual"
import { Checkbox } from "@/components/ui/checkbox"
import { formatMoney } from "@/utils/common"
import { getWalletIconUrl } from "@/utils/walletIcons"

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
    const categoryTypes = {
        expense: {
            label: bi("Chi phí", "Expense"),
            className: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300",
        },
        income: {
            label: bi("Thu nhập", "Income"),
            className: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300",
        },
    }

    return columnHelper.columns([
        columnHelper.display({
            id: "select",
            enableSorting: false,
            enableHiding: false,
            header: ({ table }) => {
                const rows = table.getRowModel().rows.filter((row) => !row.getIsGrouped())
                const selectedCount = rows.filter((row) => selectedIdSet.has(String(row.original.id))).length
                const checked = rows.length > 0 && selectedCount === rows.length
                    ? true
                    : selectedCount > 0
                        ? "indeterminate"
                        : false

                return (
                    <Checkbox
                        aria-label="Chọn tất cả giao dịch"
                        checked={checked}
                        onCheckedChange={(value) => onToggleAll(value === true)}
                    />
                )
            },
            cell: ({ row }) => (
                <Checkbox
                    aria-label={`Chọn giao dịch ${row.original.note || row.original.id}`}
                    checked={selectedIdSet.has(String(row.original.id))}
                    onCheckedChange={(value) => onToggleSelected(row.original.id, value === true)}
                />
            ),
        }),
        columnHelper.accessor("transaction_code", {
            header: sortableHeader(bi("Mã giao dịch", "Transaction code")),
            enableSorting: true,
            meta: { label: bi("Mã giao dịch", "Transaction code") },
            cell: ({ getValue }) => (
                <span className="font-mono text-xs font-semibold text-primary">{getValue() ?? "Chưa có mã"}</span>
            ),
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("date", {
            header: sortableHeader(bi("Ngày", "Date")),
            enableSorting: true,
            meta: { label: bi("Ngày", "Date") },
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
            header: sortableHeader(bi("Số tiền", "Amount")),
            enableSorting: true,
            meta: { label: bi("Số tiền", "Amount") },
            cell: ({ row, getValue }) => {
                const amount = getValue()
                const transaction = row.original
                const transactionType = transaction.transaction_subtype === "transfer"
                    ? transaction.transfer_direction === "out" ? "expense" : "income"
                    : transaction.category?.type
                const amountClassName = transactionType === "expense"
                    ? "money-expense"
                    : transactionType === "income"
                        ? "money-income"
                        : "money-value"
                const transferSign = transaction.transaction_subtype === "transfer"
                    ? transaction.transfer_direction === "out" ? "-" : "+"
                    : ""

                return amount
                    ? <strong className={amountClassName}>{transferSign}{formatMoney(amount)}</strong>
                    : "Không xác định"
            },
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("balance_after", {
            header: sortableHeader(bi("Số dư sau giao dịch", "Balance after transaction")),
            enableSorting: true,
            meta: { label: bi("Số dư sau giao dịch", "Balance after transaction") },
            cell: ({ row, getValue }) => {
                const balance = getValue()
                if (balance == null) {
                    return <span className="text-muted-foreground">{row.original.balance_after_status ?? "Không xác định"}</span>
                }

                return <span className="money-value">{formatMoney(balance)} đ</span>
            },
            sortFn: "basic",
        }),
        columnHelper.accessor("note", {
            header: sortableHeader(bi("Ghi chú", "Note")),
            enableSorting: true,
            meta: { label: bi("Ghi chú", "Note") },
            cell: ({ getValue }) => {
                const note = getValue()
                return typeof note === "string" && note.trim() ? note : "Không có ghi chú"
            },
            sortFn: "text",
        }),
        columnHelper.accessor("event.name", {
            header: sortableHeader(bi("Sự kiện", "Event")),
            enableSorting: true,
            meta: { label: bi("Sự kiện", "Event") },
            cell: ({ getValue }) => {
                const eventName = getValue()
                return eventName ?? "Không xác định"
            },
            sortFn: "basic",
        }),
        columnHelper.accessor("category.name", {
            header: sortableHeader(bi("Danh mục", "Category")),
            enableSorting: true,
            meta: { label: bi("Danh mục", "Category") },
            cell: ({ row, getValue }) => {
                const categoryName = row.original.transaction_subtype === "transfer"
                    ? "Chuyển tiền"
                    : getValue()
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
            header: sortableHeader(bi("Loại giao dịch", "Transaction type")),
            enableSorting: true,
            meta: { label: bi("Loại giao dịch", "Transaction type") },
            cell: ({ row, getValue }) => {
                if (row.original.transaction_subtype === "transfer") {
                    return (
                        <Badge
                            variant="outline"
                            className="border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-300"
                        >
                            {row.original.transfer_direction === "out" ? "Chuyển đi" : "Chuyển đến"}
                        </Badge>
                    )
                }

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
            header: sortableHeader(bi("Ví", "Wallet")),
            enableSorting: true,
            meta: { label: bi("Ví", "Wallet") },
            cell: ({ row, getValue }) => {
                const transaction = row.original
                const isTransfer = transaction.transaction_subtype === "transfer"
                const sourceWallet = isTransfer && transaction.transfer_direction === "in"
                    ? transaction.related_wallet
                    : transaction.wallet
                const destinationWallet = isTransfer
                    ? transaction.transfer_direction === "in"
                        ? transaction.wallet
                        : transaction.related_wallet
                    : null
                const iconSrc = getWalletIconUrl(sourceWallet?.icon)

                return (
                    <div className="flex items-center gap-2">
                        {iconSrc
                            ? <img src={iconSrc} alt="" className="size-5 shrink-0 object-contain" />
                            : <Wallet aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
                        <span className="flex items-center gap-1">
                            {sourceWallet?.name ?? getValue() ?? "Không xác định"}
                            {isTransfer && (
                                <>
                                    <ArrowRight aria-hidden="true" className="size-3 shrink-0" />
                                    {destinationWallet?.name ?? "Không xác định"}
                                </>
                            )}
                        </span>
                    </div>
                )
            },
            sortFn: "alphanumeric",
        }),
        columnHelper.display({
            id: "actions",
            enableSorting: false,
            enableHiding: false,
            header: bi("Thao tác", "Actions"),
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg border-primary/20 text-primary hover:bg-primary/10 hover:text-primary"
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
