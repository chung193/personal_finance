"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, CornerDownRight, Pencil, Trash2 } from "lucide-react"
import { DynamicIcon } from "@/components/CategoryGlyph"
import { iconNames } from "@/utils/categoryIcons"
import { Button } from "@/components/ui/button"
import { bi } from "@/lib/bilingual"
import { Checkbox } from "@/components/ui/checkbox"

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

export function createCategoryColumns({
    categories,
    collapsedCategoryIds,
    childCounts,
    selectedIds,
    onToggleSelected,
    onToggleAll,
    onEdit,
    onDelete,
    onToggleCollapse,
}) {
    const selectedIdSet = new Set(selectedIds.map(String))
    const categoryNames = new Map(categories.map((category) => [String(category.id), category.name]))
    const categoryTypeLabels = {
        expense: bi("Chi tiêu", "Expense"),
        income: bi("Thu nhập", "Income"),
    }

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
        columnHelper.accessor("name", {
            header: sortableHeader(bi("Tên", "Name")),
            enableSorting: true,
            meta: { label: bi("Tên", "Name") },
            cell: ({ row, getValue }) => (
                <div
                    className="flex items-center"
                    style={{ paddingLeft: `${(row.original.depth ?? 0) * 1.25}rem` }}
                >
                    {(childCounts.get(String(row.original.id)) ?? 0) > 0 ? (
                        <button
                            type="button"
                            className="mr-1 flex size-6 shrink-0 items-center justify-center rounded hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            aria-label={`${collapsedCategoryIds.has(String(row.original.id)) ? "Mở rộng" : "Thu gọn"} danh mục con của ${row.original.name}`}
                            aria-expanded={!collapsedCategoryIds.has(String(row.original.id))}
                            onClick={() => onToggleCollapse(row.original.id)}
                        >
                            {collapsedCategoryIds.has(String(row.original.id))
                                ? <ChevronRight aria-hidden="true" className="size-4" />
                                : <ChevronDown aria-hidden="true" className="size-4" />}
                        </button>
                    ) : row.original.depth > 0 ? (
                        <CornerDownRight
                            aria-hidden="true"
                            className="mr-2 size-4 shrink-0 text-muted-foreground"
                        />
                    ) : <span className="mr-1 size-6 shrink-0" />}
                    <span>{getValue()}</span>
                    {(childCounts.get(String(row.original.id)) ?? 0) > 0 && (
                        <span className="ml-2 text-xs text-muted-foreground">
                            {childCounts.get(String(row.original.id))}
                        </span>
                    )}
                </div>
            ),
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("type", {
            header: sortableHeader(bi("Loại", "Type")),
            enableSorting: true,
            meta: { label: bi("Loại", "Type") },
            cell: ({ getValue }) => categoryTypeLabels[getValue()] ?? getValue(),
            sortFn: "alphanumeric",
        }),
        columnHelper.accessor("parent_id", {
            header: sortableHeader(bi("Danh mục cha", "Parent category")),
            enableSorting: true,
            meta: { label: bi("Danh mục cha", "Parent category") },
            cell: ({ getValue }) => {
                const parentId = getValue()
                return parentId ? categoryNames.get(String(parentId)) ?? "Không xác định" : "Danh mục gốc"
            },
            sortFn: "basic",
        }),
        columnHelper.accessor("icon", {
            header: sortableHeader(bi("Biểu tượng", "Icon")),
            enableSorting: true,
            meta: { label: bi("Biểu tượng", "Icon") },
            cell: ({ getValue }) => {
                const iconName = getValue()
                return iconNames.includes(iconName)
                    ? <DynamicIcon name={iconName} aria-label={iconName} className="size-6" />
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
                        aria-label={`Sửa danh mục ${row.original.name}`}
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
                        aria-label={`Xóa nhanh danh mục ${row.original.name}`}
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
