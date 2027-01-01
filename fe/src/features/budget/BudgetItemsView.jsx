import { CornerDownRight, Tags, Trash2 } from "lucide-react"
import { DynamicIcon } from "@/components/CategoryGlyph"
import { iconNames } from "@/utils/categoryIcons"
import { NumericFormat } from "react-number-format"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatMoney } from "@/utils/common"
import { bi } from "@/lib/bilingual"

function resolveBudgetItem(item, categories) {
    const category = categories.find(
        (entry) => String(entry.id) === String(item.category_id)
    ) ?? item.category
    return {
        category,
        iconName: category?.icon,
        remaining: Number(item.amount) - Number(item.spent ?? 0),
    }
}

function CategoryLabel({ category }) {
    return (
        <>
            {category?.depth > 0 && (
                <CornerDownRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            )}
            {iconNames.includes(category?.icon)
                ? <DynamicIcon name={category.icon} aria-hidden="true" className="size-4 shrink-0" />
                : <Tags aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
        </>
    )
}

function BudgetAmountInput({ item, category, onChange, className }) {
    return (
        <NumericFormat
            customInput={Input}
            value={item.amount}
            thousandSeparator=","
            decimalScale={0}
            allowNegative={false}
            onValueChange={(values) => onChange(item.category_id, values.value)}
            aria-label={`Ngân sách ${category?.name ?? ""}`}
            className={className}
        />
    )
}

function MobileBudgetCards({ budgets, categories, updateBudgetAmount, removeBudget }) {
    return (
        <div className="space-y-3 md:hidden">
            {budgets.map((item) => {
                const { category, remaining } = resolveBudgetItem(item, categories)

                return (
                    <article key={item.category_id} className="app-panel min-w-0 space-y-3 p-3">
                        <div className="flex min-w-0 items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2">
                                <CategoryLabel category={category} />
                                <span className="min-w-0 break-words font-medium">{category?.name ?? "Danh mục không tồn tại"}</span>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="shrink-0 rounded text-rose-700 hover:text-rose-800 dark:text-rose-300"
                                aria-label={`Bỏ ngân sách ${category?.name ?? ""}`}
                                onClick={() => removeBudget(item.category_id)}
                            >
                                <Trash2 aria-hidden="true" />
                                Bỏ
                            </Button>
                        </div>
                        <label className="block space-y-1 text-sm">
                            <span className="text-xs text-muted-foreground">Ngân sách</span>
                            <BudgetAmountInput
                                item={item}
                                category={category}
                                onChange={updateBudgetAmount}
                                className="h-9 w-full"
                            />
                        </label>
                        <div className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
                            <div>
                                <p className="text-xs text-muted-foreground">Đã chi</p>
                                <p className="money-expense mt-1">{formatMoney(item.spent)} đ</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Còn lại</p>
                                <p className={`mt-1 ${remaining < 0 ? "money-expense" : "money-income"}`}>
                                    {formatMoney(remaining)} đ
                                </p>
                            </div>
                        </div>
                    </article>
                )
            })}
        </div>
    )
}

function DesktopBudgetTable({ budgets, categories, updateBudgetAmount, removeBudget }) {
    return (
        <div className="app-panel hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-sm">
                <thead className="border-b border-border bg-muted/50 text-left">
                    <tr>
                        <th className="px-4 py-3 font-medium">{bi("Danh mục", "Category")}</th>
                        <th className="px-4 py-3 font-medium">{bi("Ngân sách", "Budget")}</th>
                        <th className="px-4 py-3 font-medium">{bi("Đã chi", "Spent")}</th>
                        <th className="px-4 py-3 font-medium">{bi("Còn lại", "Remaining")}</th>
                        <th className="px-4 py-3 text-right font-medium">{bi("Thao tác", "Actions")}</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {budgets.map((item) => {
                        const { category, remaining } = resolveBudgetItem(item, categories)

                        return (
                            <tr key={item.category_id}>
                                <td className="px-4 py-3">
                                    <div
                                        className="flex items-center gap-2"
                                        style={{ paddingLeft: `${(category?.depth ?? 0) * 1.25}rem` }}
                                    >
                                        <CategoryLabel category={category} />
                                        <span>{category?.name ?? "Danh mục không tồn tại"}</span>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <BudgetAmountInput
                                        item={item}
                                        category={category}
                                        onChange={updateBudgetAmount}
                                        className="h-9 w-40"
                                    />
                                </td>
                                <td className="money-expense px-4 py-3">{formatMoney(item.spent)} đ</td>
                                <td className={`px-4 py-3 ${remaining < 0 ? "money-expense" : "money-income"}`}>
                                    {formatMoney(remaining)} đ
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="rounded text-rose-700 hover:text-rose-800 dark:text-rose-300"
                                        aria-label={`Bỏ ngân sách ${category?.name ?? ""}`}
                                        onClick={() => removeBudget(item.category_id)}
                                    >
                                        <Trash2 aria-hidden="true" />
                                        {bi("Bỏ", "Remove")}
                                    </Button>
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}

export default function BudgetItemsView(props) {
    return (
        <>
            <MobileBudgetCards {...props} />
            <DesktopBudgetTable {...props} />
        </>
    )
}
