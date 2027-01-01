import { ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function ReceiptPreview({ scanner, onReceipt }) {
  const { scanningReceipt, ocrProgress, receiptText, receipt, setReceipt } = scanner;
  return (
    <>
      {scanningReceipt && (
        <p className="text-xs text-muted-foreground" role="status">
          <ScanLine className="mr-1 inline size-3" />
          Đang nhận dạng hóa đơn… {ocrProgress}%
        </p>
      )}
      {receiptText && (
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer">Nội dung nhận dạng từ ảnh</summary>
          <pre className="mt-1 whitespace-pre-wrap font-sans">{receiptText}</pre>
        </details>
      )}
      {receipt && (
        <div className="space-y-2 text-sm">
          <strong>
            {receipt.combined.description} · {receipt.combined.amount.toLocaleString("vi-VN")} đ
          </strong>
          {receipt.items.map((item, i) => (
            <p key={i}>
              {item.description} · {item.amount.toLocaleString("vi-VN")} đ ·{" "}
              {item.category?.name ?? "Chọn danh mục"}
            </p>
          ))}
          {receipt.wallet && <p>Ví gợi ý: {receipt.wallet.name}</p>}
          {!receipt.total && (
            <p role="alert">Chưa đọc được tổng hóa đơn. Kiểm tra tổng các dòng trước khi lưu.</p>
          )}
          {receipt.total && receipt.items.length > 0 && receipt.sum !== receipt.total && (
            <p role="alert">
              Tổng các dòng ({receipt.sum.toLocaleString("vi-VN")} đ) khác tổng hóa đơn. Kiểm tra lại trước
              khi lưu.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => {
                onReceipt(receipt, false);
                setReceipt(null);
              }}
            >
              Nhập chung
            </Button>
            {receipt.items.length > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onReceipt(receipt, true);
                  setReceipt(null);
                }}
              >
                Tách {receipt.items.length} khoản
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={() => setReceipt(null)}>
              Hủy
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
