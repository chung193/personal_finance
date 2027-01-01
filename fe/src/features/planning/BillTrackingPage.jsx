import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import api from "@/services/common"

const colors = ["#0d9488", "#6366f1", "#f59e0b", "#e05278", "#0284c7", "#a855f7", "#65a30d", "#e76f35"]
const money = value => Number(value || 0).toLocaleString("vi-VN") + " đ"
const dateValue = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
const parseDate = value => { const [year, month, day] = value.split("-").map(Number); return new Date(year, month - 1, day) }
const monday = date => { const result = new Date(date); result.setDate(result.getDate() - (result.getDay() + 6) % 7); return result }

function getPeriods(from, to, mode) {
    const end = parseDate(to)
    let cursor = parseDate(from)
    if (mode === "week") cursor = monday(cursor)
    if (mode === "month") cursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const periods = []
    while (cursor <= end && periods.length < 800) {
        periods.push(dateValue(cursor))
        if (mode === "day") cursor.setDate(cursor.getDate() + 1)
        else if (mode === "week") cursor.setDate(cursor.getDate() + 7)
        else cursor.setMonth(cursor.getMonth() + 1)
    }
    return periods
}

function TrendChart({ periods, categories, rows, mode }) {
    const [hovered, setHovered] = useState(null)
    const data = useMemo(() => {
        const totals = new Map()
        for (const row of rows) totals.set(`${row.period}:${row.category_id}`, Number(row.amount))
        return categories.map(category => ({
            ...category,
            values: periods.map(period => totals.get(`${period}:${category.id}`) || 0),
        }))
    }, [categories, periods, rows])
    const maximum = Math.max(0, ...data.flatMap(item => item.values))
    const ceiling = maximum ? maximum * 1.12 : 1
    const x = index => periods.length <= 1 ? 450 : 48 + index * 804 / (periods.length - 1)
    const y = amount => 248 - amount / ceiling * 220
    const label = value => mode === "month" ? value.slice(0, 7) : mode === "week" ? `Từ ${value.slice(8, 10)}/${value.slice(5, 7)}` : `${value.slice(8, 10)}/${value.slice(5, 7)}`

    return <section className="rounded-xl border bg-card p-4 shadow-sm sm:p-6">
        <div className="mb-3 flex flex-wrap gap-3">
            {data.map((category, index) => <span key={category.id} className="inline-flex items-center gap-2 text-sm"><i className="size-2.5 rounded-full" style={{ background: colors[index % colors.length] }} />{category.name}</span>)}
        </div>
        {periods.length === 0 ? <p className="py-12 text-center text-sm text-muted-foreground">Chọn khoảng ngày hợp lệ để xem biểu đồ.</p> : <div className="overflow-x-auto">
            <svg viewBox="0 0 900 300" role="img" aria-label="Biểu đồ chi tiêu theo danh mục" className="h-72 min-w-[620px] w-full">
                {[0, 1, 2, 3, 4].map(step => { const value = ceiling * step / 4; const lineY = y(value); return <g key={step}>
                    <line x1="48" x2="860" y1={lineY} y2={lineY} stroke="currentColor" opacity=".13" strokeDasharray="4 4" />
                    <text x="42" y={lineY - 5} textAnchor="end" fontSize="11" fill="currentColor" opacity=".65">{new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 }).format(value)}</text>
                </g> })}
                {data.map((category, index) => <g key={category.id}>
                    <polyline fill="none" stroke={colors[index % colors.length]} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" points={category.values.map((value, i) => `${x(i)},${y(value)}`).join(" ")} />
                    {category.values.map((value, i) => <g key={periods[i]}>
                        <circle cx={x(i)} cy={y(value)} r="12" fill="transparent" className="cursor-crosshair" tabIndex={0}
                            aria-label={`${category.name}, ${label(periods[i])}: ${money(value)}`}
                            onPointerEnter={() => setHovered({ category, index, periodIndex: i, value })}
                            onPointerLeave={() => setHovered(null)}
                            onFocus={() => setHovered({ category, index, periodIndex: i, value })}
                            onBlur={() => setHovered(null)} />
                        <circle cx={x(i)} cy={y(value)} r="3.5" fill={colors[index % colors.length]} pointerEvents="none" />
                    </g>)}
                    <polyline fill="none" stroke="transparent" strokeWidth="14" pointerEvents="stroke" points={category.values.map((value, i) => `${x(i)},${y(value)}`).join(" ")}
                        onPointerMove={event => {
                            const bounds = event.currentTarget.ownerSVGElement.getBoundingClientRect()
                            const svgX = (event.clientX - bounds.left) / bounds.width * 900
                            const periodIndex = Math.max(0, Math.min(periods.length - 1, Math.round((svgX - 48) / 804 * (periods.length - 1))))
                            setHovered({ category, index, periodIndex, value: category.values[periodIndex] })
                        }} onPointerLeave={() => setHovered(null)} />
                </g>)}
                {hovered && <g pointerEvents="none">
                    <line x1={x(hovered.periodIndex)} x2={x(hovered.periodIndex)} y1="22" y2="250" stroke="currentColor" opacity=".22" strokeDasharray="4 4" />
                    <circle cx={x(hovered.periodIndex)} cy={y(hovered.value)} r="6" fill={colors[hovered.index % colors.length]} stroke="var(--card)" strokeWidth="2" />
                    <g transform={`translate(${Math.min(670, Math.max(50, x(hovered.periodIndex) - 90))},${Math.max(28, y(hovered.value) - 74)})`}>
                        <rect width="180" height="58" rx="8" fill="var(--popover)" stroke="var(--border)" />
                        <text x="12" y="21" fontSize="12" fontWeight="600" fill="var(--popover-foreground)">{hovered.category.name}</text>
                        <text x="12" y="43" fontSize="12" fill="var(--popover-foreground)">{label(periods[hovered.periodIndex])} · {money(hovered.value)}</text>
                    </g>
                </g>}
                {periods.filter((_, i) => periods.length < 14 || i % Math.ceil(periods.length / 10) === 0 || i === periods.length - 1).map(period => {
                    const index = periods.indexOf(period)
                    return <text key={period} x={x(index)} y="278" textAnchor="middle" fontSize="10" fill="currentColor" opacity=".75">{label(period)}</text>
                })}
            </svg>
        </div>}
    </section>
}

export default function BillTrackingPage() {
    const today = dateValue(new Date())
    const firstOfMonth = `${today.slice(0, 7)}-01`
    const [categories, setCategories] = useState([])
    const [selected, setSelected] = useState([])
    const [from, setFrom] = useState(firstOfMonth)
    const [to, setTo] = useState(today)
    const [period, setPeriod] = useState("week")
    const [result, setResult] = useState(null)
    const [loadingCategories, setLoadingCategories] = useState(true)
    const [categoryError, setError] = useState("")
    const query = useMemo(() => selected.length && from && to && from <= to
        ? { from_date: from, to_date: to, period, category_ids: selected }
        : null, [from, to, period, selected])
    const loading = Boolean(query && result?.query !== query)
    const rows = query && !loading ? result.rows : []
    const error = categoryError || (query && !loading ? result.error : "")

    useEffect(() => {
        let active = true
        api.get("category/all").then(response => {
            if (!active) return
            const expenses = (response.data.data || []).filter(category => category.type === "expense")
            setCategories(expenses)
            setSelected(expenses.slice(0, 1).map(category => Number(category.id)))
        }).catch(() => active && setError("Không tải được danh mục chi tiêu.")).finally(() => active && setLoadingCategories(false))
        return () => { active = false }
    }, [])

    useEffect(() => {
        if (!query) return
        let active = true
        api.get("transaction/category-trends", query)
            .then(response => active && setResult({ query, rows: response.data.data.rows || [] }))
            .catch(err => active && setResult({ query, rows: [], error: err.response?.data?.message || "Không tải được dữ liệu theo dõi." }))
        return () => { active = false }
    }, [query])

    const periods = useMemo(() => from && to && from <= to ? getPeriods(from, to, period) : [], [from, to, period])
    const selectedCategories = categories.filter(category => selected.includes(Number(category.id)))
    const totalByCategory = selectedCategories.map(category => ({
        ...category,
        amount: rows.filter(row => Number(row.category_id) === Number(category.id)).reduce((sum, row) => sum + Number(row.amount), 0),
    }))

    function toggleCategory(id) {
        setSelected(current => current.includes(Number(id)) ? current.filter(value => value !== Number(id)) : current.length < 20 ? [...current, Number(id)] : current)
    }

    return <main className="min-w-0 space-y-5">
        <header>
            <h1 className="text-2xl font-semibold">Theo dõi hóa đơn</h1>
            <p className="mt-1 text-sm text-muted-foreground">So sánh tiền điện, nước và các khoản chi theo thời gian trên cùng biểu đồ.</p>
        </header>
        <section className="grid gap-4 rounded-xl border bg-card p-4 shadow-sm md:grid-cols-3">
            <label className="grid gap-1 text-sm font-medium">Từ ngày<input className="h-10 rounded-lg border bg-background px-3" type="date" value={from} max={to} onChange={event => setFrom(event.target.value)} /></label>
            <label className="grid gap-1 text-sm font-medium">Đến ngày<input className="h-10 rounded-lg border bg-background px-3" type="date" value={to} min={from} onChange={event => setTo(event.target.value)} /></label>
            <label className="grid gap-1 text-sm font-medium">Gom theo<select className="h-10 rounded-lg border bg-background px-3" value={period} onChange={event => setPeriod(event.target.value)}><option value="day">Ngày</option><option value="week">Tuần</option><option value="month">Tháng</option></select></label>
            <fieldset className="space-y-2 md:col-span-3">
                <legend className="mb-2 text-sm font-semibold">Danh mục chi tiêu <span className="font-normal text-muted-foreground">(chọn tối đa 20)</span></legend>
                {loadingCategories ? <p className="text-sm text-muted-foreground">Đang tải danh mục…</p> : categories.length ? <div className="flex flex-wrap gap-2">{categories.map(category => {
                    const active = selected.includes(Number(category.id))
                    const disabled = !active && selected.length >= 20
                    return <button key={category.id} type="button" aria-pressed={active} disabled={disabled} onClick={() => toggleCategory(category.id)} className={`rounded-full border px-3 py-2 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground ${disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer hover:border-primary/60 hover:bg-primary/5"}`}>{category.name}</button>
                })}</div> : <p className="text-sm text-muted-foreground">Chưa có danh mục chi tiêu. <Link className="text-primary underline" to="/categories">Tạo danh mục</Link></p>}
            </fieldset>
        </section>
        {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {selected.length === 0 && categories.length > 0 ? <p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">Chọn ít nhất một danh mục để xem theo dõi.</p> : <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{totalByCategory.map((item, index) => <article key={item.id} className="rounded-xl border bg-card p-4 shadow-sm"><p className="truncate text-sm text-muted-foreground">{item.name}</p><p className="money-value mt-2 text-xl" style={{ color: colors[index % colors.length] }}>{money(item.amount)}</p><p className="mt-1 text-xs text-muted-foreground">Tổng trong khoảng đã chọn</p></article>)}</div>
            <TrendChart periods={periods} categories={selectedCategories} rows={rows} mode={period} />
            {loading && <p role="status" className="text-center text-sm text-muted-foreground">Đang cập nhật biểu đồ…</p>}
        </>}
    </main>
}
