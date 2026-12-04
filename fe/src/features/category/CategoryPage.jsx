import { createCategoryColumns } from "./columns"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { useEffect, useState } from "react"
import { useGlobalContext } from "@/providers/globalProvider"
import CategoryModal from "./add-modal"
import { Plus, RefreshCw, Trash2 } from "lucide-react"
import { orderCategoriesAsTree } from "./category-tree"

function getData() {
    return apiService.getNoAuth("category/all")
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
        selectedIds,
        onToggleSelected: toggleSelected,
        onToggleAll: toggleAllSelected,
        onEdit: openEditModal,
        onDelete: confirmDeleteCategory,
    })

    return (
        <div className="container mx-auto space-y-4 py-8">
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
                <Button
                    type="button"
                    variant="default"
                    className="rounded bg-[#1a73e8] text-white hover:bg-[#1765cc]"
                    onClick={openAddModal}
                >
                    <Plus aria-hidden="true" />
                    Thêm danh mục
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    className="rounded border-slate-200 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-950 dark:hover:text-blue-300"
                    onClick={() => void loadData({ setData, showLoading, hideLoading, showNotification })}
                >
                    <RefreshCw aria-hidden="true" />
                    Tải lại
                </Button>
                <Button
                    type="button"
                    variant="destructive"
                    className="rounded"
                    disabled={selectedIds.length === 0}
                    onClick={confirmDeleteSelected}
                >
                    <Trash2 aria-hidden="true" />
                    Xóa đã chọn ({selectedIds.length})
                </Button>
            </div>
            <DataTable columns={columns} data={data} showAllRows />
        </div>
    )
}
