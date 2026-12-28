import { useEffect, useRef, useState } from "react"
import { ImagePlus, LoaderCircle, Mic, MicOff, ScanLine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import apiService from "@/services/common"
import { quickExpense } from "./quickExpense"
import {
    normalizeVoiceEntry,
    receiptTextToQuickEntry,
    recognizeReceipt,
} from "./add-modal-helpers"

export default function TransactionQuickEntry({
    quick,
    onQuickChange,
    categories,
    onCategoryCreated,
    wallets,
    setValue,
    getValues,
    setAmountVersion,
    creating,
    onCreatingChange,
}) {
    const [quickError, setQuickError] = useState("")
    const [listening, setListening] = useState(false)
    const [scanningReceipt, setScanningReceipt] = useState(false)
    const [ocrProgress, setOcrProgress] = useState(0)
    const [receiptText, setReceiptText] = useState("")
    const voiceRef = useRef(null)
    const receiptInputRef = useRef(null)
    const parsed = quickExpense(quick, categories, wallets)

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
            if (transcript) onQuickChange(quick ? `${quick} ${normalizeVoiceEntry(transcript)}` : normalizeVoiceEntry(transcript))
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
        try {
            const text = await recognizeReceipt(file, setOcrProgress)
            setReceiptText(text)
            onQuickChange(receiptTextToQuickEntry(text))
        } catch (scanError) {
            setQuickError(scanError.message || "Không quét được ảnh hóa đơn. Vui lòng thử lại.")
        } finally {
            setScanningReceipt(false)
        }
    }

    async function applyQuick(create = false) {
        if (!parsed) return
        let category = parsed.category
        if (create) {
            onCreatingChange(true)
            try {
                const response = await apiService.post("category", {
                    name: parsed.suggestion, type: "expense", parent_id: 0,
                })
                category = response.data.data
                onCategoryCreated(category)
            } catch {
                setQuickError("Không tạo được danh mục. Bạn có thể chọn thủ công.")
                return
            } finally {
                onCreatingChange(false)
            }
        }
        setValue("date", new Date())
        setValue("amount", parsed.amount, { shouldValidate: true })
        setAmountVersion(version => version + 1)
        setValue("note", parsed.note, { shouldValidate: true })
        setValue("category_id", category ? String(category.id) : "")
        if (parsed.wallet) setValue("wallet_id", String(parsed.wallet.id), { shouldValidate: true })
        else if (!getValues("wallet_id") && wallets.length === 1) setValue("wallet_id", String(wallets[0].id))
        onQuickChange("")
        setQuickError(category ? "" : "Chọn danh mục chi bên dưới trước khi lưu.")
    }

    return (
        <div className="space-y-2 rounded-xl bg-muted/60 p-3">
            <FieldLabel htmlFor="quick-expense">Nhập nhanh khoản chi hôm nay</FieldLabel>
            <div className="flex gap-2">
                <Input id="quick-expense" placeholder="50k cafe hoặc đọc nội dung giao dịch" value={quick} maxLength={255}
                    disabled={creating} onChange={e => { onQuickChange(e.target.value); setQuickError("") }}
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
        </div>
    )
}
