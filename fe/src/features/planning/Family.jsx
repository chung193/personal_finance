import { useState } from "react"
import { getStoredAuthUser } from "@/utils/auth"
import api from "@/services/common"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom"
import { summarize } from "./report"
import { dateLabel, field, formData, input, money, panel, today, useData } from "./common"
import Summary from "./Summary"

function Ledger({ family, refresh }) {
    const [month, setMonth] = useState(today().slice(0,7))
    const personal = useData("wallet/all")
    const user = Number(getStoredAuthUser()?.id)
    const [dissolved, setDissolved] = useState(false)
    const path = "families/" + family.id
    const { data, busy, error, run, refresh: reload } = useData(path + "?month=" + month)
    const rows = data?.transactions ?? []
    const { totals, byMember } = summarize([month], rows)
    const names = new Map(data?.members.map(m => [m.id, m.name]))
    function changeSharing(wallet, share) {
        const message = share
            ? "Chia sẻ “" + wallet.name + "” với " + family.name + "? Cả nhóm sẽ thấy số dư và được ghi thu chi. Ví chuyển khỏi danh sách cá nhân đến khi ngừng chia sẻ."
            : "Đưa “" + wallet.name + "” về ví cá nhân với số dư hiện tại? Các giao dịch cũ vẫn có trong báo cáo nhóm."
        if (!window.confirm(message)) return
        run(async () => {
            const url = path + "/wallets/" + wallet.id
            if (share) await api.put(url, {})
            else await api.delete(url)
            personal.refresh()
        })
    }
    if (dissolved) return <p role="status">Đã giải tán nhóm.</p>
    function addWallet(event) {
        event.preventDefault()
        const form = event.currentTarget
        const values = formData(event)
        run(async () => {
            await api.post(path + "/wallets", values)
            form.reset()
        })
    }
    return <>
        <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{family.name}</h2>
                <Button variant="outline" onClick={() => { reload(); refresh(); personal.refresh() }}>Làm mới</Button>
            </div>
            <p className="text-sm">Thành viên · {data?.members.map(member => member.name).join(", ")}</p>
            {family.owner && <details>
                <summary className="cursor-pointer text-sm font-medium">Mời thành viên</summary>
                <p className="my-2 text-sm">Gửi riêng mã dùng một lần này cho người thân. Làm mới sau khi họ tham gia để lấy mã mới.</p>
                <code className="select-all break-all">{family.invite}</code>
            </details>}
        </section>
        <section className={panel}>
            <h2 className="font-semibold">Ví chung · Số dư hiện tại</h2>
            {data?.wallets.map(wallet => <div key={wallet.id} className="flex flex-wrap items-center justify-between gap-2">
                <div><p>{wallet.name}</p><small>Chủ ví · {names.get(wallet.user_id)}</small></div>
                <strong className="money-value">{money(wallet.amount)}</strong>
                {user === Number(wallet.user_id) && <Button type="button" variant="outline" disabled={busy}
                    onClick={() => changeSharing(wallet, false)}>Ngừng chia sẻ</Button>}
            </div>)}
            {data?.wallets.length === 0 && <p>Chưa có ví chung.</p>}
            <p className="text-sm">Vào <Link to="/transactions" className="underline">Giao dịch</Link> để thêm thu chi như bình thường. Ví chung có nhãn “Chung” kèm tên nhóm.</p>
            <details>
                <summary className="cursor-pointer text-sm font-medium">Dùng ví có sẵn</summary>
                {personal.error && <p role="alert">{personal.error}</p>}
                {personal.data?.length === 0 && <p className="mt-2 text-sm">Bạn chưa có ví cá nhân để chia sẻ.</p>}
                {personal.data?.map(wallet => <div key={wallet.id} className="mt-3 flex items-center justify-between gap-2">
                    <span>{wallet.name}</span>
                    <Button type="button" disabled={busy} onClick={() => changeSharing(wallet, true)}>Chia sẻ ví</Button>
                </div>)}
            </details>
            {family.owner && <details>
                <summary className="cursor-pointer font-medium text-sm">+ Tạo ví chung</summary>
                <form onSubmit={addWallet} className="mt-3 flex flex-wrap items-end gap-2">
                    <label className={field}>Tên ví<input className={input} name="name" required maxLength={80} placeholder="Quỹ sinh hoạt" /></label>
                    <label className={field}>Số dư ban đầu (đ)<input className={input} name="amount" required type="number" min="0" max="999999999999" defaultValue="0" /></label>
                    <Button disabled={busy} type="submit">Tạo ví</Button>
                </form>
            </details>}
        </section>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <div className="flex flex-wrap items-end justify-between gap-2">
            <label className={field}>Tháng theo dõi<input type="month" className={input} value={month} onChange={e => e.target.value && setMonth(e.target.value)} /></label>
            <Link className="text-sm font-medium underline" to={"/reports?family=" + family.id}>Báo cáo quý và năm →</Link>
        </div>
        {data && <>
            <Summary {...totals} />
            <section className={panel}>
                <h2 className="font-semibold">Theo thành viên</h2>
                {data.members.map(member => {
                    const own = byMember.get(member.id) ?? { income: 0, expense: 0 }
                    return <div key={member.id} className="flex flex-wrap justify-between gap-2 text-sm">
                        <strong>{member.name}</strong><span>Thu <span className="money-income">{money(own.income)}</span> · Chi <span className="money-expense">{money(own.expense)}</span></span>
                    </div>
                })}
            </section>
            <section className={panel}>
                <h2 className="font-semibold">Giao dịch gia đình</h2>
                {!rows.length && <p>Tháng này chưa có giao dịch.</p>}
                {rows.map(row => <div className="flex flex-wrap items-center gap-3 border-b pb-3 last:border-0" key={row.id}>
                    <div className="min-w-0 flex-1 break-words">
                        <p className="font-medium">{names.get(row.user_id)} · {row.category.name}</p>
                        <p className="text-sm">{row.note}</p>
                        <small>{dateLabel(row.date)} · {row.wallet.shared && "Ví chung · "}{row.wallet.name}</small>
                    </div>
                    <strong className={row.category.type === "income" ? "money-income" : "money-expense"}>
                        {row.category.type === "income" ? "+" : "−"}{money(row.amount)}
                    </strong>
                </div>)}
            </section>
            {data.entries.length > 0 && <details className={panel}>
                <summary>Sổ cũ · Không tính vào báo cáo</summary>
                {data.entries.map(row => <p key={row.id}>{dateLabel(row.date)} · {names.get(row.user_id)} · {row.note} · <strong className={row.type === "income" ? "money-income" : "money-expense"}>{row.type === "income" ? "+" : "−"}{money(row.amount)}</strong></p>)}
            </details>}
        </>}
        {family.owner && <details className={panel}>
            <summary className="cursor-pointer text-sm font-medium text-destructive">Giải tán nhóm</summary>
            <p className="text-sm">Mã mời và quyền truy cập chung sẽ hết hiệu lực. Ví về chủ sở hữu với số dư hiện tại.
                Mỗi người giữ lịch sử giao dịch của mình. Không thể hoàn tác.</p>
            <Button variant="destructive" disabled={busy} onClick={() => {
                if (!window.confirm("Giải tán nhóm “" + family.name + "” và dừng chia sẻ toàn bộ ví?")) return
                run(async () => {
                    await api.delete(path)
                    setDissolved(true)
                    refresh()
                })
            }}>Giải tán nhóm</Button>
        </details>}
    </>
}

export default function Family() {
    const { data, busy, error, run, refresh } = useData("families")
    const [selected, setSelected] = useState("")
    const family = data?.find(item => String(item.id) === selected) ?? data?.[0]

    function submit(event, join) {
        event.preventDefault()
        const form = event.currentTarget
        const values = formData(event)
        run(async () => {
            const response = await api.post(join ? "families/join" : "families", values)
            const added = response.data.data.find(item => !data.some(old => old.id === item.id))
            if (added) setSelected(String(added.id))
            form.reset()
        })
    }

    return <main className="space-y-5">
        <h1 className="text-2xl font-semibold">Gia đình</h1>
        <p className="text-sm text-muted-foreground">Từ ngày cùng tham gia, các thành viên thấy thu chi, tên ví và ghi chú của nhau. Số dư ví cá nhân vẫn riêng tư.</p>
        <div className="grid gap-3 md:grid-cols-2">
            {[false,true].map(join => <form key={String(join)} onSubmit={event => submit(event,join)} className="flex items-end gap-2">
                <label className={field + " min-w-0 flex-1"}>{join ? "Mã mời" : "Tên nhóm mới"}
                    <input className={input} name={join ? "invite" : "name"} required maxLength={join ? 32 : 80} />
                </label>
                <Button type="submit" disabled={busy || !data} variant={join ? "outline" : "default"}>{join ? "Tham gia" : "Tạo nhóm"}</Button>
            </form>)}
        </div>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {family && <>
            {data.length > 1 && <label className={field}>Chọn nhóm<select className={input} value={family.id} onChange={e => setSelected(e.target.value)}>
                {data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label>}
            <Ledger family={family} key={family.id} refresh={refresh} />
        </>}
    </main>
}
