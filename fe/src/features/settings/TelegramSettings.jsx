import { Button } from "@/components/ui/button";
import { bi } from "@/lib/bilingual";
import { useTelegram } from "./useTelegram";
export default function TelegramSettings() {
  const {
    telegram,
    setTelegram,
    telegramWallets,
    telegramCategories,
    telegramCode,
    botToken,
    setBotToken,
    telegramBusy,
    telegramMessage,
    saveTelegramSettings,
    createTelegramLink,
    disconnectTelegram,
  } = useTelegram();
  return (
    <section className="space-y-4 rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Telegram</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {bi(
              "Bot tạo bản nháp. Anh có thể đổi loại thu/chi, danh mục, sự kiện và ví ngay trong Telegram trước khi lưu.",
              "Review the type, category, event and wallet in Telegram before saving.",
            )}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${telegram.connected ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}
        >
          {telegram.connected ? bi("Đã kết nối", "Connected") : bi("Chưa kết nối", "Not connected")}
        </span>
      </div>
      <div className="space-y-2 rounded-lg bg-muted/50 p-3 text-sm">
        <p>
          <strong>1. Chọn bot.</strong>{" "}
          {telegram.bot_username && !botToken.trim()
            ? `Đang dùng @${telegram.bot_username.replace(/^@/, "")} (${telegram.personal ? "bot riêng" : "bot chung"}).`
            : "Dùng bot riêng của anh."}
        </p>
        {!telegram.connected && !telegram.personal && (
          <>
            <p>
              Mở{" "}
              <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="underline">
                @BotFather
              </a>
              , gửi <code>/newbot</code>, đặt tên và username kết thúc bằng <code>bot</code>. Dán token bên
              dưới. Dùng bot mới vì kết nối sẽ thay webhook hiện tại.
            </p>
            <label className="block">
              Token bot riêng {telegram.configured && "(để trống để dùng bot chung)"}
              <input
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                value={botToken}
                disabled={telegramBusy || !telegram.https_ready}
                onChange={(e) => setBotToken(e.target.value)}
                className="mt-1 block h-9 w-full rounded-md border bg-background px-2"
                placeholder="123456789:…"
              />
            </label>
            <p>Token được mã hóa trên máy chủ. Không gửi token trong tin nhắn.</p>
          </>
        )}
        <p>
          <strong>2.</strong> Chọn ví cá nhân, danh mục chi và thu. Bấm <strong>Kết nối Telegram</strong>, mở
          liên kết rồi bấm <strong>Start</strong>.
        </p>
        <p>
          <strong>3.</strong> Nhắn riêng <code>50k cà phê</code>, <code>thu 2tr lương</code> hoặc{" "}
          <code>chi 50000 Ăn uống Đà Lạt Tiền mặt</code>. Bot nhận diện tên danh mục, sự kiện đang mở và tên
          ví ở cuối câu. Nếu cần, bấm các nút dưới bản nháp để đổi lựa chọn.
        </p>
        <p>
          <strong>4.</strong> Bấm <strong>Lưu</strong> để ghi giao dịch hoặc <strong>Hủy</strong> để bỏ. Bản
          nháp hết hạn sau 15 phút. Gửi <code>/help</code> để xem mẫu.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1.5 text-sm font-medium">
          {bi("Ví mặc định", "Default wallet")}
          <select
            value={telegram.wallet_id || ""}
            onChange={(event) => setTelegram((current) => ({ ...current, wallet_id: event.target.value }))}
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm font-normal"
          >
            <option value="">{bi("Chọn ví", "Select wallet")}</option>
            {telegramWallets.map((wallet) => (
              <option key={wallet.id} value={wallet.id}>
                {wallet.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 text-sm font-medium">
          {bi("Danh mục chi", "Expense category")}
          <select
            value={telegram.expense_category_id || ""}
            onChange={(event) =>
              setTelegram((current) => ({ ...current, expense_category_id: event.target.value }))
            }
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm font-normal"
          >
            <option value="">{bi("Chọn danh mục chi", "Select expense category")}</option>
            {telegramCategories
              .filter((category) => category.type === "expense")
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </select>
        </label>
        <label className="space-y-1.5 text-sm font-medium">
          {bi("Danh mục thu", "Income category")}
          <select
            value={telegram.income_category_id || ""}
            onChange={(event) =>
              setTelegram((current) => ({ ...current, income_category_id: event.target.value }))
            }
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm font-normal"
          >
            <option value="">{bi("Chọn danh mục thu", "Select income category")}</option>
            {telegramCategories
              .filter((category) => category.type === "income")
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={saveTelegramSettings}
          disabled={
            telegramBusy ||
            !telegram.wallet_id ||
            !telegram.expense_category_id ||
            !telegram.income_category_id
          }
        >
          {bi("Lưu thiết lập", "Save defaults")}
        </Button>
        {!telegram.connected && (
          <Button
            type="button"
            onClick={createTelegramLink}
            disabled={
              telegramBusy ||
              !telegram.https_ready ||
              (!telegram.configured && !botToken.trim()) ||
              !telegram.wallet_id ||
              !telegram.expense_category_id ||
              !telegram.income_category_id
            }
          >
            {bi("Kết nối Telegram", "Connect Telegram")}
          </Button>
        )}
        {(telegram.connected || telegram.personal || telegramCode) && (
          <Button type="button" variant="outline" onClick={disconnectTelegram} disabled={telegramBusy}>
            {bi("Ngắt kết nối", "Disconnect")}
          </Button>
        )}
      </div>
      {telegram.https_ready === false && (
        <p role="alert" className="text-sm text-destructive">
          Quản trị viên cần đặt APP_URL của API thành địa chỉ HTTPS công khai trước khi liên kết.
        </p>
      )}
      {telegramCode && (
        <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
          <p>
            {bi("Mã liên kết dùng một lần, hết hạn sau 10 phút:", "One-time link, expires in 10 minutes:")}{" "}
            <strong>{telegramCode.code}</strong>
          </p>
          <a
            className="mt-2 inline-block font-semibold text-primary underline"
            href={telegramCode.start_url}
            target="_blank"
            rel="noreferrer"
          >
            {bi("Mở Telegram để bắt đầu", "Open Telegram to start")}
          </a>
        </div>
      )}
      {telegramMessage && (
        <p role="status" className="text-sm text-muted-foreground">
          {telegramMessage}
        </p>
      )}
    </section>
  );
}
