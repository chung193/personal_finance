import { CalendarIcon, ChevronDown, CornerDownRight, Tag } from "lucide-react"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import { NumericFormat } from "react-number-format"
import { Collapsible } from "@base-ui/react/collapsible"
import { DynamicIcon } from "@/components/CategoryGlyph"
import { iconNames } from "@/utils/categoryIcons"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { bi } from "@/lib/bilingual"
import { allCategoriesValue, parseFilterDate } from "./transactionFilters"

function DateFilter({ id, label, value, onChange, disabled }) {
    const selectedDate = parseFilterDate(value)

    return (
        <label className="space-y-1 text-sm">
            <span className="font-medium">{label}</span>
            <Popover>
                <PopoverTrigger
                    render={
                        <Button
                            id={id}
                            type="button"
                            variant="outline"
                            aria-label={label}
                            className="w-full justify-start rounded text-left font-normal"
                        />
                    }
                >
                    <CalendarIcon aria-hidden="true" />
                    {selectedDate
                        ? format(selectedDate, "PPP", { locale: vi })
                        : <span>Chọn ngày</span>}
                </PopoverTrigger>
                <PopoverContent className="w-auto rounded p-0" align="start">
                    <Calendar
                        mode="single"
                        locale={vi}
                        selected={selectedDate}
                        disabled={disabled}
                        onSelect={(date) => onChange(date ? format(date, "yyyy-MM-dd") : "")}
                    />
                </PopoverContent>
            </Popover>
        </label>
    )
}

const inputClass = "h-9 w-full rounded border border-input bg-background px-2.5 text-foreground"
const amountInputClass = "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"

export default function TransactionFilterPanel({
    filtersOpen,
    onOpenChange,
    filterForm,
    wallets,
    categories,
    events,
    updateFilter,
    applyFilters,
    clearFilters,
}) {
    const fromDate = parseFilterDate(filterForm.from_date)
    const toDate = parseFilterDate(filterForm.to_date)

    return (
        <Collapsible.Root
            open={filtersOpen}
            onOpenChange={(open) => onOpenChange(open)}
            className="app-panel p-4"
        >
            <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-card-foreground">{bi("Bộ lọc giao dịch", "Transaction filters")}</h2>
                <Collapsible.Trigger
                    render={
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                        />
                    }
                >
                    <ChevronDown
                        aria-hidden="true"
                        className={`transition-transform ${filtersOpen ? "rotate-180" : ""}`}
                    />
                    {filtersOpen ? bi("Thu gọn", "Collapse") : bi("Mở bộ lọc", "Open filters")}
                </Collapsible.Trigger>
            </div>
            <Collapsible.Panel id="transaction-filter-fields">
                <form onSubmit={applyFilters} className="mt-4 space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="space-y-1 text-sm">
                            <span className="font-medium">Mã giao dịch</span>
                            <Input
                                value={filterForm.transaction_code}
                                onChange={(event) => updateFilter("transaction_code", event.target.value.toUpperCase())}
                                placeholder="Ví dụ: GD-20261224-A1B2"
                                className="font-mono uppercase"
                            />
                        </label>
                        <label className="space-y-1 text-sm">
                            <span className="font-medium">Ghi chú</span>
                            <Input value={filterForm.note} onChange={(event) => updateFilter("note", event.target.value)} placeholder="Tìm trong ghi chú" />
                        </label>
                        <label className="space-y-1 text-sm">
                            <span className="font-medium">Loại giao dịch</span>
                            <select value={filterForm.type} onChange={(event) => updateFilter("type", event.target.value)} className={inputClass}>
                                <option value="">Tất cả thu chi</option><option value="expense">Khoản chi</option><option value="income">Khoản thu</option>
                            </select>
                        </label>
                        <DateFilter
                            id="transaction-filter-from-date"
                            label="Từ ngày"
                            value={filterForm.from_date}
                            disabled={toDate
                                ? { after: toDate }
                                : undefined}
                            onChange={(value) => updateFilter("from_date", value)}
                        />
                        <DateFilter
                            id="transaction-filter-to-date"
                            label="Đến ngày"
                            value={filterForm.to_date}
                            disabled={fromDate
                                ? { before: fromDate }
                                : undefined}
                            onChange={(value) => updateFilter("to_date", value)}
                        />
                        <label className="space-y-1 text-sm">
                            <span className="font-medium">Ví</span>
                            <select
                                value={filterForm.wallet_id}
                                onChange={(event) => updateFilter("wallet_id", event.target.value)}
                                className={inputClass}
                            >
                                <option value="">Tất cả ví</option>
                                {wallets.map((wallet) => (
                                    <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
                                ))}
                            </select>
                        </label>
                        <div className="space-y-1 text-sm">
                            <label htmlFor="transaction-filter-category" className="font-medium">
                                Danh mục
                            </label>
                            <Select
                                value={filterForm.category_id || allCategoriesValue}
                                onValueChange={(value) => updateFilter(
                                    "category_id",
                                    value === allCategoriesValue ? "" : value ?? ""
                                )}
                                items={[
                                    { label: "Tất cả danh mục", value: allCategoriesValue },
                                    ...categories.map((category) => ({
                                        label: category.name,
                                        value: String(category.id),
                                    })),
                                ]}
                            >
                                <SelectTrigger id="transaction-filter-category" className="w-full rounded">
                                    <SelectValue placeholder="Tất cả danh mục" />
                                </SelectTrigger>
                                <SelectContent className="max-h-72 rounded">
                                    <SelectItem value={allCategoriesValue}>Tất cả danh mục</SelectItem>
                                    <SelectGroup>
                                        <SelectLabel>Danh mục</SelectLabel>
                                        {categories.map((category) => (
                                            <SelectItem key={category.id} value={String(category.id)}>
                                                <span
                                                    className="flex items-center gap-2"
                                                    style={{ paddingLeft: `${(category.depth ?? 0) * 0.75}rem` }}
                                                >
                                                    {category.depth > 0 && (
                                                        <CornerDownRight
                                                            aria-hidden="true"
                                                            className="size-3.5 shrink-0 text-muted-foreground"
                                                        />
                                                    )}
                                                    {iconNames.includes(category.icon)
                                                        ? <DynamicIcon name={category.icon} aria-hidden="true" className="size-4 shrink-0" />
                                                        : <Tag aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
                                                    <span>{category.name}</span>
                                                </span>
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </div>
                        <label className="space-y-1 text-sm">
                            <span className="font-medium">Sự kiện</span>
                            <select
                                value={filterForm.event_id}
                                onChange={(event) => updateFilter("event_id", event.target.value)}
                                className={inputClass}
                            >
                                <option value="">Tất cả sự kiện</option>
                                {events.map((event) => (
                                    <option key={event.id} value={event.id}>{event.name}</option>
                                ))}
                            </select>
                        </label>
                        <label className="space-y-1 text-sm">
                            <span className="font-medium">Số tiền từ</span>
                            <NumericFormat
                                customInput={Input}
                                value={filterForm.min_amount}
                                thousandSeparator=","
                                decimalScale={0}
                                allowNegative={false}
                                onValueChange={(values) => updateFilter("min_amount", values.value)}
                                placeholder="Không giới hạn"
                                className={amountInputClass}
                            />
                        </label>
                        <label className="space-y-1 text-sm">
                            <span className="font-medium">Số tiền đến</span>
                            <NumericFormat
                                customInput={Input}
                                value={filterForm.max_amount}
                                thousandSeparator=","
                                decimalScale={0}
                                allowNegative={false}
                                onValueChange={(values) => updateFilter("max_amount", values.value)}
                                placeholder="Không giới hạn"
                                className={amountInputClass}
                            />
                        </label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button type="submit">
                            {bi("Áp dụng lọc", "Apply filters")}
                        </Button>
                        <Button type="button" variant="outline" className="rounded" onClick={clearFilters}>
                            {bi("Xóa bộ lọc", "Clear filters")}
                        </Button>
                    </div>
                </form>
            </Collapsible.Panel>
        </Collapsible.Root>
    )
}
