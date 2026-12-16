import { money, panel } from "./common"

export default function Summary({ income, expense }) {
    return <section className="grid gap-3 sm:grid-cols-3">
        {[["Tổng thu", income, "text-emerald-600"], ["Tổng chi", expense, "text-rose-600"],
            ["Còn lại", income - expense, "text-foreground"]].map(([label, value, color]) =>
            <div className={panel} key={label}>
                <p className="text-sm text-muted-foreground">{label}</p>
                <strong className={"text-xl tabular-nums " + color}>{money(value)}</strong>
            </div>)}
    </section>
}
