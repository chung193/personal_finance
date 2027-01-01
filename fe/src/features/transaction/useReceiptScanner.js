import { useState } from "react";
import { parseReceipt } from "./receipt";
import { recognizeReceipt } from "./add-modal-helpers";
export function useReceiptScanner({ categories, wallets, onQuickChange, setQuickError }) {
  const [scanningReceipt, setScanningReceipt] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [receiptText, setReceiptText] = useState("");
  const [receipt, setReceipt] = useState(null);
  async function scanReceipt(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setQuickError("Vui lòng chọn ảnh hóa đơn.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setQuickError("Ảnh hóa đơn cần nhỏ hơn 10 MB.");
      return;
    }
    setScanningReceipt(true);
    setOcrProgress(0);
    setQuickError("");
    setReceiptText("");
    setReceipt(null);
    try {
      const text = await recognizeReceipt(file, setOcrProgress);
      setReceiptText(text);
      const result = parseReceipt(text, categories, wallets);
      if (!result.combined.amount)
        setQuickError("Chưa đọc được số tiền. Hãy kiểm tra ảnh hoặc nhập thủ công.");
      else {
        onQuickChange("");
        setReceipt(result);
      }
    } catch (scanError) {
      setQuickError(scanError.message || "Không quét được ảnh hóa đơn. Vui lòng thử lại.");
    } finally {
      setScanningReceipt(false);
    }
  }
  return { scanningReceipt, ocrProgress, receiptText, receipt, setReceipt, scanReceipt };
}
