import { createCategoryColumns } from "./columns"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { useEffect, useMemo, useState } from "react"
import { useGlobalContext } from "@/providers/globalProvider"
import CategoryModal from "./add-modal"
import { Plus, RefreshCw, Trash2 } from "lucide-react"
import { orderCategoriesAsTree } from "./category-tree"
import { bi } from "@/lib/bilingual"

function getData() {
    return apiService.get("category/all")
        .then((response) => orderCategoriesAsTree(response.data.data ?? []))
}

async function loadData({ setData, showLoading, hideLoading, showNotification }) {
    try {
        showLoading()
        setData(await getData() ?? [])
    } catch (error) {
        console.error(error)
        showNotification("Không thể tải danh sách danh mục", "Vui lòng thử lại.", "error")
    } finally {
        hideLoading()
    }
}

export default function CategoryPage() {
    const { hideLoading, openModal, showConfirm, showLoading, showNotification } = useGlobalContext()
    const [data, setData] = useState([])
    const [selectedIds, setSelectedIds] = useState([])
    const [collapsedCategoryIds, setCollapsedCategoryIds] = useState(() => new Set())

    const categoryById = useMemo(
        () => new Map(data.map((category) => [String(category.id), category])),
        [data]
    )
    const childCounts = useMemo(() => {
        const counts = new Map()
        data.forEach((category) => {
            if (category.parent_id == null) return
            const parentId = String(category.parent_id)
            counts.set(parentId, (counts.get(parentId) ?? 0) + 1)
        })
        return counts
    }, [data])
    const visibleCategories = useMemo(() => data.filter((category) => {
        let parentId = category.parent_id == null ? null : String(category.parent_id)
        const visited = new Set([String(category.id)])
        while (parentId !== null) {
            if (visited.has(parentId)) break
            visited.add(parentId)
            if (collapsedCategoryIds.has(parentId)) return false
            parentId = categoryById.get(parentId)?.parent_id
            parentId = parentId == null ? null : String(parentId)
        }
        return true
    }), [categoryById, collapsedCategoryIds, data])

    useEffect(() => {
        void loadData({ setData, showLoading, hideLoading, showNotification })
        // Provider callbacks change identity when loading state changes; fetch once on mount.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const handleCategoriesSaved = async () => {
        try {
            setData(await getData() ?? [])
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể tải lại danh sách danh mục",
                "Thay đổi đã được lưu nhưng danh sách chưa tải lại được.",
                "warning"
            )
        }
    }

    const openAddModal = () => {
        openModal("Thêm danh mục", (
            <CategoryModal categories={data} onSaved={handleCategoriesSaved} />
        ))
    }

    const openEditModal = (category) => {
        openModal("Sửa danh mục", (
            <CategoryModal category={category} categories={data} onSaved={handleCategoriesSaved} />
        ))
    }

    const toggleSelected = (id, isSelected) => {
        setSelectedIds((current) => {
            const alreadySelected = current.some((selectedId) => String(selectedId) === String(id))

            if (isSelected && !alreadySelected) return [...current, id]
            if (!isSelected && alreadySelected) {
                return current.filter((selectedId) => String(selectedId) !== String(id))
            }
            return current
        })
    }

    const toggleAllSelected = (isSelected) => {
        setSelectedIds(isSelected ? data.map((category) => category.id) : [])
    }

    const toggleCategoryCollapsed = (id) => {
        const key = String(id)
        setCollapsedCategoryIds((current) => {
            const next = new Set(current)
            if (next.has(key)) next.delete(key)
            else next.add(key)
            return next
        })
    }

    const toggleAllCategoriesCollapsed = () => {
        if (collapsedCategoryIds.size > 0) {
            setCollapsedCategoryIds(new Set())
            return
        }
        setCollapsedCategoryIds(new Set(
            [...childCounts.entries()]
                .filter(([, count]) => count > 0)
                .map(([id]) => id)
        ))
    }

    const deleteCategories = async (ids) => {
        showLoading()
        try {
            await apiService.delete("category/bulk", { ids })
            const deletedIds = new Set(ids.map(String))
            setData((current) => current.filter((category) => !deletedIds.has(String(category.id))))
            setSelectedIds((current) => current.filter((id) => !deletedIds.has(String(id))))
            showNotification("Đã xóa danh mục", `Đã xóa ${ids.length} danh mục.`, "success")

            try {
                setData(await getData() ?? [])
            } catch (error) {
                console.error(error)
                showNotification(
                    "Không thể tải lại danh sách danh mục",
                    "Danh mục đã được xóa nhưng danh sách chưa tải lại được.",
                    "warning"
                )
            }
        } catch (error) {
            console.error(error)
            const message = error.response?.data?.message ?? "Không thể xóa danh mục. Vui lòng thử lại."
            showNotification("Xóa danh mục thất bại", message, "error")
        } finally {
            hideLoading()
        }
    }

    const confirmDeleteSelected = () => {
        const ids = [...selectedIds]
        if (ids.length === 0) return

        showConfirm(
            "Xóa danh mục đã chọn?",
            `Bạn có chắc muốn xóa ${ids.length} danh mục? Thao tác này không thể hoàn tác.`,
            () => {
                void deleteCategories(ids)
            }
        )
    }

    const confirmDeleteCategory = (category) => {
        showConfirm(
            "Xóa danh mục?",
            `Bạn có chắc muốn xóa danh mục "${category.name}"? Thao tác này không thể hoàn tác.`,
            () => {
                void deleteCategories([category.id])
            }
        )
    }

    const columns = createCategoryColumns({
        categories: data,
        collapsedCategoryIds,
        childCounts,
        selectedIds,
        onToggleSelected: toggleSelected,
        onToggleAll: toggleAllSelected,
        onEdit: openEditModal,
        onDelete: confirmDeleteCategory,
        onToggleCollapse: toggleCategoryCollapsed,
    })

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <h1 className="app-page-title">{bi("Danh mục", "Categories")}</h1>
                    <p className="app-page-description">{bi("Sắp xếp danh mục thu chi theo nhóm để quản lý rõ ràng hơn.", "Group income and expense categories for clearer organization.")}</p>
                </div>
                <div className="app-page-actions">
                <Button
                    type="button"
                    variant="outline"
                    onClick={toggleAllCategoriesCollapsed}
                    disabled={childCounts.size === 0}
                >
                    {collapsedCategoryIds.size > 0 ? bi("Mở rộng tất cả", "Expand all") : bi("Thu gọn tất cả", "Collapse all")}
                </Button>
                <Button
                    type="button"
                    variant="default"
                    onClick={openAddModal}
                >
                    <Plus aria-hidden="true" />
                    {bi("Thêm danh mục", "Add category")}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadData({ setData, showLoading, hideLoading, showNotification })}
                >
                    <RefreshCw aria-hidden="true" />
                    {bi("Tải lại", "Refresh")}
                </Button>
                <Button
                    type="button"
                    variant="destructive"
                    disabled={selectedIds.length === 0}
                    onClick={confirmDeleteSelected}
                >
                    <Trash2 aria-hidden="true" />
                    {bi(`Xóa đã chọn (${selectedIds.length})`, `Delete selected (${selectedIds.length})`)}
                </Button>
                </div>
            </header>
            <DataTable columns={columns} data={visibleCategories} showAllRows />
        </div>
    )
}
