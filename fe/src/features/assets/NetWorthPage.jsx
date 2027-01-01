import { useEffect, useMemo, useState } from "react"
import { RefreshCw, TrendingUp, Coins, CircleDollarSign } from "lucide-react"
import apiService from "@/services/common"
import { getTotalWalletBalance } from "@/features/analytics/financeAnalytics"
import { getStoredAuthUser } from "@/utils/auth"
import { Button } from "@/components/ui/button"

const assets = [
  { id: "gold", name: "Vàng thế giới", code: "XAU", unit: "gram", metal: true },
  { id: "silver", name: "Bạc thế giới", code: "XAG", unit: "gram", metal: true },
  ...[["usd", "Đô la Mỹ", "USD"], ["eur", "Euro", "EUR"], ["jpy", "Yên Nhật", "JPY"], ["cny", "Nhân dân tệ", "CNY"], ["aud", "Đô la Úc", "AUD"], ["sgd", "Đô la Singapore", "SGD"]]
    .map(([id, name, code]) => ({ id, name, code, unit: code, metal: false })),
]
const fmt = (n) => Number(n || 0).toLocaleString("vi-VN", { maximumFractionDigits: 0 }) + " ₫"
const dateString = (date) => date.toISOString().slice(0, 10)
const storeKey = () => `net-worth-assets-v1-${getStoredAuthUser()?.id ?? "default"}`
const loadHoldings = () => {
  try { return JSON.parse(localStorage.getItem(storeKey()) || "{}") } catch { return {} }
}
async function getJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" } })
  if (!response.ok) throw new Error(`Không thể tải dữ liệu giá (${response.status}).`)
  return response.json()
}

function AssetChart({ points, language }) {
  const [hovered, setHovered] = useState(null)
  if (points.length < 2) return <div className="flex h-52 items-center justify-center text-sm text-muted-foreground">{language === "en" ? "Not enough history to draw a chart." : "Chưa đủ dữ liệu lịch sử để vẽ biểu đồ."}</div>
  const values = points.map((point) => point.value)
  const low = Math.min(...values), high = Math.max(...values), span = high - low || 1
  const pointAt = (point, index) => ({ x: index / (points.length - 1) * 100, y: 100 - ((point.value - low) / span) * 88 - 6 })
  const coordinates = points.map((point, index) => { const position = pointAt(point, index); return `${position.x},${position.y}` }).join(" ")
  const active = hovered == null ? null : points[hovered]
  return <div className="relative h-52 w-full">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible" role="img" aria-label={language === "en" ? "Asset price history chart" : "Biểu đồ lịch sử giá tài sản"}>
      <defs><linearGradient id="worth-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity=".25"/><stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0"/></linearGradient></defs>
      <polygon points={`0,100 ${coordinates} 100,100`} fill="url(#worth-fill)" />
      <polyline points={coordinates} fill="none" stroke="hsl(var(--primary))" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={coordinates} fill="none" stroke="transparent" strokeWidth="10" vectorEffect="non-scaling-stroke" pointerEvents="stroke"
        onPointerMove={event => {
          const bounds = event.currentTarget.ownerSVGElement.getBoundingClientRect()
          setHovered(Math.max(0, Math.min(points.length - 1, Math.round((event.clientX - bounds.left) / bounds.width * (points.length - 1)))))
        }} onPointerLeave={() => setHovered(null)} />
      {active && <line x1={pointAt(active, hovered).x} x2={pointAt(active, hovered).x} y1="6" y2="94" stroke="currentColor" opacity=".3" strokeDasharray="2 2" />}
      {points.map((point, index) => { const position = pointAt(point, index); return <g key={point.date}>
        <circle cx={position.x} cy={position.y} r="5" fill="transparent" stroke="transparent" strokeWidth="8" tabIndex={0}
          aria-label={`${point.date}: ${fmt(point.value)}`}
          onPointerEnter={() => setHovered(index)} onPointerLeave={() => setHovered(null)}
          onFocus={() => setHovered(index)} onBlur={() => setHovered(null)}>
          <title>{point.date} · {fmt(point.value)}</title>
        </circle>
        {hovered === index && <circle cx={position.x} cy={position.y} r="2.7" fill="hsl(var(--primary))" stroke="hsl(var(--background))" strokeWidth="1" pointerEvents="none" />}
      </g> })}
    </svg>
    {active && <div className="pointer-events-none absolute left-1/2 top-1 z-10 -translate-x-1/2 rounded-md border bg-popover/95 px-3 py-2 text-center text-xs text-popover-foreground shadow-md">
      <strong className="block">{active.date}</strong><span className="money-value">{fmt(active.value)} / {language === "en" ? "unit" : "đơn vị"}</span>
    </div>}
    <div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>{points[0].date}</span><span>{points.at(-1).date}</span></div>
  </div>
}

export default function NetWorthPage() {
  const [language, setLanguage] = useState(localStorage.getItem("finance-language") || "vi")
  const [holdings, setHoldings] = useState(loadHoldings)
  const [quotes, setQuotes] = useState(() => {
    try { return JSON.parse(localStorage.getItem("net-worth-quotes")) ?? {} }
    catch { return {} }
  })
  const [walletTotal, setWalletTotal] = useState(0)
  const [walletLoaded, setWalletLoaded] = useState(false)
  const [period, setPeriod] = useState(7)
  const [selected, setSelected] = useState("gold")
  const [history, setHistory] = useState([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState("")
  const en = language === "en"

  useEffect(() => {
    const onLanguage = () => setLanguage(localStorage.getItem("finance-language") || "vi")
    window.addEventListener("storage", onLanguage)
    const timer = window.setInterval(onLanguage, 1000)
    return () => {
      window.removeEventListener("storage", onLanguage)
      window.clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    localStorage.setItem(storeKey(), JSON.stringify(holdings))
  }, [holdings])
  useEffect(() => {
    apiService
      .get("wallet/balances")
      .then(({ data }) => {
        setWalletTotal(getTotalWalletBalance(data.data ?? []))
      })
      .catch(() => {})
      .finally(() => setWalletLoaded(true))
  }, [])

  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    async function loadQuotes() {
      try {
        const fxRows = await getJson(
          "https://api.frankfurter.dev/v2/rates?base=USD&quotes=VND,EUR,JPY,CNY,AUD,SGD",
        )
        const rate = (code) => fxRows.find((row) => row.quote === code)?.rate
        const usdVnd = rate("VND")
        if (!usdVnd)
          throw new Error(
            en ? "USD/VND reference rate is unavailable." : "Chưa có tỷ giá tham chiếu USD/VND.",
          )
        const next = { usd: { price: usdVnd, asOf: fxRows[0]?.date } }
        for (const code of ["EUR", "JPY", "CNY", "AUD", "SGD"])
          if (rate(code)) next[code.toLowerCase()] = { price: usdVnd / rate(code), asOf: fxRows[0]?.date }
        try {
          const metalData = await getJson("https://alyawmgold.com/api/v1/spot/latest?country=USD")
          for (const id of ["gold", "silver"]) {
            const usdGram = metalData.metals?.[id]?.units?.gram
            if (usdGram)
              next[id] = {
                price: usdGram * usdVnd,
                asOf: metalData.metals?.[id]?.quoteRecordedAtUtc || fxRows[0]?.date,
              }
          }
        } catch {
          /* FX quotes remain available if the metals provider is temporarily down. */
        }
        if (!active) return
        setQuotes(next)
        setError("")
        localStorage.setItem("net-worth-quotes", JSON.stringify(next))
      } catch (e) {
        if (active)
          setError(e.message || (en ? "Price data could not be loaded." : "Không tải được dữ liệu giá."))
      } finally {
        if (active) setBusy(false)
      }
    }
    void loadQuotes()
    return () => { active = false }
  }, [en, revision])
  const refresh = () => {
    setBusy(true)
    setError("")
    setRevision(value => value + 1)
  }

  useEffect(() => {
    const asset = assets.find((item) => item.id === selected)
    const to = new Date(), from = new Date(to); from.setDate(to.getDate() - (period - 1))
    let cancelled = false
    const load = async () => {
      try {
        let points
        if (!asset.metal) {
          const rows = await getJson(`https://api.frankfurter.dev/v2/rates?base=${asset.code}&quotes=VND&from=${dateString(from)}&to=${dateString(to)}`)
          points = rows.map((row) => ({ date: row.date, value: row.rate }))
        } else {
          const [metal, fx] = await Promise.all([
            getJson(`https://alyawmgold.com/api/v1/history?metal=${asset.code}&interval=daily&from=${dateString(from)}&to=${dateString(to)}&limit=40`),
            getJson(`https://api.frankfurter.dev/v2/rates?base=USD&quotes=VND&from=${dateString(from)}&to=${dateString(to)}`),
          ])
          const fxRows = fx.map((row) => [row.date, row.rate]).sort(([a], [b]) => a.localeCompare(b))
          points = (metal.data || []).flatMap((row) => {
            const usdVnd = fxRows.filter(([date]) => date <= row.date).at(-1)?.[1]
            return usdVnd && row.average ? [{ date: row.date, value: row.average / 31.1034768 * usdVnd }] : []
          })
        }
        if (!cancelled) setHistory(points.sort((a, b) => a.date.localeCompare(b.date)))
      } catch { if (!cancelled) setHistory([]) }
    }
    void load(); return () => { cancelled = true }
  }, [selected, period])

  const netWorth = useMemo(() => walletTotal + assets.reduce((sum, asset) => sum + (Number(holdings[asset.id]) || 0) * (quotes[asset.id]?.price || 0), 0), [walletTotal, holdings, quotes])
  const changePercent = history.length > 1 ? ((history.at(-1).value / history[0].value) - 1) * 100 : null
  const chosen = assets.find((asset) => asset.id === selected)
  return <main className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight">{en ? "Net worth" : "Tài sản ròng"}</h1><p className="mt-1 text-sm text-muted-foreground">{en ? "Track precious metals and foreign currency at indicative reference prices." : "Theo dõi vàng, bạc và ngoại tệ theo giá tham chiếu."}</p></div><Button variant="outline" onClick={refresh} disabled={busy}><RefreshCw className={`mr-2 h-4 w-4 ${busy ? "animate-spin" : ""}`}/>{en ? "Refresh prices" : "Cập nhật giá"}</Button></header>
    {error && <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">{error}</div>}
    <section className="grid gap-4 md:grid-cols-3">
      <div className="rounded-xl border bg-card p-5 shadow-sm md:col-span-2"><div className="flex items-center gap-2 text-sm text-muted-foreground"><TrendingUp size={17}/>{en ? "Estimated total net worth" : "Tổng tài sản ước tính"}</div><div className="money-value mt-3 text-3xl">{fmt(netWorth)}</div><p className="mt-2 text-xs text-muted-foreground">{en ? "Wallet balances" : "Số dư ví"}: <span className="money-value">{walletLoaded ? fmt(walletTotal) : "…"}</span> · {en ? "Includes tracked holdings" : "Đã gồm tài sản đã khai báo"}</p></div>
      <div className="rounded-xl border bg-card p-5 shadow-sm"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Coins size={17}/>{en ? "Tracked assets" : "Tài sản theo dõi"}</div><div className="mt-3 text-3xl font-bold">{assets.filter((asset) => Number(holdings[asset.id]) > 0).length}</div><p className="mt-2 text-xs text-muted-foreground">{en ? "Holdings are saved in this browser for your account." : "Số lượng được lưu trên trình duyệt theo tài khoản."}</p></div>
    </section>
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,1fr)]">
      <div className="rounded-xl border bg-card p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{chosen.name} · {en ? "price history" : "biến động giá"}</h2><p className="mt-1 text-sm text-muted-foreground">{quotes[selected] ? `${fmt(quotes[selected].price)} / ${chosen.unit}` : (en ? "Price unavailable" : "Chưa có giá")}{changePercent != null && <span className={`ml-2 ${changePercent >= 0 ? "text-emerald-600" : "text-red-600"}`}>{changePercent >= 0 ? "+" : ""}{changePercent.toFixed(2)}%</span>}</p></div><div className="flex rounded-lg bg-muted p-1">{[[7, en ? "Week" : "Tuần"], [30, en ? "Month" : "Tháng"]].map(([days, label]) => <button key={days} onClick={() => setPeriod(days)} className={`rounded-md px-3 py-1.5 text-sm ${period === days ? "bg-background shadow-sm" : "text-muted-foreground"}`}>{label}</button>)}</div></div>
        <div className="mt-5"><AssetChart points={history} language={language}/></div><p className="mt-3 text-xs text-muted-foreground">{en ? "Reference prices in VND per unit. " : "Giá tham chiếu VND trên mỗi đơn vị. "}<a className="underline" href="https://alyawmgold.com/" target="_blank" rel="noreferrer">AlyawmGold</a> · <a className="underline" href="https://frankfurter.dev/" target="_blank" rel="noreferrer">Frankfurter</a></p>
      </div>
      <div className="rounded-xl border bg-card p-5 shadow-sm"><div className="mb-4 flex items-center gap-2"><CircleDollarSign size={18}/><h2 className="font-semibold">{en ? "My holdings" : "Tài sản của tôi"}</h2></div><div className="max-h-[440px] space-y-3 overflow-y-auto pr-1">{assets.map((asset) => <label key={asset.id} className={`block rounded-lg border p-3 ${selected === asset.id ? "border-primary/50 bg-primary/5" : ""}`}><span className="flex cursor-pointer items-start justify-between gap-2" onClick={() => setSelected(asset.id)}><span><span className="block text-sm font-medium">{en ? ({gold:"Gold",silver:"Silver",usd:"US Dollar",eur:"Euro",jpy:"Japanese Yen",cny:"Chinese Yuan",aud:"Australian Dollar",sgd:"Singapore Dollar"}[asset.id]) : asset.name}</span><span className="text-xs text-muted-foreground">{asset.code} · {quotes[asset.id] ? `${fmt(quotes[asset.id].price)}/${asset.unit}` : (en ? "Loading price…" : "Đang tải giá…")}</span></span><span className="text-right text-xs text-muted-foreground">{fmt((Number(holdings[asset.id]) || 0) * (quotes[asset.id]?.price || 0))}</span></span><span className="mt-2 flex items-center gap-2"><input aria-label={`${en ? "Quantity" : "Số lượng"} ${asset.name}`} type="number" min="0" step="0.0001" value={holdings[asset.id] ?? ""} onChange={(event) => setHoldings((current) => ({ ...current, [asset.id]: event.target.value }))} placeholder="0" className="h-9 w-full rounded-md border bg-background px-3 text-sm"/><span className="w-12 text-xs text-muted-foreground">{asset.unit}</span></span></label>)}</div></div>
    </section>
    <p className="text-xs text-muted-foreground">{en ? "Prices are indicative spot and reference rates; actual buy and sell prices may include spreads, premiums and fees." : "Giá hiển thị là giá giao ngay và tỷ giá tham chiếu; giá mua bán thực tế có thể khác do chênh lệch, phí và phụ phí."}</p>
  </main>
}
