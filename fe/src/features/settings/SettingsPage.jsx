import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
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

export default function SettingsPage() {
    const [isDeleting, setIsDeleting] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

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
