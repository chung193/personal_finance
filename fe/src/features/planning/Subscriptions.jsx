import { useState } from "react"
import { differenceInCalendarDays, parseISO } from "date-fns"
import api from "@/services/common"
import { Button } from "@/components/ui/button"
import { dateLabel, field, formData, input, money, panel, today, useData } from "./common"

const cycles = { 1: "Hàng tháng", 3: "Hàng quý", 6: "6 tháng", 12: "Hàng năm" }

function cycleLabel(months) {
    const value = Number(months)
    return cycles[value] ?? `Mỗi ${value} tháng`
}

export default function Subscriptions() {
    const { data, run, busy, error } = useData("subscriptions")
    const { data: wallets } = useData("wallet/all")
    const cards = wallets?.filter(w => w.wallet_type === "credit_card" && !data?.some(r => r.wallet_id === w.id)) ?? []
    const [edit, setEdit] = useState(null)
    function change(action) {
        run(async () => {
            await action()
            setEdit(null)
            window.dispatchEvent(new Event("finance:notifications-refresh"))
        })
    }
    function save(event) {
        event.preventDefault()
        const values = formData(event)
        if (edit.wallet_id) {
            values.wallet_id = edit.wallet_id
            values.amount ||= 0
            values.months = 1
        }
        change(() => edit.id ? api.put("subscriptions/" + edit.id, values) : api.post("subscriptions", values))
    }

    return <main className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold">Lịch thanh toán</h1>
            {!edit && <Button onClick={() => setEdit({})}>+ Thêm đăng ký</Button>}
        </div>
        <p className="text-sm text-muted-foreground">Chuông thông báo sẽ nhắc đến khi bạn xác nhận đã đóng. Xác nhận chỉ chuyển kỳ, không trừ tiền trong ví.</p>
        {!edit && data && <div className="flex flex-wrap gap-2">
            {cards.map(card => <Button key={card.id} variant="outline" onClick={() => setEdit({wallet_id:card.id,name:card.name})}>
                + Nhắc trả thẻ {card.name}
            </Button>)}
        </div>}
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {edit && <form className={panel} onSubmit={save}>
            <h2 className="font-semibold">{edit.wallet_id ? "Trả thẻ · " + edit.name : edit.id ? "Sửa đăng ký" : "Đăng ký mới"}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {!edit.wallet_id && <label className={field}>Dịch vụ<input required name="name" className={input} placeholder="iCloud, Spotify…" maxLength={80} defaultValue={edit.name} /></label>}
                <label className={field}>{edit.wallet_id ? "Dự kiến (đ, tùy chọn)" : "Số tiền (đ)"}<input required={!edit.wallet_id} name="amount" type="number" min={edit.wallet_id ? 0 : 1} max="999999999999" className={input} defaultValue={edit.amount} /></label>
                {!edit.wallet_id && <label className={field}>Nhắc lại sau (số tháng)
                    <input
                        required
                        name="months"
                        type="number"
                        min="1"
                        max="120"
                        step="1"
                        className={input}
                        defaultValue={edit.months ?? 1}
                    />
                    <span className="text-xs text-muted-foreground">Có thể nhập từ 1 đến 120 tháng.</span>
                </label>}
                <label className={field}>Hạn tiếp theo<input required name="due" type="date" className={input} defaultValue={edit.due || today()} /></label>
                <label className={field}>Nhắc trước (ngày)<input required name="lead" type="number" min="0" max="365" className={input} defaultValue={edit.lead ?? 3} /></label>
            </div>
            <div className="flex gap-2"><Button disabled={busy} type="submit">Lưu</Button>
                <Button disabled={busy} type="button" variant="outline" onClick={() => setEdit(null)}>Hủy</Button></div>
        </form>}
        {data?.length === 0 && !edit && <p className={panel}>Chưa có đăng ký. Thêm dịch vụ đầu tiên để nhận nhắc thanh toán.</p>}
        {data?.map(row => {
            const url = "subscriptions/" + row.id
            const days = differenceInCalendarDays(parseISO(row.due), new Date())
            return <article key={row.id} className={panel}>
                <div className="flex flex-wrap justify-between gap-2 font-semibold"><h2>{row.wallet_id && "Trả thẻ · "}{row.name}</h2>{Number(row.amount) > 0 && <span className="money-value">{money(row.amount)}</span>}</div>
                <p className="text-sm">{cycleLabel(row.months)} · Hạn {dateLabel(row.due)} · Nhắc trước {row.lead} ngày</p>
                {days <= row.lead && <p className="font-medium text-destructive">{days < 0 ? "Quá hạn " + (-days) + " ngày" : days ? "Còn " + days + " ngày" : "Đến hạn hôm nay"}</p>}
                {!edit && <div className="flex flex-wrap gap-2">
                    <Button disabled={busy} onClick={() => window.confirm("Đã đóng kỳ " + dateLabel(row.due) + " của " + row.name + "?") && change(() => api.post(url + "/paid", {due: row.due}))}>Đã đóng</Button>
                    <Button variant="outline" onClick={() => setEdit(row)} disabled={busy}>Sửa</Button>
                    <Button variant="ghost" disabled={busy} onClick={() => window.confirm("Xóa lịch " + row.name + "?") && change(() => api.delete(url))}>Xóa</Button>
                </div>}
            </article>
        })}
    </main>
}
