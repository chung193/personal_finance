import { money, panel } from "./common"

export default function Summary({ income, expense }) {
    return <section className="grid gap-3 sm:grid-cols-3">
        {[["Tổng thu", income, "money-income"], ["Tổng chi", expense, "money-expense"],
            ["Còn lại", income - expense, income - expense < 0 ? "money-expense" : "money-value"]].map(([label, value, color]) =>
            <div className={panel} key={label}>
                <p className="text-sm text-muted-foreground">{label}</p>
                <strong className={"text-xl tabular-nums " + color}>{money(value)}</strong>
            </div>)}
    </section>
}
