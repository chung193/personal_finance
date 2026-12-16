import { createWalletColumns } from "./columns"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { useEffect, useState } from "react"
import { useGlobalContext } from "@/providers/globalContext"
import WalletModal from './add-modal'
import { RefreshCw, Trash2, Plus } from "lucide-react"
import { getWalletBalanceSummaries } from "@/features/analytics/financeAnalytics"
import { bi } from "@/lib/bilingual"

async function getData() {
    const [walletResponse, transactionResponse] = await Promise.all([
        apiService.get("wallet/all"),
        apiService.get("transaction/report"),
    ])
    const wallets = walletResponse.data.data ?? []
    const transactions = transactionResponse.data.data.transactions ?? []

    return getWalletBalanceSummaries(wallets, transactions)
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

export default function WalletPage() {
    const { hideLoading, openModal, showConfirm, showLoading, showNotification } = useGlobalContext()
    const [data, setData] = useState([])
    const [selectedIds, setSelectedIds] = useState([])

    useEffect(() => {
        void loadData({ setData, showLoading, hideLoading, showNotification })
    }, [hideLoading, showLoading, showNotification])

    const handleWalletSaved = async () => {
        try {
            setData(await getData() ?? [])
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể tải lại danh sách ví",
                "Thay đổi đã được lưu nhưng danh sách chưa tải lại được.",
                "warning"
            )
        }
    }

    const openAddModal = () => {
        openModal("Thêm ví", <WalletModal onSaved={handleWalletSaved} />)
    }

    const openEditModal = (wallet) => {
        openModal("Sửa ví", <WalletModal wallet={wallet} onSaved={handleWalletSaved} />)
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
            showNotification(
                "Đã xóa ví",
                ids.length === 1 ? `Đã xóa ví mã #${ids[0]}.` : `Đã xóa ${ids.length} ví đã chọn.`,
                "success"
            )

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
            `Xóa ${ids.length} ví sẽ xóa toàn bộ giao dịch thuộc các ví này. Các giao dịch chuyển tiền liên quan cũng bị xóa ở ví còn lại và số dư ví đó được điều chỉnh. Thao tác này không thể hoàn tác.`,
            () => {
                void deleteWallets(ids)
            }
        )
    }

    const confirmDeleteWallet = (wallet) => {
        showConfirm(
            "Xóa ví?",
            `Xóa ví "${wallet.name}" (mã #${wallet.id}) sẽ xóa toàn bộ giao dịch thuộc ví này. Các giao dịch chuyển tiền liên quan cũng bị xóa ở ví còn lại và số dư ví đó được điều chỉnh. Thao tác này không thể hoàn tác.`,
            () => {
                void deleteWallets([wallet.id])
            }
        )
    }

    const columns = createWalletColumns({
        selectedIds,
        onToggleSelected: toggleSelected,
        onToggleAll: toggleAllSelected,
        onEdit: openEditModal,
        onDelete: confirmDeleteWallet,
    })

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <h1 className="app-page-title">{bi("Ví của tôi", "My wallets")}</h1>
                    <p className="app-page-description">{bi("Quản lý các ví và theo dõi số dư của bạn.", "Manage your wallets and track balances.")}</p>
                </div>
                <div className="app-page-actions">
                <Button
                    type="button"
                    variant="default"
                    onClick={openAddModal}
                >
                    <Plus aria-hidden="true" />
                    {bi("Thêm ví", "Add wallet")}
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
            <DataTable columns={columns} data={data} showAllRows />
        </div>
    )
}
