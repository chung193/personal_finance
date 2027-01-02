import TelegramSettings from './TelegramSettings'
import FinanceLogo from "@/components/FinanceLogo"
import { useState } from "react";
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
import { useAppearance } from "@/providers/appearanceContext";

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
    const { settings, mode, defaults, setColor, setFontSize, setLogo, setFavicon, setQuickTransactionButton, resetAppearance } = useAppearance();
    const modeColors = settings.colors?.[mode] || {};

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
                        <div className="flex min-h-16 flex-wrap items-center gap-3">
                            <FinanceLogo alt="Logo xem trước" className="w-40" />
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent"><Upload size={15} />{bi("Tải logo", "Upload logo")}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => handleImage(event, setLogo)} /></label>
                            {settings.logo && <Button type="button" variant="ghost" size="sm" onClick={() => setLogo("")}>{bi("Xóa", "Remove")}</Button>}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{bi("Favicon", "Favicon")}</p>
                        <div className="flex min-h-16 flex-wrap items-center gap-3">
                            <img src={settings.favicon || "/finance-logo.png"} alt="Favicon xem trước" className="size-7 object-contain" />
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent"><ImageIcon size={15} />{bi("Tải favicon", "Upload favicon")}<input type="file" accept="image/png,image/jpeg,image/webp,image/x-icon" className="sr-only" onChange={(event) => handleImage(event, setFavicon)} /></label>
                            {settings.favicon && <Button type="button" variant="ghost" size="sm" onClick={() => setFavicon("")}>{bi("Xóa", "Remove")}</Button>}
                        </div>
                    </div>
                </div>
                <p className="text-xs text-muted-foreground">{bi("Ảnh PNG, JPG, WebP hoặc ICO, tối đa 512 KB mỗi ảnh.", "PNG, JPG, WebP or ICO images, up to 512 KB each.")}</p>
                {appearanceError && <p role="alert" className="text-sm text-destructive">{appearanceError}</p>}
            </section>

<TelegramSettings/>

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
