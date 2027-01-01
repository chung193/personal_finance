import { useEffect, useState } from "react"
import { Bell, RefreshCw } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import apiService from "@/services/common"
import { useLanguage } from "@/providers/languageContext"

export default function NotificationsPage() {
  const { language, t } = useLanguage()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    apiService.get("notifications/summary").then(response => {
      if (!active) return
      setError("")
      setNotifications(response.data.data.notifications ?? [])
    }).catch(() => {
      if (active) setError(language === "en" ? "Could not load notifications. Please try again." : "Không tải được thông báo. Vui lòng thử lại.")
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [language, revision])
  const load = () => {
    setLoading(true)
    setError("")
    setRevision(value => value + 1)
  }
  return <main className="mx-auto w-full max-w-4xl space-y-5 p-4 md:p-8">
    <header className="flex items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">{t("notifications")}</h1><p className="mt-1 text-sm text-muted-foreground">{language === "en" ? "Budget alerts and account reminders" : "Cảnh báo ngân sách và nhắc việc tài khoản"}</p></div><Button variant="outline" onClick={load} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}/>{language === "en" ? "Refresh" : "Làm mới"}</Button></header>
    {error && <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">{error}</div>}
    {!loading && !error && notifications.length === 0 && <div className="rounded-xl border bg-card p-10 text-center"><Bell className="mx-auto mb-3 h-8 w-8 text-muted-foreground"/><p className="text-sm text-muted-foreground">{t("noNotifications")}</p></div>}
    <div className="space-y-3">{notifications.map((item) => <article key={item.id} className="rounded-xl border bg-card p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{item.title}</h2><p className="mt-1 text-sm text-muted-foreground">{item.message}</p>{item.month && <p className="mt-2 text-xs text-muted-foreground">{language === "en" ? "Month" : "Tháng"}: {item.month}</p>}</div>{item.type === "budget" && <span className="shrink-0 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">{language === "en" ? "Budget" : "Ngân sách"}</span>}</div>{item.type === "budget" && <Link className="mt-3 inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline" to={`/budgets?month=${encodeURIComponent(item.month || "")}`}>{language === "en" ? "Open this month's budget" : "Mở ngân sách tháng này"}</Link>}</article>)}</div>
  </main>
}
