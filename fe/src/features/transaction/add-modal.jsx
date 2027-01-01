import {useTransactionOptions} from "./useTransactionOptions"
import {useTransactionSubmit} from "./useTransactionSubmit"
import {transactionSchema} from "./add-modal-helpers"
import { useState } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import { CalendarIcon, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Calendar } from "@/components/ui/calendar"
import { Textarea } from "@/components/ui/textarea"
import MoneyCalculatorInput from "./MoneyCalculatorInput"
import TransactionQuickEntry from "./TransactionQuickEntry"
import { CategoryField, EventField, WalletField } from "./TransactionSelectFields"
import { bi } from "@/lib/bilingual"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
export default function TransactionModal({ transaction, eventId, onSaved }) {
    const [quick, setQuick] = useState("")
    const [creating, setCreating] = useState(false)
    const [amountVersion, setAmountVersion] = useState(0)
    const [receiptQueue, setReceiptQueue] = useState([])

    function fillReceiptItem(item) {
        setValue("amount", item.amount, { shouldValidate: true })
        setAmountVersion(version => version + 1)
        setValue("note", item.description, { shouldValidate: true })
        setValue("category_id", item.category ? String(item.category.id) : "", { shouldValidate: true })
    }

    function startReceipt(receipt, split) {
        setQuick("")
        if (receipt.date) setValue("date", receipt.date)
        if (receipt.wallet) setValue("wallet_id", String(receipt.wallet.id), { shouldValidate: true })
        if (split) setReceiptQueue(receipt.items)
        fillReceiptItem(split ? receipt.items[0] : receipt.combined)
    }

    const isEditing = Boolean(transaction?.id)
    const {
        register,
        getValues,
        control,
        setValue,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(transactionSchema),
        defaultValues: {
            date: transaction?.date ? new Date(transaction.date) : new Date(),
            amount: transaction?.amount,
            wallet_id: transaction?.wallet_id == null ? "" : String(transaction.wallet_id),
            category_id: transaction?.category_id == null ? "" : String(transaction.category_id),
            event_id: transaction?.event_id == null
                ? eventId == null ? "" : String(eventId)
                : String(transaction.event_id),
            note: transaction?.note ?? "",
        },
    })

    const {categories,setCategories,events,sharedError,wallets,orderedCategories,availableEvents} =
        useTransactionOptions({transaction,eventId,setValue})
    const submitTransaction = useTransactionSubmit({
        transaction,onSaved,categories,receiptQueue,setReceiptQueue,fillReceiptItem,
    })

    return (
        <form noValidate onSubmit={handleSubmit(submitTransaction)}>
            <FieldGroup className="max-w-xl">
                {sharedError && <p role="alert">Chưa tải được ví chung. Mở lại mẫu để thử lại.</p>}
                {receiptQueue.length > 0 && <div className="space-y-2 rounded-xl bg-muted p-3">
                    <p role="status">Còn {receiptQueue.length} khoản. Kiểm tra số tiền, danh mục và ví rồi lưu từng khoản.</p>
                    {receiptQueue.length > 1 && <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => {
                        fillReceiptItem(receiptQueue[1])
                        setReceiptQueue(receiptQueue.slice(1))
                    }}>Bỏ qua khoản này</Button>}
                </div>}
                {!isEditing && !receiptQueue.length && (
                    <TransactionQuickEntry
                        quick={quick}
                        onQuickChange={setQuick}
                        categories={categories}
                        events={availableEvents}
                        onReceipt={startReceipt}
                        onCategoryCreated={(category) => setCategories(previous => [...previous, category])}
                        wallets={wallets}
                        setValue={setValue}
                        getValues={getValues}
                        setAmountVersion={setAmountVersion}
                        creating={creating}
                        onCreatingChange={setCreating}
                    />
                )}

                <Field>
                    <FieldLabel htmlFor="transaction-date">Ngày giao dịch</FieldLabel>
                    <Controller
                        name="date"
                        control={control}
                        render={({ field }) => (
                            <Popover>
                                <PopoverTrigger
                                    render={
                                        <Button
                                            type="button"
                                            variant="outline"
                                            aria-label="Chọn ngày giao dịch"
                                            aria-invalid={Boolean(errors.date)}
                                            className="w-full justify-start rounded text-left font-normal"
                                            onBlur={field.onBlur}
                                        />
                                    }
                                >
                                    <CalendarIcon aria-hidden="true" />
                                    {field.value
                                        ? format(field.value, "PPP", { locale: vi })
                                        : <span>Chọn ngày</span>}
                                </PopoverTrigger>
                                <PopoverContent className="w-auto rounded p-0" align="start">
                                    <Calendar
                                        mode="single"
                                        locale={vi}
                                        selected={field.value}
                                        onSelect={field.onChange}
                                    />
                                </PopoverContent>
                            </Popover>
                        )}
                    />
                    <FieldError errors={[errors.date]} />
                </Field>

                <Field>
                    <FieldLabel htmlFor="transaction-amount">Số tiền</FieldLabel>
                    <Controller
                        name="amount"
                        control={control}
                        render={({ field }) => (
                            <MoneyCalculatorInput
                                key={amountVersion} id="transaction-amount"
                                value={field.value}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                placeholder="Ví dụ: 150000 + 25000"
                                aria-invalid={Boolean(errors.amount)}
                            />
                        )}
                    />
                    <FieldError errors={[errors.amount]} />
                </Field>

                <Field>
                    <FieldLabel htmlFor="transaction-name">Ghi chú</FieldLabel>
                    <Textarea
                        className="h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                        id="transaction-name"
                        placeholder="Nhập ghi chú"
                        aria-invalid={Boolean(errors.note)}
                        {...register("note")}
                    />
                    <FieldError errors={[errors.note]} />
                </Field>

                <WalletField control={control} errors={errors} wallets={wallets} />

                <CategoryField control={control} errors={errors} orderedCategories={orderedCategories} />

                <EventField control={control} events={events} availableEvents={availableEvents} />

                <Button
                    type="submit"
                    disabled={isSubmitting || creating || Boolean(quick.trim())}
                >
                    {isSubmitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                    {isSubmitting ? bi("Đang lưu...", "Saving...") : isEditing ? bi("Cập nhật", "Update") : receiptQueue.length > 1 ? "Lưu và tiếp tục" : bi("Lưu", "Save")}
                </Button>
            </FieldGroup>
        </form>
    )
}
