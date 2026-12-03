import { createTransactionColumns } from "./columns"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { useEffect, useState } from "react"
import { useGlobalContext } from "@/providers/globalProvider"
import TransactionModal from './add-modal'
import { RefreshCw, Trash2, Plus } from "lucide-react"

function getData() {
    return apiService.getNoAuth('transaction')
        .then(res => res.data.data)
}

async function loadData({ setData, showLoading, hideLoading, showNotification }) {
    try {
        showLoading()
        setData(await getData() ?? [])
    }
    catch (err) {
        console.error(err)
        const message = err.response?.data?.message ?? "Vui lòng thử lại."
        showNotification("Không thể tải danh sách ví", message, "error")
    } finally {
        hideLoading()
    }
}

export default function TransactionPage() {
    const { hideLoading, openModal, showConfirm, showLoading, showNotification } = useGlobalContext()
    const [data, setData] = useState([])
    const [selectedIds, setSelectedIds] = useState([])

    useEffect(() => {
        void loadData({ setData, showLoading, hideLoading, showNotification })
    }, [])

    const handleTransactionSaved = async () => {
        try {
            setData(await getData() ?? [])
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể tải lại danh sách giao dịch",
                "Thay đổi đã được lưu nhưng danh sách chưa tải lại được.",
                "warning"
            )
        }
    }

    const openAddModal = () => {
        openModal("Thêm giao dịch", <TransactionModal onSaved={handleTransactionSaved} />)
    }

    const openEditModal = (transaction) => {
        openModal("Sửa giao dịch", <TransactionModal transaction={transaction} onSaved={handleTransactionSaved} />)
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
        setSelectedIds(isSelected ? data.map((wallet) => wallet.id) : [])
    }

    const deleteWallets = async (ids) => {
        showLoading()
        try {
            await apiService.delete("wallet/bulk", { ids })
            const deletedIds = new Set(ids.map(String))
            setData((current) => current.filter((wallet) => !deletedIds.has(String(wallet.id))))
            setSelectedIds((current) => current.filter((id) => !deletedIds.has(String(id))))
            showNotification("Đã xóa ví", `Đã xóa ${ids.length} ví đã chọn.`, "success")

            try {
                setData(await getData() ?? [])
            } catch (error) {
                console.error(error)
                showNotification(
                    "Không thể tải lại danh sách ví",
                    "Ví đã được xóa nhưng danh sách chưa tải lại được.",
                    "warning"
                )
            }
        } catch (error) {
            console.error(error)
            const message = error.response?.data?.message ?? "Không thể xóa ví. Vui lòng thử lại."
            showNotification("Xóa ví thất bại", message, "error")
        } finally {
            hideLoading()
        }
    }

    const confirmDeleteSelected = () => {
        const ids = [...selectedIds]
        if (ids.length === 0) return

        showConfirm(
            "Xóa ví đã chọn?",
            `Bạn có chắc muốn xóa ${ids.length} ví? Thao tác này không thể hoàn tác.`,
            () => {
                void deleteWallets(ids)
            }
        )
    }

    const confirmDeleteWallet = (wallet) => {
        showConfirm(
            "Xóa ví?",
            `Bạn có chắc muốn xóa ví "${wallet.name}"? Thao tác này không thể hoàn tác.`,
            () => {
                void deleteWallets([wallet.id])
            }
        )
    }

    const columns = createTransactionColumns({
        selectedIds,
        onToggleSelected: toggleSelected,
        onToggleAll: toggleAllSelected,
        onEdit: openEditModal,
        onDelete: confirmDeleteWallet,
    })

    return (
        <div className="container mx-auto py-10">
            <div className="mb-4 flex flex-wrap gap-2">
                <Button type="button" variant="secondary" onClick={openAddModal}>
                    <Plus aria-hidden="true" />Thêm giao dịch</Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadData({ setData, showLoading, hideLoading, showNotification })}
                >
                    <RefreshCw aria-hidden="true" />Tải lại
                </Button>
                <Button
                    type="button"
                    variant="destructive"
                    disabled={selectedIds.length === 0}
                    onClick={confirmDeleteSelected}
                >
                    <Trash2 aria-hidden="true" />
                    Xóa đã chọn ({selectedIds.length})
                </Button>
            </div>
            <DataTable columns={columns} data={data} />
        </div>
    )
}