import { useEffect, useState } from "react";
import { AlertTriangle, Trash2, RotateCcw, Upload, Image as ImageIcon, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import apiService from "@/services/common";
import { bi } from "@/lib/bilingual";
import { useAppearance } from "@/providers/AppearanceProvider";

const colorControls = [
    ["primary", "Màu nhấn", "Accent color"],
    ["background", "Màu nền", "Background"],
    ["surface", "Màu thẻ và bảng", "Cards and panels"],
    ["text", "Màu chữ", "Text"],
    ["income", "Màu khoản thu", "Income"],
    ["expense", "Màu khoản chi", "Expenses"],
    ["chart1", "Biểu đồ 1", "Chart 1"],
    ["chart2", "Biểu đồ 2", "Chart 2"],
    ["chart3", "Biểu đồ 3", "Chart 3"],
    ["chart4", "Biểu đồ 4", "Chart 4"],
    ["chart5", "Biểu đồ 5", "Chart 5"],
];

function readImage(file) {
    return new Promise((resolve, reject) => {
        if (!file || !["image/png", "image/jpeg", "image/webp", "image/x-icon", "image/vnd.microsoft.icon"].includes(file.type)) {
            reject(new Error("Chỉ nhận ảnh PNG, JPG, WebP hoặc ICO."));
            return;
        }
        if (file.size > 512 * 1024) {
            reject(new Error("Ảnh cần nhỏ hơn 512 KB để lưu ổn định trên thiết bị."));
            return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Không đọc được tệp ảnh."));
        reader.readAsDataURL(file);
    });
}

export default function SettingsPage() {
    const [isDeleting, setIsDeleting] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [appearanceError, setAppearanceError] = useState("");
    const [telegram, setTelegram] = useState({ configured: false, connected: false, wallet_id: "", expense_category_id: "", income_category_id: "" });
    const [telegramWallets, setTelegramWallets] = useState([]);
    const [telegramCategories, setTelegramCategories] = useState([]);
    const [telegramCode, setTelegramCode] = useState(null);
    const [telegramBusy, setTelegramBusy] = useState(false);
    const [telegramMessage, setTelegramMessage] = useState("");
    const { settings, mode, defaults, setColor, setFontSize, setLogo, setFavicon, setQuickTransactionButton, resetAppearance } = useAppearance();
    const modeColors = settings.colors?.[mode] || {};

    useEffect(() => {
        let active = true;
        Promise.all([
            apiService.get("integrations/telegram"),
            apiService.get("wallet/all"),
            apiService.get("category/all"),
        ]).then(([telegramResponse, walletResponse, categoryResponse]) => {
            if (!active) return;
            setTelegram(telegramResponse.data.data);
            setTelegramWallets(walletResponse.data.data || []);
            setTelegramCategories(categoryResponse.data.data || []);
        }).catch(() => {
            if (active) setTelegramMessage("Không tải được trạng thái Telegram.");
        });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (!telegramCode || telegram.connected) return undefined;
        const timer = window.setInterval(() => {
            apiService.get("integrations/telegram").then((response) => {
                const latest = response.data.data;
                if (latest.connected) {
                    setTelegram(latest);
                    setTelegramCode(null);
                    setTelegramMessage("Telegram đã kết nối thành công.");
                }
            }).catch(() => {});
        }, 3000);
        return () => window.clearInterval(timer);
    }, [telegramCode, telegram.connected]);

    async function saveTelegramSettings() {
        setTelegramBusy(true);
        setTelegramMessage("");
        try {
            await apiService.post("integrations/telegram", {
                wallet_id: telegram.wallet_id,
                expense_category_id: telegram.expense_category_id,
                income_category_id: telegram.income_category_id,
            });
            setTelegramMessage("Đã lưu thiết lập Telegram.");
        } catch (requestError) {
            setTelegramMessage(requestError.response?.data?.message || "Không lưu được thiết lập Telegram.");
        } finally {
            setTelegramBusy(false);
        }
    }

    async function createTelegramLink() {
        setTelegramBusy(true);
        setTelegramMessage("");
        try {
            await apiService.post("integrations/telegram", {
                wallet_id: telegram.wallet_id,
                expense_category_id: telegram.expense_category_id,
                income_category_id: telegram.income_category_id,
            });
            const response = await apiService.post("integrations/telegram/link", {});
            setTelegramCode(response.data.data);
        } catch (requestError) {
            setTelegramMessage(requestError.response?.data?.message || "Không tạo được liên kết Telegram.");
        } finally {
            setTelegramBusy(false);
        }
    }

    async function disconnectTelegram() {
        setTelegramBusy(true);
        try {
            await apiService.delete("integrations/telegram");
            setTelegram((current) => ({ ...current, connected: false }));
            setTelegramCode(null);
            setTelegramMessage("Đã ngắt kết nối Telegram.");
        } catch {
            setTelegramMessage("Không ngắt được kết nối Telegram.");
        } finally {
            setTelegramBusy(false);
        }
    }

    const handleImage = async (event, setter) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        try {
            setAppearanceError("");
            setter(await readImage(file));
        } catch (uploadError) {
            setAppearanceError(uploadError.message);
        }
    };

    const resetData = async () => {
        setIsDeleting(true);
        setError("");
        setMessage("");
        try {
            await apiService.delete("user/data");
            window.dispatchEvent(new Event("finance:notifications-refresh"));
            setMessage("Đã xoá toàn bộ dữ liệu tài chính. Tài khoản của bạn vẫn được giữ nguyên.");
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Không thể xoá dữ liệu. Vui lòng thử lại.");
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <section className="mx-auto max-w-3xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold">{bi("Cài đặt", "Settings")}</h1>
                <p className="mt-1 text-sm text-muted-foreground">{bi("Quản lý dữ liệu tài chính của bạn.", "Manage your financial data.")}</p>
            </div>

            <section className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-semibold">{bi("Giao diện của bạn", "Personalize appearance")}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">{bi(`Đang chỉnh màu cho chế độ ${mode === "dark" ? "tối" : "sáng"}. Màu áp dụng ngay và được lưu trên thiết bị này.`, `Editing ${mode} mode. Changes apply immediately and are saved on this device.`)}</p>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={resetAppearance}><RotateCcw />{bi("Đặt lại giao diện", "Reset appearance")}</Button>
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                        <label htmlFor="appearance-font-size" className="text-sm font-medium">{bi("Cỡ chữ", "Text size")}</label>
                        <span className="rounded-md bg-muted px-2 py-1 text-sm font-semibold tabular-nums">{settings.fontSize}px</span>
                    </div>
                    <input id="appearance-font-size" type="range" min="14" max="20" step="1" value={settings.fontSize} onChange={(event) => setFontSize(event.target.value)} className="w-full accent-primary" />
                    <div className="flex justify-between text-xs text-muted-foreground"><span>{bi("Nhỏ", "Small")}</span><span>{bi("Lớn", "Large")}</span></div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {colorControls.map(([key, vi, en]) => (
                        <label key={key} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5 text-sm">
                            <span>{bi(vi, en)}</span>
                            <span className="flex items-center gap-2">
                                <span className="font-mono text-xs text-muted-foreground">{modeColors[key] || defaults[key]}</span>
                                <input type="color" aria-label={bi(vi, en)} value={modeColors[key] || defaults[key]} onChange={(event) => setColor(key, event.target.value)} className="size-8 cursor-pointer rounded border border-input bg-transparent p-0.5" />
                            </span>
                        </label>
                    ))}
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border bg-background px-3 py-3">
                    <span className="flex items-center gap-2 text-sm font-medium"><Plus size={16} />{bi("Hiện nút tạo nhanh giao dịch trên mọi màn hình", "Show the quick transaction button on every screen")}</span>
                    <input type="checkbox" checked={settings.quickTransactionButton} onChange={(event) => setQuickTransactionButton(event.target.checked)} className="size-4 accent-primary" />
                </label>

                <div className="grid gap-4 border-t pt-5 sm:grid-cols-2">
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{bi("Logo ứng dụng", "App logo")}</p>
                        <div className="flex min-h-16 items-center gap-3 rounded-lg border bg-background p-3">
                            <img src={settings.logo || "/logo.png"} alt="Logo xem trước" className="max-h-10 max-w-40 object-contain" />
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent"><Upload size={15} />{bi("Tải logo", "Upload logo")}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => handleImage(event, setLogo)} /></label>
                            {settings.logo && <Button type="button" variant="ghost" size="sm" onClick={() => setLogo("")}>{bi("Xóa", "Remove")}</Button>}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{bi("Favicon", "Favicon")}</p>
                        <div className="flex min-h-16 items-center gap-3 rounded-lg border bg-background p-3">
                            <span className="flex size-10 items-center justify-center rounded-lg border bg-card"><img src={settings.favicon || "/only-logo.png"} alt="Favicon xem trước" className="size-7 object-contain" /></span>
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent"><ImageIcon size={15} />{bi("Tải favicon", "Upload favicon")}<input type="file" accept="image/png,image/jpeg,image/webp,image/x-icon" className="sr-only" onChange={(event) => handleImage(event, setFavicon)} /></label>
                            {settings.favicon && <Button type="button" variant="ghost" size="sm" onClick={() => setFavicon("")}>{bi("Xóa", "Remove")}</Button>}
                        </div>
                    </div>
                </div>
                <p className="text-xs text-muted-foreground">{bi("Ảnh PNG, JPG, WebP hoặc ICO, tối đa 512 KB mỗi ảnh.", "PNG, JPG, WebP or ICO images, up to 512 KB each.")}</p>
                {appearanceError && <p role="alert" className="text-sm text-destructive">{appearanceError}</p>}
            </section>

            <section className="space-y-4 rounded-xl border bg-card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-semibold">Telegram</h2>
                        <p className="mt-1 text-sm text-muted-foreground">{bi("Gửi tin nhắn cho bot để tạo giao dịch. Bot sẽ dùng ví và danh mục mặc định bên dưới.", "Message the bot to create transactions using the defaults below.")}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${telegram.connected ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>
                        {telegram.connected ? bi("Đã kết nối", "Connected") : bi("Chưa kết nối", "Not connected")}
                    </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                    <label className="space-y-1.5 text-sm font-medium">{bi("Ví mặc định", "Default wallet")}
                        <select value={telegram.wallet_id || ""} onChange={(event) => setTelegram((current) => ({ ...current, wallet_id: event.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm font-normal">
                            <option value="">{bi("Chọn ví", "Select wallet")}</option>
                            {telegramWallets.map((wallet) => <option key={wallet.id} value={wallet.id}>{wallet.name}</option>)}
                        </select>
                    </label>
                    <label className="space-y-1.5 text-sm font-medium">{bi("Danh mục chi", "Expense category")}
                        <select value={telegram.expense_category_id || ""} onChange={(event) => setTelegram((current) => ({ ...current, expense_category_id: event.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm font-normal">
                            <option value="">{bi("Chọn danh mục chi", "Select expense category")}</option>
                            {telegramCategories.filter((category) => category.type === "expense").map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                        </select>
                    </label>
                    <label className="space-y-1.5 text-sm font-medium">{bi("Danh mục thu", "Income category")}
                        <select value={telegram.income_category_id || ""} onChange={(event) => setTelegram((current) => ({ ...current, income_category_id: event.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm font-normal">
                            <option value="">{bi("Chọn danh mục thu", "Select income category")}</option>
                            {telegramCategories.filter((category) => category.type === "income").map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                        </select>
                    </label>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={saveTelegramSettings} disabled={telegramBusy || !telegram.wallet_id || !telegram.expense_category_id || !telegram.income_category_id}>{bi("Lưu thiết lập", "Save defaults")}</Button>
                    {!telegram.connected ? <Button type="button" onClick={createTelegramLink} disabled={telegramBusy || !telegram.configured || !telegram.wallet_id || !telegram.expense_category_id || !telegram.income_category_id}>{bi("Kết nối Telegram", "Connect Telegram")}</Button> : <Button type="button" variant="outline" onClick={disconnectTelegram} disabled={telegramBusy}>{bi("Ngắt kết nối", "Disconnect")}</Button>}
                </div>
                {!telegram.configured && <p className="text-sm text-muted-foreground">{bi("Máy chủ cần được cấu hình Bot Token, tên bot và webhook HTTPS trước khi kết nối.", "The server needs a bot token, bot username and public HTTPS webhook before connecting.")}</p>}
                {telegramCode && <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm"><p>{bi("Mã liên kết dùng một lần, hết hạn sau 10 phút:", "One-time link, expires in 10 minutes:")} <strong>{telegramCode.code}</strong></p><a className="mt-2 inline-block font-semibold text-primary underline" href={telegramCode.start_url} target="_blank" rel="noreferrer">{bi("Mở Telegram để bắt đầu", "Open Telegram to start")}</a></div>}
                {telegramMessage && <p role="status" className="text-sm text-muted-foreground">{telegramMessage}</p>}
            </section>

            <div className="rounded-xl border border-destructive/30 bg-card p-6">
                <div className="flex items-start gap-4">
                    <div className="rounded-lg bg-destructive/10 p-3 text-destructive"><AlertTriangle size={22} /></div>
                    <div className="flex-1 space-y-2">
                        <h2 className="font-semibold">{bi("Xoá toàn bộ dữ liệu và đặt lại từ đầu", "Delete all data and reset")}</h2>
                        <p className="text-sm text-muted-foreground">
                            {bi("Xoá giao dịch, ví, danh mục cá nhân, sự kiện, ngân sách, đăng ký định kỳ và các khoản bạn ghi vào sổ gia đình của bạn. Thao tác này không thể hoàn tác; thông tin đăng nhập vẫn được giữ.", "This permanently deletes your transactions, wallets, personal categories, events, budgets, subscriptions and family entries you created. Your sign-in will remain active.")}
                        </p>
                        {message && <p role="status" className="text-sm text-emerald-600">{message}</p>}
                        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                        <AlertDialog>
                            <AlertDialogTrigger render={<Button variant="destructive" className="mt-2" disabled={isDeleting} />}>
                                <Trash2 /> {bi("Xoá dữ liệu và đặt lại", "Delete data and reset")}
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>{bi("Xoá toàn bộ dữ liệu tài chính?", "Delete all financial data?")}</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        {bi("Tất cả giao dịch, ví, danh mục cá nhân, sự kiện, ngân sách, đăng ký định kỳ và các khoản bạn ghi vào sổ gia đình sẽ bị xoá vĩnh viễn. Bạn vẫn có thể đăng nhập lại bằng tài khoản hiện tại.", "All transactions, wallets, personal categories, events, budgets, subscriptions and family entries you created will be permanently deleted. You can still sign in with your current account.")}
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel disabled={isDeleting}>{bi("Huỷ", "Cancel")}</AlertDialogCancel>
                                    <AlertDialogAction onClick={resetData} disabled={isDeleting} className="bg-destructive text-white hover:bg-destructive/90">
                                        {isDeleting ? bi("Đang xoá...", "Deleting...") : bi("Xoá toàn bộ dữ liệu", "Delete all data")}
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </div>
            </div>
        </section>
    );
}
