import { useState } from "react"
import { money, panel } from "./common"

const palette = ["#0d9488", "#6366f1", "#f59e0b", "#e05278", "#0284c7", "#a855f7", "#65a30d", "#e76f35"]
const series = [
    { key: "income", label: "Thu", color: "#059669" },
    { key: "expense", label: "Chi", color: "#f43f5e" },
]
const compact = new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 })
const color = i => palette[i] ?? "hsl(" + i * 137.5 % 360 + " 65% 48%)"
const percent = n => n < 0.001 ? "<0,1%" : n.toLocaleString("vi-VN", {style: "percent", maximumFractionDigits: 1})

export function MonthlyTrend({ rows }) {
    const [selected, setSelected] = useState(null)
    const active = rows.find(row => row.month === selected) ?? rows.findLast(r => r.income || r.expense) ?? rows[0]
    const max = Math.max(4, ...rows.flatMap(r => [r.income, r.expense]))
    const unit = 10 ** Math.floor(Math.log10(max / 4))
    const ceiling = Math.ceil(max / 4 / unit) * unit * 4
    const x = i => (i + 0.5) / rows.length * 100
    const y = amount => 100 - amount / ceiling * 100

    return <section className={panel}>
        <h2 className="font-semibold">Thu chi theo tháng</h2>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums">
            <span>Tháng {active.month.slice(-2)}</span>
            {series.map(s => <span key={s.key}>
                <i className="mr-2 inline-block size-2.5 rounded-full" style={{background: s.color}} />
                {s.label} <strong>{money(active[s.key])}</strong>
            </span>)}
        </div>
        <div className="overflow-x-auto pt-3 pb-8">
            <div className="relative ml-16 h-56" style={{ minWidth: rows.length * 34 }}>
                {[0,1,2,3,4].map(i => <div key={i} className="absolute w-full border-t border-dashed" style={{bottom: i*25+"%"}}>
                    <span className="absolute right-full -translate-y-1/2 pr-2 text-xs whitespace-nowrap text-muted-foreground">
                        {compact.format(ceiling * i / 4)}
                    </span>
                </div>)}
                <svg className="absolute size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    {series.map(s => <polyline key={s.key} fill="none" stroke={s.color} strokeWidth="2.5"
                        strokeLinejoin="round" vectorEffect="non-scaling-stroke"
                        points={rows.map((r,i) => x(i) + "," + y(r[s.key])).join(" ")} />)}
                </svg>
                <div className="absolute inset-0 flex">
                    {rows.map(r => <button key={r.month} type="button"
                        className="relative flex-1 cursor-pointer rounded aria-pressed:bg-muted-foreground/10"
                        aria-pressed={active === r}
                        aria-label={r.month + " thu " + money(r.income) + " chi " + money(r.expense)}
                        onFocus={() => setSelected(r.month)} onPointerEnter={() => setSelected(r.month)}
                        onClick={() => setSelected(r.month)}>
                        {series.map(s => <i key={s.key} className="absolute left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card"
                            style={{top: y(r[s.key])+"%", background: s.color}} />)}
                        <span className="absolute inset-x-0 top-full mt-2 text-xs">T{Number(r.month.slice(-2))}</span>
                    </button>)}
                </div>
            </div>
        </div>
    </section>
}

export function Breakdown({ title, items, total }) {
    const [selected, setSelected] = useState(null)
    if (!items.length) return <section className={panel}><h3 className="font-semibold">{title}</h3><p>Chưa có dữ liệu trong kỳ.</p></section>
    const active = items.find(item => item.name === selected) ?? items[0]
    let accumulated = 0
    const slices = []
    for (const [i, { amount }] of items.entries()) {
        const start = accumulated
        accumulated += amount
        slices.push(color(i) + " " + start / total * 100 + "% " + accumulated / total * 100 + "%")
    }
    const select = name => ({
        onPointerEnter: () => setSelected(name), onFocus: () => setSelected(name), onClick: () => setSelected(name),
    })

    return <section className={panel + " min-w-0"}>
        <h3 className="font-semibold">{title}</h3>
        <div className="grid min-w-0 gap-6 lg:grid-cols-2">
            <div className="min-w-0 space-y-3">
                <p className="text-sm text-muted-foreground">So sánh số tiền</p>
                <div className="overflow-x-auto">
                    <div className="flex h-60 gap-1" style={{ minWidth: items.length * 86 }}>
                        {items.map((item,i) => <button key={item.name} type="button" {...select(item.name)}
                            aria-pressed={item === active} title={item.name + " · " + money(item.amount)}
                            className="flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-2 rounded p-1 aria-pressed:bg-muted/60">
                            <span className="flex w-full flex-1 items-end justify-center border-b">
                                <span className="relative block w-2/3 max-w-14 rounded-t-md"
                                    style={{height: item.amount / items[0].amount * 84 + "%", minHeight: 2, background: color(i)}}>
                                    <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-xs whitespace-nowrap">{compact.format(item.amount)}</span>
                                </span>
                            </span>
                            <span className="w-full truncate text-xs">{item.name}</span>
                        </button>)}
                    </div>
                </div>
            </div>
            <div className="min-w-0 space-y-3">
                <p className="text-sm text-muted-foreground">Tỷ trọng · {money(total)}</p>
                <div className="flex flex-wrap items-center gap-4">
                    <div className="mx-auto size-40 shrink-0 rounded-full" role="img" aria-label={"Tỷ trọng " + title.toLowerCase()}
                        style={{background: "conic-gradient(" + slices.join(",") + ")"}} />
                    <div className="max-h-60 min-w-0 flex-[1_1_190px] overflow-y-auto">
                        {items.map((item,i) => <button type="button" key={item.name} {...select(item.name)}
                            aria-pressed={item === active} className="flex w-full cursor-pointer items-center gap-2 rounded p-2 text-left text-sm aria-pressed:bg-muted">
                            <i className="size-2.5 shrink-0 rounded-full" style={{background:color(i)}} />
                            <span className="flex-1 break-words">{item.name}</span>
                            <strong>{percent(item.amount / total)}</strong>
                        </button>)}
                    </div>
                </div>
            </div>
        </div>
        <p className="border-t pt-3 text-sm break-words" aria-live="polite">
            {active.name} · <strong>{money(active.amount)}</strong> · {percent(active.amount / total)}
        </p>
    </section>
}
