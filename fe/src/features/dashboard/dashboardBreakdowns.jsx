import { useState } from "react"
import { Activity, Wallet } from "lucide-react"
import { DynamicIcon } from "@/components/CategoryGlyph"
import { iconNames } from "@/utils/categoryIcons"
import { formatMoney } from "@/utils/common"
import { getWalletIconUrl } from "@/utils/walletIcons"
import { typePresentation } from "./dashboardAnalytics"

export function IconForEntry({ entry, kind }) {
    if (kind === "wallet") {
        const iconSrc = getWalletIconUrl(entry.icon)
        return iconSrc
            ? <img src={iconSrc} alt="" className="size-5 shrink-0 object-contain" />
            : <Wallet aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
    }

    return iconNames.includes(entry.icon)
        ? <DynamicIcon name={entry.icon} aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        : <Activity aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
}

function BreakdownList({ kind, label, entries, total, type }) {
    const presentation = typePresentation[type]
    const shownEntries = entries.slice(0, 6)

    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
                <h3 className={`text-sm font-semibold ${presentation.textClassName}`}>{label}</h3>
                <span className={type === "expense" ? "money-expense text-xs" : "money-income text-xs"}>{formatMoney(total)} đ</span>
            </div>
            {shownEntries.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có khoản {presentation.label.toLowerCase()}.</p>
            ) : (
                <ul className="space-y-3">
                    {shownEntries.map((entry) => {
                        const percent = total > 0 ? (entry.amount / total) * 100 : 0
                        return (
                            <li key={entry.id}>
                                <div className="flex items-center gap-2">
                                    <IconForEntry entry={entry} kind={kind} />
                                    <span className="min-w-0 flex-1 truncate text-sm" title={entry.name}>
                                        {entry.name}
                                    </span>
                                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                        {percent.toFixed(0)}%
                                    </span>
                                    <span className={kind === "expense" ? "money-expense shrink-0 text-sm" : "money-income shrink-0 text-sm"}>
                                        {formatMoney(entry.amount)} đ
                                    </span>
                                </div>
                                <div
                                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
                                    role="progressbar"
                                    aria-label={`${label} ${entry.name}`}
                                    title={`${entry.name}: ${formatMoney(entry.amount)} đ (${percent.toFixed(0)}%)`}
                                    aria-valuenow={Math.round(percent)}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                >
                                    <div
                                        className={`h-full rounded-full ${presentation.className}`}
                                        style={{ width: `${Math.min(100, percent)}%` }}
                                    />
                                </div>
                            </li>
                        )
                    })}
                    {entries.length > shownEntries.length && (
                        <li className="text-xs text-muted-foreground">
                            Còn {entries.length - shownEntries.length} mục khác
                        </li>
                    )}
                </ul>
            )}
        </section>
    )
}

function PieBreakdownCard({ label, entries, total, type }) {
    const [hoveredSegment, setHoveredSegment] = useState(null)
    const colors = [
        "var(--chart-1)",
        "var(--chart-2)",
        "var(--chart-3)",
        "var(--chart-4)",
        "var(--chart-5)",
    ]
    const safeTotal = Math.max(0, Number(total) || 0)
    const segments = entries
        .filter((entry) => Number(entry.amount) > 0)
        .slice(0, 5)
        .map((entry, index) => ({ ...entry, color: colors[index] }))
    const shownTotal = segments.reduce((sum, entry) => sum + Number(entry.amount), 0)
    const otherAmount = Math.max(0, safeTotal - shownTotal)

    if (otherAmount > 0) {
        segments.push({
            id: `other-${type}`,
            name: "Khác",
            amount: otherAmount,
            color: "var(--muted-foreground)",
        })
    }

    const circumference = 2 * Math.PI * 36
    let offset = 0

    return (
        <section className="min-w-0 rounded-lg border border-border bg-background/60 p-3">
            <div className="min-w-0">
                <h3 className={`text-sm font-semibold ${typePresentation[type].textClassName}`}>{label}</h3>
                <p className="mt-1 text-sm tabular-nums text-muted-foreground">
                    Tổng {typePresentation[type].label.toLowerCase()}: <strong className={type === "expense" ? "money-expense" : "money-income"}>{formatMoney(safeTotal)} đ</strong>
                </p>
            </div>
            <div className="mt-3 flex min-w-0 flex-col items-center gap-3 sm:flex-row sm:gap-3">
                <div className="relative size-28 shrink-0 sm:size-32">
                    <svg
                        viewBox="0 0 100 100"
                        className="size-full -rotate-90"
                        role="img"
                        aria-label={`Biểu đồ ${label.toLocaleLowerCase("vi")}`}
                    >
                        <circle
                            cx="50"
                            cy="50"
                            r="36"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="22"
                            className="text-muted"
                        />
                        {safeTotal > 0 && segments.map((segment) => {
                            const length = (Number(segment.amount) / safeTotal) * circumference
                            const segmentOffset = offset
                            offset += length

                            return (
                                <circle
                                    key={segment.id}
                                    cx="50"
                                    cy="50"
                                    r="36"
                                    fill="none"
                                    stroke={segment.color}
                                    strokeWidth="22"
                                    strokeDasharray={`${length} ${circumference - length}`}
                                    strokeDashoffset={-segmentOffset}
                                    tabIndex={0}
                                    role="button"
                                    aria-label={`${segment.name}: ${formatMoney(segment.amount)} đ`}
                                    onPointerEnter={() => setHoveredSegment(segment)}
                                    onPointerLeave={() => setHoveredSegment(null)}
                                    onFocus={() => setHoveredSegment(segment)}
                                    onBlur={() => setHoveredSegment(null)}
                                ><title>{segment.name} · {formatMoney(segment.amount)} đ · {(Number(segment.amount) / safeTotal * 100).toFixed(0)}%</title></circle>
                            )
                        })}
                    </svg>
                    {hoveredSegment && <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 w-max max-w-36 -translate-x-1/2 -translate-y-1/2 rounded-md border bg-popover/95 px-2 py-1.5 text-center text-xs text-popover-foreground shadow-md">
                        <strong className="block truncate">{hoveredSegment.name}</strong>
                        <span className={type === "expense" ? "money-expense" : "money-income"}>{formatMoney(hoveredSegment.amount)} đ</span>
                    </div>}
                </div>

                <ul className="w-full min-w-0 flex-1 space-y-2 sm:w-auto">
                    {segments.length > 0 ? segments.map((segment) => {
                        const percent = safeTotal > 0 ? (Number(segment.amount) / safeTotal) * 100 : 0
                        return (
                            <li key={segment.id} className="flex min-w-0 items-center gap-2 text-xs">
                                <span
                                    aria-hidden="true"
                                    className="size-2.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: segment.color }}
                                />
                                <span className="min-w-0 flex-1 truncate" title={segment.name}>{segment.name}</span>
                                <span className="shrink-0 tabular-nums text-muted-foreground">{percent.toFixed(0)}%</span>
                                <span className={type === "expense" ? "money-expense shrink-0" : "money-income shrink-0"}>{formatMoney(segment.amount)} đ</span>
                            </li>
                        )
                    }) : (
                        <li className="text-sm text-muted-foreground">Chưa có dữ liệu.</li>
                    )}
                </ul>
            </div>
        </section>
    )
}

export default function BreakdownPanel({ title, kind, income, expense, incomeTotal, expenseTotal }) {
    return (
        <section className="space-y-5 rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold">{title}</h2>
            {kind === "category" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                    <PieBreakdownCard
                        label="Chi theo danh mục"
                        entries={expense}
                        total={expenseTotal}
                        type="expense"
                    />
                    <PieBreakdownCard
                        label="Thu theo danh mục"
                        entries={income}
                        total={incomeTotal}
                        type="income"
                    />
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2">
                    <BreakdownList
                        kind={kind}
                        label="Chi tiêu"
                        entries={expense}
                        total={expenseTotal}
                        type="expense"
                    />
                    <BreakdownList
                        kind={kind}
                        label="Thu nhập"
                        entries={income}
                        total={incomeTotal}
                        type="income"
                    />
                </div>
            )}
        </section>
    )
}
