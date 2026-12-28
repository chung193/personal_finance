import { useState } from "react"
import assistantAvatar from "../../assets/assistant-avatar.gif"
import { money, panel } from "./common"

const toneText = {
    POSITIVE: "text-emerald-700 dark:text-emerald-300",
    NEUTRAL: "text-amber-700 dark:text-amber-300",
    WARNING: "text-rose-700 dark:text-rose-300",
}

const toneDot = {
    POSITIVE: "bg-emerald-500",
    NEUTRAL: "bg-amber-500",
    WARNING: "bg-rose-500",
}

const toneBadge = {
    POSITIVE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
    NEUTRAL: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    WARNING: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
}

const percent = value => `${Math.round(value)}%`

export default function FinanceAssistant({ report }) {
    const [open, setOpen] = useState(false)
    const scoreTone = report.score >= 65 ? "POSITIVE" : report.score >= 50 ? "NEUTRAL" : "WARNING"

    if (!open) {
        return <button type="button" onClick={() => setOpen(true)}
            aria-label="Mở trợ lý tài chính cá nhân" title="Trợ lý tài chính cá nhân"
            className="grid size-12 cursor-pointer place-items-center rounded-full border bg-card text-2xl shadow-sm transition-transform hover:scale-105 active:scale-95">
            <span aria-hidden="true">🤖</span>
        </button>
    }

    return <section className={panel + " animate-in fade-in duration-300"} aria-label="Trợ lý tài chính cá nhân">
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
                <img src={assistantAvatar} alt="" aria-hidden="true"
                    className="size-12 shrink-0 rounded-full bg-muted/60 object-contain" />
                <div className="min-w-0">
                    <h2 className="font-semibold">Trợ lý tài chính cá nhân</h2>
                    <p className="text-sm text-muted-foreground">Đánh giá thu chi · {report.periodLabel}</p>
                </div>
            </div>
            <div className="flex items-center gap-2">
                {report.hasData && <div className={"grid size-14 shrink-0 place-items-center rounded-full text-center " + toneBadge[scoreTone]}>
                    <div>
                        <strong className="block text-lg leading-none tabular-nums">{report.score}</strong>
                        <span className="text-[10px]">/100</span>
                    </div>
                </div>}
                <button type="button" onClick={() => setOpen(false)}
                    aria-label="Thu gọn trợ lý tài chính cá nhân" title="Thu gọn"
                    className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted">
                    <span aria-hidden="true">✕</span>
                </button>
            </div>
        </div>

        {!report.hasData ? <p className="text-sm">{report.summary}</p> : <>
            <div className="flex flex-wrap items-center gap-2">
                <span className={"rounded-full px-2.5 py-1 text-sm font-medium " + toneBadge[scoreTone]}>{report.grade}</span>
                {report.savingsRate != null && <span className="text-sm text-muted-foreground">
                    Tiết kiệm {percent(report.savingsRate)}
                </span>}
            </div>
            <p className="text-sm">{report.summary}</p>

            {report.insights.length > 0 && <ul className="space-y-3 border-t pt-3">
                {report.insights.map(insight => <li key={insight.title} className="flex gap-2.5">
                    <i className={"mt-1.5 size-2 shrink-0 rounded-full " + toneDot[insight.tone]} />
                    <div className="min-w-0">
                        <p className="text-sm font-medium">{insight.title}</p>
                        <p className="text-sm break-words text-muted-foreground">{insight.detail}</p>
                    </div>
                </li>)}
            </ul>}

            {report.months.length > 0 && <div className="space-y-2 border-t pt-3">
                <h3 className="text-sm font-semibold">Đánh giá từng tháng</h3>
                <ul className="space-y-2">
                    {report.months.map(month => <li key={month.month} className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-sm font-medium">Tháng {Number(month.month.slice(-2))}</p>
                            <p className="text-xs text-muted-foreground">
                                Thu {money(month.income)} · Chi {money(month.expense)}
                                {month.savingsRate != null && " · Tiết kiệm " + percent(month.savingsRate)}
                            </p>
                        </div>
                        <span className={"text-sm font-medium " + toneText[month.tone]}>{month.label}</span>
                    </li>)}
                </ul>
            </div>}
        </>}
    </section>
}
