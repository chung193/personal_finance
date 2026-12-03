"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { formatMoney } from "@/utils/common"
// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper()
const walletTypeLabels = {
    cash: "Tiền mặt",
    bank: "Ngân hàng",
    credit_card: "Thẻ tín dụng",
}
const walletIconUrls = Object.entries(
    import.meta.glob("../../assets/icon/{*.png,*.jpg,*.jpeg,*.webp,*.svg}", {
        eager: true,
        query: "?url",
        import: "default",
    })
).reduce((icons, [path, src]) => {
    const fileName = path.slice(path.lastIndexOf("/") + 1)
    const nameWithoutExtension = fileName.replace(/\.[^.]+$/, "")

    icons[fileName] = src
    icons[nameWithoutExtension] = src
    return icons
}, {})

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
                    aria-label={`Chọn ví ${row.original.name}`}
                    checked={selectedIdSet.has(String(row.original.id))}
                    onCheckedChange={(value) => onToggleSelected(row.original.id, value === true)}
                />
            ),
        }),
        columnHelper.accessor("name", {
            header: sortableHeader("Tên"),
            enableSorting: true,
            enableHiding: true,
            meta: { label: "Tên" },
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("wallet_type", {
            header: sortableHeader("Loại ví"),
            enableSorting: true,
            enableHiding: true,
            meta: { label: "Loại ví" },
            cell: ({ getValue }) => walletTypeLabels[getValue()] ?? getValue(),
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("amount", {
            header: sortableHeader("Số dư ban đầu"),
            enableSorting: true,
            enableHiding: true,
            meta: { label: "Số dư ban đầu" },
            cell: ({ getValue }) => formatMoney(getValue()),
            sortFn: "basic",
        }),
        columnHelper.accessor("include_in_total", {
            header: sortableHeader("Tính vào tổng"),
            enableSorting: true,
            enableHiding: true,
            meta: { label: "Tính vào tổng" },
            cell: ({ getValue }) => Number(getValue()) === 1 ? "Có" : "Không",
            sortFn: "basic",
        }),
        columnHelper.accessor("icon", {
            header: sortableHeader("Ảnh đại diện"),
            enableSorting: true,
            enableHiding: true,
            meta: { label: "Ảnh đại diện" },
            cell: ({ getValue }) => {
                const iconName = getValue()
                const iconSrc = iconName
                    ? walletIconUrls[String(iconName).replace(/\.[^.]+$/, "")] ?? walletIconUrls[iconName]
                    : undefined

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
            header: "Thao tác",
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-950 dark:hover:text-blue-200"
                        aria-label={`Sửa ví ${row.original.name}`}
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
                        aria-label={`Xóa nhanh ví ${row.original.name}`}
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