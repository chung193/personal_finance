"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { Pencil } from "lucide-react"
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

export function createWalletColumns({ selectedIds, onToggleSelected, onToggleAll, onEdit }) {
    const selectedIdSet = new Set(selectedIds.map(String))

    return columnHelper.columns([
        columnHelper.display({
            id: "select",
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
            header: "Tên",
        }),
        columnHelper.accessor("wallet_type", {
            header: "Loại ví",
            cell: ({ getValue }) => walletTypeLabels[getValue()] ?? getValue(),
        }),
        columnHelper.accessor("amount", {
            header: "Số dư ban đầu",
            cell: ({ getValue }) => formatMoney(getValue()),
        }),
        columnHelper.accessor("include_in_total", {
            header: "Tính vào tổng",
            cell: ({ getValue }) => Number(getValue()) === 1 ? "Có" : "Không",
        }),
        columnHelper.accessor("icon", {
            header: "Ảnh đại diện",
            cell: ({ getValue }) => {
                const iconName = getValue()
                const iconSrc = iconName
                    ? walletIconUrls[String(iconName).replace(/\.[^.]+$/, "")] ?? walletIconUrls[iconName]
                    : undefined

                return iconSrc
                    ? <img src={iconSrc} alt={String(iconName)} className="size-8 object-contain" />
                    : iconName
            },
        }),
        columnHelper.display({
            id: "actions",
            header: "Thao tác",
            cell: ({ row }) => (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Sửa ví ${row.original.name}`}
                    onClick={() => onEdit(row.original)}
                >
                    <Pencil aria-hidden="true" />
                    Sửa
                </Button>
            ),
        }),
    ])
}