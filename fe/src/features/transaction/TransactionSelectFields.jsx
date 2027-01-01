import { useMemo, useState } from "react"
import { Controller } from "react-hook-form"
import { Check, CornerDownRight, Search, Tag, Wallet } from "lucide-react"
import { DynamicIcon } from "@/components/CategoryGlyph"
import { iconNames } from "@/utils/categoryIcons"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
} from "@/components/ui/select"
import { getWalletIconUrl } from "@/utils/walletIcons"
import { noEventValue } from "./add-modal-helpers"

function WalletIcon({ wallet }) {
    const iconSrc = getWalletIconUrl(wallet?.icon)

    return iconSrc
        ? <img src={iconSrc} alt="" className="size-4 shrink-0 object-contain" />
        : <Wallet aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
}

function CategoryIcon({ category }) {
    return iconNames.includes(category.icon)
        ? <DynamicIcon name={category.icon} aria-hidden="true" className="size-4 shrink-0" />
        : <Tag aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
}

export function WalletField({ control, errors, wallets }) {
    return (
        <Field>
            <FieldLabel htmlFor="transaction-wallet">Ví</FieldLabel>
            <Controller
                name="wallet_id"
                control={control}
                render={({ field }) => {
                    const selectedWallet = wallets.find(
                        (wallet) => String(wallet.id) === field.value
                    )

                    return (
                        <Select
                            value={field.value}
                            onValueChange={(value) => field.onChange(value ?? "")}
                            items={wallets.map((wallet) => ({
                                label: wallet.name,
                                value: String(wallet.id),
                            }))}
                        >
                            <SelectTrigger
                                id="transaction-wallet"
                                ref={field.ref}
                                onBlur={field.onBlur}
                                aria-invalid={Boolean(errors.wallet_id)}
                                className="w-full rounded"
                            >
                                {selectedWallet
                                    ? (
                                        <span className="flex items-center gap-2">
                                            <WalletIcon wallet={selectedWallet} />
                                            <span>{selectedWallet.name}</span>
                                        </span>
                                    )
                                    : <span className="text-muted-foreground">Chọn ví</span>}
                            </SelectTrigger>
                            <SelectContent className="rounded">
                                <SelectGroup>
                                    <SelectLabel>Ví</SelectLabel>
                                    {wallets.map((wallet) => (
                                        <SelectItem key={wallet.id} value={String(wallet.id)}>
                                            <span className="flex items-center gap-2">
                                                <WalletIcon wallet={wallet} />
                                                <span>{wallet.name}</span>
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    )
                }}
            />
            <FieldError errors={[errors.wallet_id]} />
        </Field>
    )
}

export function CategoryField({ control, errors, orderedCategories }) {
    const [categoryPickerOpen, setCategoryPickerOpen] = useState(false)
    const [categorySearch, setCategorySearch] = useState("")
    const filteredCategories = useMemo(() => {
        const normalize = (value) => String(value ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/đ/gi, "d")
            .toLocaleLowerCase("vi")
        const query = normalize(categorySearch.trim())

        return query
            ? orderedCategories.filter((category) => normalize(category.name).includes(query))
            : orderedCategories
    }, [categorySearch, orderedCategories])

    const closePicker = () => {
        setCategoryPickerOpen(false)
        setCategorySearch("")
    }

    return (
        <Field>
            <FieldLabel htmlFor="transaction-category">Danh mục</FieldLabel>
            <Controller
                name="category_id"
                control={control}
                render={({ field }) => {
                    const selectedCategory = orderedCategories.find(
                        (category) => String(category.id) === field.value
                    )

                    return (
                        <Popover
                            open={categoryPickerOpen}
                            onOpenChange={(open) => {
                                setCategoryPickerOpen(open)
                                if (!open) setCategorySearch("")
                            }}
                        >
                            <PopoverTrigger
                                render={
                                    <Button
                                        id="transaction-category"
                                        ref={field.ref}
                                        type="button"
                                        variant="outline"
                                        aria-haspopup="listbox"
                                        aria-expanded={categoryPickerOpen}
                                        aria-invalid={Boolean(errors.category_id)}
                                        className="w-full justify-between rounded font-normal"
                                        onBlur={field.onBlur}
                                    />
                                }
                            >
                                {selectedCategory
                                    ? (
                                        <span className="flex min-w-0 items-center gap-2">
                                            <CategoryIcon category={selectedCategory} />
                                            <span className="truncate">{selectedCategory.name}</span>
                                        </span>
                                    )
                                    : <span className="text-muted-foreground">Chọn danh mục</span>}
                            </PopoverTrigger>
                            <PopoverContent
                                align="start"
                                className="w-[var(--anchor-width)] rounded p-2"
                            >
                                <div className="relative">
                                    <Search aria-hidden="true" className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        autoFocus
                                        aria-label="Tìm danh mục"
                                        placeholder="Tìm danh mục..."
                                        value={categorySearch}
                                        onChange={(event) => setCategorySearch(event.target.value)}
                                        className="pl-8"
                                    />
                                </div>
                                <div role="listbox" aria-label="Danh mục" className="mt-2 max-h-60 overflow-y-auto">
                                    {filteredCategories.length > 0 ? filteredCategories.map((category) => {
                                        const isSelected = String(category.id) === field.value

                                        return (
                                            <button
                                                key={category.id}
                                                type="button"
                                                role="option"
                                                aria-selected={isSelected}
                                                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:outline-none"
                                                style={{ paddingLeft: `${0.5 + (category.depth ?? 0) * 0.75}rem` }}
                                                onClick={() => {
                                                    field.onChange(String(category.id))
                                                    closePicker()
                                                }}
                                            >
                                                {category.depth > 0 && (
                                                    <CornerDownRight
                                                        aria-hidden="true"
                                                        className="size-3.5 shrink-0 text-muted-foreground"
                                                    />
                                                )}
                                                <CategoryIcon category={category} />
                                                <span className="min-w-0 flex-1 truncate">{category.name}</span>
                                                {isSelected && <Check aria-hidden="true" className="size-4 shrink-0" />}
                                            </button>
                                        )
                                    }) : (
                                        <p className="px-2 py-3 text-center text-sm text-muted-foreground">
                                            Không tìm thấy danh mục.
                                        </p>
                                    )}
                                </div>
                            </PopoverContent>
                        </Popover>
                    )
                }}
            />
            <FieldError errors={[errors.category_id]} />
        </Field>
    )
}

export function EventField({ control, events, availableEvents }) {
    return (
        <Field>
            <FieldLabel htmlFor="transaction-event">Sự kiện</FieldLabel>
            <Controller
                name="event_id"
                control={control}
                render={({ field }) => {
                    const selectedEvent = events.find(
                        (event) => String(event.id) === field.value
                    )

                    return (
                        <Select
                            value={field.value || noEventValue}
                            onValueChange={(value) => field.onChange(
                                !value || value === noEventValue ? "" : value
                            )}
                            items={[
                                { label: "Không chọn", value: noEventValue },
                                ...availableEvents.map((event) => ({
                                    label: event.name,
                                    value: String(event.id),
                                })),
                            ]}
                        >
                            <SelectTrigger
                                id="transaction-event"
                                ref={field.ref}
                                onBlur={field.onBlur}
                                className="w-full rounded"
                            >
                                {selectedEvent
                                    ? `${selectedEvent.name}${selectedEvent.is_completed ? " (đã hoàn thành)" : ""}`
                                    : "Không chọn"}
                            </SelectTrigger>
                            <SelectContent className="rounded">
                                <SelectGroup>
                                    <SelectLabel>Sự kiện</SelectLabel>
                                    <SelectItem value={noEventValue}>Không chọn</SelectItem>
                                    {availableEvents.map((event) => (
                                        <SelectItem key={event.id} value={String(event.id)}>
                                            {event.name}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    )
                }}
            />
        </Field>
    )
}
