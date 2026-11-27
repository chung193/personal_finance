import { columns } from "./columns"
import { DataTable } from "@/components/data-table"
import apiService from "@/services/common"
import { useEffect, useState } from "react"

function getData() {
    return apiService.getNoAuth('wallet')
        .then(res => res.data.data)
}

export default function WalletPage() {
    const [data, setData] = useState([])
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

    return (
        <div className="container mx-auto py-10">
            {data ? <DataTable columns={columns} data={data} /> : <>No data</>}
        </div>
    )
}