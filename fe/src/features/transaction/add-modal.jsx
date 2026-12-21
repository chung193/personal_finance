import { quickExpense } from "./quickExpense"
import { useState, useEffect, useMemo, useRef } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import { CalendarIcon, Check, CornerDownRight, LoaderCircle, Search, Tag, Wallet, Mic, MicOff, ScanLine, ImagePlus } from "lucide-react"
import { DynamicIcon, iconNames } from "lucide-react/dynamic"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Calendar } from "@/components/ui/calendar"
import { useGlobalContext } from "@/providers/globalContext"
import apiService from "@/services/common"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { orderCategoriesAsTree } from "@/features/category/category-tree"
import MoneyCalculatorInput from "./MoneyCalculatorInput"
import { bi } from "@/lib/bilingual"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { getStoredAuthUser } from "@/utils/auth"
import { getWalletIconUrl } from "@/utils/walletIcons"
import { formatMoney } from "@/utils/common"
import { createWorker } from "tesseract.js"

const noEventValue = "__no_event__"

const spokenDigits = { khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, nham: 5, sau: 6, bay: 7, tam: 8, chin: 9 }

function spokenNumber(tokens) {
    let total = 0
    let current = 0
    for (const token of tokens) {
        if (token in spokenDigits) current = spokenDigits[token]
        else if (/^\d+(?:[.,]\d+)?$/.test(token)) current = Number(token.replace(",", "."))
        else if (token === "tram") { total += (current || 1) * 100; current = 0 }
        else if (token === "muoi") { total += current ? current * 10 : 10; current = 0 }
        else if (["le", "linh"].includes(token)) continue
        else return null
    }
    return total + current
}

function normalizeVoiceEntry(value) {
    const clean = value.toLowerCase().trim().replace(/^(?:(?:mình|tôi)\s+)?(?:đã\s+)?(?:chi|thu)\s+/u, "")
    const originalTokens = clean.split(/\s+/)
    const tokens = originalTokens.map((token) => token.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
    const end = tokens.findIndex((token) => ["trieu", "tr", "nghin", "ngan", "k", "dong", "vnd"].includes(token))
    if (end < 0) return clean
    let amount = 0
    let group = []
    for (const token of tokens.slice(0, end + 1)) {
        if (["trieu", "tr"].includes(token)) {
            const value = spokenNumber(group)
            if (value == null) return text
            amount += value * 1000000
            group = []
        } else if (["nghin", "ngan", "k"].includes(token)) {
            const value = spokenNumber(group)
            if (value == null) return text
            amount += value * 1000
            group = []
        } else if (["dong", "vnd"].includes(token)) {
            const value = spokenNumber(group)
            if (value == null) return text
            amount += value
            group = []
        } else {
            group.push(token)
        }
    }
    if (group.length) amount += spokenNumber(group) || 0
    return amount > 0 ? `${Math.round(amount)} ${originalTokens.slice(end + 1).join(" ")}`.trim() : clean
}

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

const transactionSchema = z.object({
    date: z.date(),
    amount: z.coerce.number().positive("Số tiền phải lớn hơn 0"),
    wallet_id: z.string().min(1, "Vui lòng chọn ví"),
    category_id: z.string().min(1, "Vui lòng chọn danh mục"),
    event_id: z.string(),
    note: z.string().trim().min(1, "Vui lòng nhập ghi chú").max(255, "Ghi chú không được vượt quá 255 ký tự"),
})

function getCategories() {
    return apiService.get("category/all")
        .then(res => res.data.data)
}

function getEvents() {
    return apiService.get("event/all")
        .then(res => res.data.data)
}

async function getWallets() {
    const [own, shared] = await Promise.all([
        apiService.get("wallet/all"),
        apiService.get("families/wallets").catch(() => null),
    ])
    const common = shared?.data.data.map(wallet => ({
        ...wallet, name: "Chung · " + wallet.family_name + " · " + wallet.name,
    }))
    return { wallets: [...own.data.data, ...(common ?? [])], unavailable: !shared }
}



export default function TransactionModal({ transaction, eventId, onSaved }) {
    const [categories, setCategories] = useState([])
    const [categoryPickerOpen, setCategoryPickerOpen] = useState(false)
    const [categorySearch, setCategorySearch] = useState("")
    const [events, setEvents] = useState([])
    const [sharedError, setSharedError] = useState(false)
    const [wallets, setWallets] = useState([])
    const [quick, setQuick] = useState("")
    const [quickError, setQuickError] = useState("")
    const [creating, setCreating] = useState(false)
    const [amountVersion, setAmountVersion] = useState(0)
    const [listening, setListening] = useState(false)
    const [scanningReceipt, setScanningReceipt] = useState(false)
    const [ocrProgress, setOcrProgress] = useState(0)
    const [receiptText, setReceiptText] = useState("")
    const voiceRef = useRef(null)
    const receiptInputRef = useRef(null)
    const parsed = quickExpense(quick, categories, wallets)
    const orderedCategories = useMemo(() => orderCategoriesAsTree(categories), [categories])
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
    const availableEvents = useMemo(() => events.filter((event) => !event.is_completed), [events])

    useEffect(() => () => voiceRef.current?.stop(), [])

    function startVoiceInput() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!SpeechRecognition) {
            setQuickError("Trình duyệt chưa hỗ trợ nhập giọng nói. Anh có thể dùng Chrome hoặc Edge bản mới.")
            return
        }
        setQuickError("")
        const recognition = new SpeechRecognition()
        recognition.lang = "vi-VN"
        recognition.interimResults = false
        recognition.maxAlternatives = 1
        recognition.onresult = (event) => {
            const transcript = event.results?.[0]?.[0]?.transcript?.trim()
            if (transcript) setQuick((current) => current ? `${current} ${normalizeVoiceEntry(transcript)}` : normalizeVoiceEntry(transcript))
        }
        recognition.onerror = () => setQuickError("Không nhận được giọng nói. Kiểm tra quyền micro rồi thử lại.")
        recognition.onend = () => setListening(false)
        voiceRef.current = recognition
        setListening(true)
        recognition.start()
    }

    async function scanReceipt(file) {
        if (!file) return
        if (!file.type.startsWith("image/")) {
            setQuickError("Vui lòng chọn ảnh hóa đơn.")
            return
        }
        if (file.size > 10 * 1024 * 1024) {
            setQuickError("Ảnh hóa đơn cần nhỏ hơn 10 MB.")
            return
        }
        setScanningReceipt(true)
        setOcrProgress(0)
        setQuickError("")
        setReceiptText("")
        let worker
        try {
            worker = await createWorker("vie+eng", undefined, {
                logger: (progress) => {
                    if (progress.status === "recognizing text") setOcrProgress(Math.round((progress.progress || 0) * 100))
                },
            })
            const { data } = await worker.recognize(file)
            const text = data.text.trim()
            if (!text) throw new Error("Không đọc được chữ trong ảnh. Thử ảnh rõ và đủ sáng hơn.")
            setReceiptText(text)
            const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
            const totalLine = [...lines].reverse().find((line) => /(t[oổ]ng|c[oộ]ng|thanh to[aá]n|ph[aả]i tr[aả]|total|amount due|grand total)/i.test(line))
            const amountSource = totalLine || lines[lines.length - 1] || ""
            const numbers = [...amountSource.matchAll(/\d[\d.,\s]{1,15}/g)].map(([value]) => Number(value.replace(/\D/g, "")))
                .filter((value) => Number.isSafeInteger(value) && value > 0 && value <= 999999999999)
            if (numbers.length) setQuick(`${numbers[numbers.length - 1]} hóa đơn`)
            else setQuick(text.replace(/\s+/g, " ").slice(0, 255))
        } catch (scanError) {
            setQuickError(scanError.message || "Không quét được ảnh hóa đơn. Vui lòng thử lại.")
        } finally {
            await worker?.terminate()
            setScanningReceipt(false)
        }
    }

    const isEditing = Boolean(transaction?.id)
    const { closeModal, setModalLoading, showConfirm, showNotification } = useGlobalContext()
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


    useEffect(() => {
        let isActive = true

        async function loadData() {
            try {
                const [categoriesData, eventsData, walletsData] = await Promise.all([
                    getCategories(),
                    getEvents(),
                    getWallets(),
                ])

                if (!isActive) return

                setCategories(categoriesData)
                setEvents(eventsData)
                setWallets(walletsData.wallets)
                setSharedError(walletsData.unavailable)

                if (
                    !isEditing &&
                    eventId != null &&
                    !eventsData.some((event) => String(event.id) === String(eventId) && !event.is_completed)
                ) {
                    setValue("event_id", "")
                }

                if (isEditing) {
                    setValue("date", new Date(transaction.date))
                }
            } catch (error) {
                if (!isActive) return

                console.error(error)
                showNotification("Không thể tải dữ liệu", "Vui lòng thử lại.", "error")
            } finally {
                if (isActive) setModalLoading(false)
            }
        }

        void loadData()

        return () => {
            isActive = false
        }
        // The modal loads once on mount; provider callbacks are recreated each render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])


    const saveTransaction = async (values, userId) => {
        const payload = {
            date: format(values.date, "yyyy-MM-dd"),
            amount: values.amount,
            wallet_id: Number(values.wallet_id),
            category_id: Number(values.category_id),
            event_id: values.event_id ? Number(values.event_id) : null,
            note: values.note,
            name: values.note,
            ...(isEditing ? {} : { user_id: userId }),
        }

        setModalLoading(true)
        try {
            if (isEditing) {
                await apiService.put(`transaction/${transaction.id}`, payload)
            } else {
                await apiService.post("transaction", payload)
            }

            closeModal()
            showNotification(
                "Thành công",
                isEditing ? "Đã cập nhật giao dịch." : "Đã thêm giao dịch mới.",
                "success"
            )
            await onSaved?.()
        } catch (error) {
            const errors = error.response?.data?.errors
            const validationMessage = errors && typeof errors === "object"
                ? Object.values(errors).flat().find((message) => typeof message === "string")
                : undefined
            const message = validationMessage
                ?? error.response?.data?.message
                ?? `Không thể ${isEditing ? "cập nhật" : "thêm"} giao dịch. Vui lòng thử lại.`

            showNotification(`${isEditing ? "Cập nhật" : "Thêm"} giao dịch thất bại`, message, "error")
        } finally {
            setModalLoading(false)
        }
    }

    const submitTransaction = async (values) => {
        let user
        try {
            user = getStoredAuthUser()
        } catch {
            showNotification("Phiên đăng nhập không hợp lệ", "Vui lòng đăng nhập lại rồi thử lại.", "error")
            return
        }

        const userId = Number(user?.id)
        if (
            !Number.isSafeInteger(userId) ||
            userId <= 0 ||
            typeof user?.token !== "string" ||
            !user.token ||
            typeof user?.token_type !== "string" ||
            !user.token_type.trim()
        ) {
            showNotification("Chưa đăng nhập", "Vui lòng đăng nhập lại rồi thử lại.", "error")
            return
        }

        const selectedCategory = categories.find(
            (category) => String(category.id) === values.category_id
        )
        if (selectedCategory?.type !== "expense") {
            await saveTransaction(values, userId)
            return
        }

        const month = format(values.date, "yyyy-MM")
        try {
            const response = await apiService.get("budget", { month })
            const budget = (response.data.data.budgets ?? []).find(
                (item) => String(item.category_id) === values.category_id
            )
            if (!budget) {
                await saveTransaction(values, userId)
                return
            }

            let spentBefore = Number(budget.spent ?? 0)
            const originalCategoryId = transaction?.category_id ?? transaction?.category?.id
            const originalCategory = categories.find(
                (category) => String(category.id) === String(originalCategoryId)
            )
            const originalIsExpense = originalCategory?.type === "expense"
                || transaction?.category?.type === "expense"
            if (
                isEditing &&
                originalIsExpense &&
                String(originalCategoryId) === values.category_id &&
                String(transaction.date).slice(0, 7) === month
            ) {
                spentBefore = Math.max(0, spentBefore - Number(transaction.amount || 0))
            }

            const limit = Number(budget.amount)
            const spentAfter = spentBefore + Number(values.amount)
            if (spentAfter > limit) {
                const exceededBy = spentAfter - limit
                showConfirm(
                    "Khoản chi vượt ngân sách",
                    `Sau khi lưu, danh mục ${selectedCategory.name} sẽ chi ${formatMoney(spentAfter)} đ, vượt ngân sách ${formatMoney(exceededBy)} đ. Bạn vẫn muốn lưu giao dịch?`,
                    () => {
                        void saveTransaction(values, userId)
                    }
                )
                return
            }

            await saveTransaction(values, userId)
        } catch (error) {
            console.error(error)
            showNotification(
                "Không thể kiểm tra ngân sách",
                error.response?.data?.message ?? "Vui lòng thử lại trước khi lưu giao dịch.",
                "error"
            )
        }
    }

    async function applyQuick(create = false) {
        if (!parsed) return
        let category = parsed.category
        if (create) {
            setCreating(true)
            try {
                const response = await apiService.post("category", {
                    name: parsed.suggestion, type: "expense", parent_id: 0,
                })
                category = response.data.data
                setCategories(previous => [...previous, category])
            } catch {
                setQuickError("Không tạo được danh mục. Bạn có thể chọn thủ công.")
                return
            } finally {
                setCreating(false)
            }
        }
        setValue("date", new Date())
        setValue("amount", parsed.amount, { shouldValidate: true })
        setAmountVersion(version => version + 1)
        setValue("note", parsed.note, { shouldValidate: true })
        setValue("category_id", category ? String(category.id) : "")
        if (parsed.wallet) setValue("wallet_id", String(parsed.wallet.id), { shouldValidate: true })
        else if (!getValues("wallet_id") && wallets.length === 1) setValue("wallet_id", String(wallets[0].id))
        setQuick("")
        setQuickError(category ? "" : "Chọn danh mục chi bên dưới trước khi lưu.")
    }

    return (
        <form noValidate onSubmit={handleSubmit(submitTransaction)}>
            <FieldGroup className="max-w-xl">
                {sharedError && <p role="alert">Chưa tải được ví chung. Mở lại mẫu để thử lại.</p>}
                {!isEditing && <div className="space-y-2 rounded-xl bg-muted/60 p-3">
                    <FieldLabel htmlFor="quick-expense">Nhập nhanh khoản chi hôm nay</FieldLabel>
                    <div className="flex gap-2">
                    <Input id="quick-expense" placeholder="50k cafe hoặc đọc nội dung giao dịch" value={quick} maxLength={255}
                        disabled={creating} onChange={e => { setQuick(e.target.value); setQuickError("") }}
                        onKeyDown={e => {
                            if (e.key === "Enter") { e.preventDefault(); applyQuick() }
                        }} />
                    <Button type="button" variant={listening ? "destructive" : "outline"} size="icon" aria-label={listening ? "Dừng nhập giọng nói" : "Nhập bằng giọng nói"} title={listening ? "Dừng ghi âm" : "Nhập bằng giọng nói"} onClick={() => listening ? voiceRef.current?.stop() : startVoiceInput()}>{listening ? <MicOff /> : <Mic />}</Button>
                    <Button type="button" variant="outline" size="icon" aria-label="Quét ảnh hóa đơn" title="Quét ảnh hóa đơn" disabled={scanningReceipt} onClick={() => receiptInputRef.current?.click()}>{scanningReceipt ? <LoaderCircle className="animate-spin" /> : <ImagePlus />}</Button>
                    <input ref={receiptInputRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={event => { void scanReceipt(event.target.files?.[0]); event.target.value = "" }} />
                    </div>
                    {scanningReceipt && <p className="text-xs text-muted-foreground" role="status"><ScanLine className="mr-1 inline size-3" />Đang nhận dạng hóa đơn… {ocrProgress}%</p>}
                    {receiptText && <details className="text-xs text-muted-foreground"><summary className="cursor-pointer">Nội dung nhận dạng từ ảnh</summary><pre className="mt-1 whitespace-pre-wrap font-sans">{receiptText}</pre></details>}
                    {quick && <p className="text-sm" aria-live="polite">{parsed
                        ? parsed.amount.toLocaleString("vi-VN") + " đ · " + (parsed.category?.name || "Chưa chọn danh mục") + (parsed.wallet ? ` · Ví: ${parsed.wallet.name}` : "")
                        : "Nhập số tiền và nội dung, ví dụ 50k cafe."}</p>}
                    {parsed && <div className="flex flex-wrap gap-2">
                        <Button type="button" disabled={creating} onClick={() => applyQuick()}>Điền vào mẫu</Button>
                        {!parsed.category && parsed.suggestion && <Button type="button" variant="outline" disabled={creating}
                            onClick={() => applyQuick(true)}>Tạo “{parsed.suggestion}” và điền</Button>}
                    </div>}
                    {quickError && <p role="alert">{quickError}</p>}
                </div>}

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
                                                            setCategoryPickerOpen(false)
                                                            setCategorySearch("")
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

                <Button
                    type="submit"
                    disabled={isSubmitting || creating || Boolean(quick.trim())}
                >
                    {isSubmitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                    {isSubmitting ? bi("Đang lưu...", "Saving...") : isEditing ? bi("Cập nhật", "Update") : bi("Lưu", "Save")}
                </Button>
            </FieldGroup>
        </form>
    )
}
