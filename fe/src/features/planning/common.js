import { useEffect, useState } from "react"
import { format } from "date-fns"
import api from "@/services/common"

export const money = value => Number(value).toLocaleString("vi-VN") + " đ"
export const today = () => format(new Date(), "yyyy-MM-dd")
export const dateLabel = value => value.split("-").reverse().join("/")
export const panel = "rounded-xl border bg-card p-4 shadow-sm space-y-4"
export const input = "h-10 min-w-0 w-full rounded-lg border bg-background px-3 text-sm"
export const field = "grid gap-1 text-sm font-medium"
export const formData = event => Object.fromEntries(new FormData(event.currentTarget))

export function useData(url) {
    const [version, setVersion] = useState(0)
    const [result, setResult] = useState({})
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const refresh = () => setVersion(n => n + 1)

    useEffect(() => {
        if (!url) return
        let active = true
        api.get(url).then(response => {
            if (active) setResult({ url, data: response.data.data })
        }).catch(() => {
            if (active) setResult({ url, failed: true })
        })
        return () => { active = false }
    }, [url, version])

    async function run(action) {
        if (busy) return
        setBusy(true)
        setError("")
        try {
            await action()
            refresh()
        } catch (err) {
            setError(err.response?.data?.message || "Không thể lưu. Vui lòng thử lại.")
        } finally {
            setBusy(false)
        }
    }
    const current = url === result.url
    return { data: current ? result.data : null, busy, run, refresh,
        error: current && result.failed ? "Không tải được dữ liệu. Hãy tải lại trang." : error }
}
