"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { bi } from "@/lib/bilingual"
import { Checkbox } from "@/components/ui/checkbox"
import { formatMoney } from "@/utils/common"
import { getWalletIconUrl } from "@/utils/walletIcons"
// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper()
const walletTypeLabels = {
    cash: "Tiền mặt",
    bank: "Ngân hàng",
    credit_card: "Thẻ tín dụng",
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

export function createWalletColumns({ selectedIds, onToggleSelected, onToggleAll, onEdit, onDelete }) {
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
                        aria-label="Chọn tất cả ví"
                        checked={checked}
                        onCheckedChange={(value) => onToggleAll(value === true)}
                    />
                )
            },
            cell: ({ row }) => (
                <Checkbox
                    aria-label={`Chọn ví ${row.original.name} (mã ${row.original.id})`}
                    checked={selectedIdSet.has(String(row.original.id))}
                    onCheckedChange={(value) => onToggleSelected(row.original.id, value === true)}
                />
            ),
        }),
        columnHelper.accessor("name", {
            header: sortableHeader(bi("Tên", "Name")),
            enableSorting: true,
            enableHiding: true,
            meta: { label: bi("Tên", "Name") },
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("wallet_type", {
            header: sortableHeader(bi("Loại ví", "Wallet type")),
            enableSorting: true,
            enableHiding: true,
            meta: { label: bi("Loại ví", "Wallet type") },
            cell: ({ getValue }) => walletTypeLabels[getValue()] ?? getValue(),
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("initial_amount", {
            header: sortableHeader(bi("Số dư ban đầu", "Opening balance")),
            enableSorting: true,
            enableHiding: true,
            meta: { label: bi("Số dư ban đầu", "Opening balance") },
            cell: ({ getValue }) => {
                const amount = getValue()
                return amount == null ? "Không xác định" : <span className="money-value">{formatMoney(amount)} đ</span>
            },
            sortFn: "basic",
        }),
        columnHelper.accessor("current_balance", {
            header: sortableHeader(bi("Số dư hiện tại", "Current balance")),
            enableSorting: true,
            enableHiding: true,
            meta: { label: bi("Số dư hiện tại", "Current balance") },
            cell: ({ getValue }) => {
                const amount = getValue()
                return amount == null ? "Không xác định" : <span className="money-value">{formatMoney(amount)} đ</span>
            },
            sortFn: "basic",
        }),
        columnHelper.accessor("include_in_total", {
            header: sortableHeader(bi("Tính vào tổng", "Include in total")),
            enableSorting: true,
            enableHiding: true,
            meta: { label: bi("Tính vào tổng", "Include in total") },
            cell: ({ getValue }) => Number(getValue()) === 1 ? "Có" : "Không",
            sortFn: "basic",
        }),
        columnHelper.accessor("icon", {
            header: sortableHeader(bi("Ảnh đại diện", "Icon")),
            enableSorting: true,
            enableHiding: true,
            meta: { label: bi("Ảnh đại diện", "Icon") },
            cell: ({ getValue }) => {
                const iconName = getValue()
                const iconSrc = getWalletIconUrl(iconName)

                return iconSrc
                    ? <img src={iconSrc} alt={String(iconName)} className="size-8 object-contain" />
                    : iconName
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
                        aria-label={`Sửa ví ${row.original.name} (mã ${row.original.id})`}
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
                        aria-label={`Xóa nhanh ví ${row.original.name} (mã ${row.original.id})`}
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
