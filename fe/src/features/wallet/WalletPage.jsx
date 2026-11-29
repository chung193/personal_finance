import { columns } from "./columns"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { useEffect, useState } from "react"
import { useGlobalContext } from "@/providers/globalProvider"


function getData() {
    return apiService.getNoAuth('wallet')
        .then(res => res.data.data)
}

export default function WalletPage() {
    const [data, setData] = useState([])
    const {
        showNotification,
        showLoading,
        hideLoading,
        openModal,
        closeModal,
        openDrawer,
        closeDrawer,
        showConfirm,
        closeConfirm,
    } = useGlobalContext()

    useEffect(() => {
        async function loadData() {
            try {
                setData(await getData() ?? [])
            }
            catch (err) {
                console.error(err)
            }
        }
        loadData()
    }, [])

    const handleClick = () => {
        showConfirm("Xác nhận thêm ví", "Bạn có muốn thêm ví mới không?")
    };

    return (
        <div className="container mx-auto py-10">
            <Button onClick={() => handleClick()}> Thêm ví</Button>
            {
                data ? <DataTable columns={columns} data={data} /> : <>No data</>
            }
        </div>
    )
}