import { useSearchParams } from "react-router-dom"
import { MonthlyTrend, Breakdown } from "./ReportCharts"
import { useMemo, useState } from "react"
import { chartItems, reportPeriod, summarize } from "./report"
import { financeAssistantReport } from "./assistantReport"
import { field, input, money, panel, useData } from "./common"
import FinanceAssistant from "./FinanceAssistant"
import Summary from "./Summary"

export default function Reports() {
    const [params, setParams] = useSearchParams()
    const family = params.get("family") || ""
    const families = useData("families")
    const [flow, setFlow] = useState("expense")
    const now = new Date()
    const [year, setYear] = useState(now.getFullYear())
    const [quarter, setQuarter] = useState(0)
    const { months, from, to } = reportPeriod(year, quarter)
    const { data, error } = useData(family ? "families/" + encodeURIComponent(family) + "?year=" + year
        : "transaction/report?from_date=" + from + "&to_date=" + to)
    const transactions = useMemo(() => data?.transactions ?? [], [data])
    const { rows, totals, groups, byMember } = summarize(months, transactions)
    const assistant = useMemo(
        () => financeAssistantReport(transactions, year, quarter),
        [transactions, year, quarter],
    )

    const items = chartItems(groups[flow])

    return <main className="min-w-0 space-y-5">
        <h1 className="text-2xl font-semibold">Báo cáo thu chi {family ? "gia đình" : "cá nhân"}</h1>
        <div className="flex flex-wrap gap-3">
            <label className={field}>Phạm vi
                <select className={input} value={family} onChange={e => setParams(e.target.value ? {family: e.target.value} : {})}>
                    <option value="">Cá nhân</option>
                    {families.data?.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
                </select>
            </label>
            <label className={field}>Kỳ báo cáo
                <select className={input} value={quarter} onChange={e => setQuarter(Number(e.target.value))}>
                    <option value={0}>Cả năm</option>
                    {[1,2,3,4].map(q => <option key={q} value={q}>Quý {q}</option>)}
                </select>
            </label>
            <label className={field}>Năm
                <select className={input} value={year} onChange={e => setYear(Number(e.target.value))}>
                    {Array.from({length: 30}, (_, i) => <option key={i}>{now.getFullYear()-i}</option>)}
                </select>
            </label>
        </div>
        {!data ? <p>{error || "Đang tải…"}</p> : <>
            <FinanceAssistant report={assistant} />
            <Summary {...totals} />
            <MonthlyTrend rows={rows} />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Phân bổ {flow === "expense" ? "chi tiêu" : "thu nhập"}</h2>
                <div className="flex rounded-lg bg-muted p-1 text-sm">
                    {["expense", "income"].map(key => <button key={key} type="button"
                        aria-pressed={flow === key} onClick={() => setFlow(key)}
                        className="cursor-pointer rounded-md px-4 py-1.5 aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:shadow-sm">
                        {key === "expense" ? "Chi" : "Thu"}
                    </button>)}
                </div>
            </div>
            {family && <Breakdown title="Theo thành viên" total={totals[flow]} items={data.members.map(member => ({
                name: member.name + " #" + member.id,
                amount: byMember.get(member.id)?.[flow] ?? 0,
            })).filter(item => item.amount > 0).sort((a,b) => b.amount - a.amount)} />}
            <Breakdown title="Theo ví" items={items.wallets} total={totals[flow]} />
            <Breakdown title="Theo danh mục" items={items.categories} total={totals[flow]} />
            <h2 className="text-lg font-semibold">Chi tiết từng tháng</h2>
            <div className={panel + " overflow-x-auto"}>
                <table className="w-full whitespace-nowrap text-right text-sm tabular-nums">
                    <thead><tr><th className="text-left">Tháng</th><th>Thu</th><th>Chi</th><th>Còn lại</th></tr></thead>
                    <tbody>{rows.map(r => <tr className="border-t" key={r.month}>
                        <td className="py-3 text-left">{r.month.slice(-2)}</td>
                    {[r.income, r.expense, r.income-r.expense].map((v,i) => <td key={i} className={"pl-5 " + (i === 0 ? "money-income" : i === 1 || v < 0 ? "money-expense" : "money-value")}>{money(v)}</td>)}
                    </tr>)}</tbody>
                </table>
            </div>
        </>}
    </main>
}
