import VoiceInput from "./VoiceInput";
import ReceiptPreview from "./ReceiptPreview";
import { useReceiptScanner } from "./useReceiptScanner";
import { useRef, useState } from "react";
import { ImagePlus, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import apiService from "@/services/common";
import { quickExpense, quickHints } from "./quickExpense";
export default function TransactionQuickEntry({
  quick,
  onQuickChange,
  categories,
  events,
  onReceipt,
  onCategoryCreated,
  wallets,
  setValue,
  getValues,
  setAmountVersion,
  creating,
  onCreatingChange,
}) {
  const [quickError, setQuickError] = useState("");
  const scanner = useReceiptScanner({ categories, wallets, onQuickChange, setQuickError });
  const { scanningReceipt, scanReceipt } = scanner;
  const receiptInputRef = useRef(null);
  const parsed = quickExpense(quick, categories, wallets, events);
  const hints = !parsed && quick.trim() ? quickHints(quick, categories, events) : null;
  const suggestions = parsed?.alternatives ?? hints?.matches;
  const event = parsed?.event ?? hints?.event;

  async function applyQuick(create = false) {
    if (!parsed) return;
    let category = parsed.category;
    if (create) {
      onCreatingChange(true);
      try {
        const response = await apiService.post("category", {
          name: parsed.suggestion,
          type: "expense",
          parent_id: 0,
        });
        category = response.data.data;
        onCategoryCreated(category);
      } catch {
        setQuickError("Không tạo được danh mục. Bạn có thể chọn thủ công.");
        return;
      } finally {
        onCreatingChange(false);
      }
    }
    setValue("date", new Date());
    setValue("amount", parsed.amount, { shouldValidate: true });
    setAmountVersion((version) => version + 1);
    setValue("note", parsed.note, { shouldValidate: true });
    setValue("category_id", category ? String(category.id) : "");
    if (parsed.event) setValue("event_id", String(parsed.event.id));
    if (parsed.wallet) setValue("wallet_id", String(parsed.wallet.id), { shouldValidate: true });
    else if (!getValues("wallet_id") && wallets.length === 1) setValue("wallet_id", String(wallets[0].id));
    onQuickChange("");
    setQuickError(
      category ? "" : `Chọn danh mục ${parsed.type === "income" ? "thu" : "chi"} bên dưới trước khi lưu.`,
    );
  }

  return (
    <div className="space-y-2 rounded-xl bg-muted/60 p-3">
      <FieldLabel htmlFor="quick-expense">Nhập nhanh giao dịch hôm nay</FieldLabel>
      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer">Nói thế nào?</summary>
        <p>
          Bấm micro và nói một giao dịch: “Ăn trưa năm mươi nghìn”, “Chi tám mươi nghìn đổ xăng Tiền mặt” hoặc
          “Thu hai triệu lương”.
        </p>
        <p>
          Mặc định là chi. Đọc tên sự kiện trước tên ví ở cuối câu. Kiểm tra kết quả rồi chọn Điền vào mẫu và
          Lưu.
        </p>
      </details>
      <div className="flex gap-2">
        <Input
          id="quick-expense"
          placeholder="50k cafe hoặc cafe 50000"
          value={quick}
          maxLength={255}
          disabled={creating}
          onChange={(e) => {
            onQuickChange(e.target.value);
            setQuickError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              applyQuick();
            }
          }}
        />
        <VoiceInput onQuickChange={onQuickChange} setQuickError={setQuickError} />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Quét ảnh hóa đơn"
          title="Quét ảnh hóa đơn"
          disabled={scanningReceipt}
          onClick={() => receiptInputRef.current?.click()}
        >
          {scanningReceipt ? <LoaderCircle className="animate-spin" /> : <ImagePlus />}
        </Button>
        <input
          ref={receiptInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            void scanReceipt(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      <ReceiptPreview scanner={scanner} onReceipt={onReceipt} />
      {quick && (
        <p className="text-sm" aria-live="polite">
          {parsed
            ? (parsed.type === "income" ? "Thu " : "Chi ") +
              parsed.amount.toLocaleString("vi-VN") +
              " đ · " +
              (parsed.category?.name || "Chưa chọn danh mục") +
              (parsed.wallet ? ` · Ví: ${parsed.wallet.name}` : "")
            : "Nhập số tiền và nội dung, ví dụ 50000 cafe."}
          {suggestions?.length > 0 && (
            <span className="block">
              Gợi ý:{" "}
              {suggestions
                .slice(0, 4)
                .map((item) => item.name)
                .join(" · ")}
            </span>
          )}
          {event && <span className="block">Sự kiện: {event.name}</span>}
        </p>
      )}
      {parsed && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={creating} onClick={() => applyQuick()}>
            Điền vào mẫu
          </Button>
          {!parsed.category && parsed.suggestion && (
            <Button type="button" variant="outline" disabled={creating} onClick={() => applyQuick(true)}>
              Tạo “{parsed.suggestion}” và điền
            </Button>
          )}
        </div>
      )}
      {quickError && <p role="alert">{quickError}</p>}
    </div>
  );
}
