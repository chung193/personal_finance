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
                <h1 className="text-2xl font-bold">Cài đặt</h1>
                <p className="mt-1 text-sm text-muted-foreground">Quản lý dữ liệu tài chính của bạn.</p>
            </div>

            <div className="rounded-xl border border-destructive/30 bg-card p-6">
                <div className="flex items-start gap-4">
                    <div className="rounded-lg bg-destructive/10 p-3 text-destructive"><AlertTriangle size={22} /></div>
                    <div className="flex-1 space-y-2">
                        <h2 className="font-semibold">Xoá toàn bộ dữ liệu và đặt lại từ đầu</h2>
                        <p className="text-sm text-muted-foreground">
                            Xoá giao dịch, ví, danh mục cá nhân, sự kiện và ngân sách của bạn. Thao tác này không thể hoàn tác; thông tin đăng nhập vẫn được giữ.
                        </p>
                        {message && <p role="status" className="text-sm text-emerald-600">{message}</p>}
                        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                        <AlertDialog>
                            <AlertDialogTrigger render={<Button variant="destructive" className="mt-2" disabled={isDeleting} />}>
                                <Trash2 /> Xoá dữ liệu và đặt lại
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Xoá toàn bộ dữ liệu tài chính?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Tất cả giao dịch, ví, danh mục cá nhân, sự kiện và ngân sách sẽ bị xoá vĩnh viễn. Bạn vẫn có thể đăng nhập lại bằng tài khoản hiện tại.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel disabled={isDeleting}>Huỷ</AlertDialogCancel>
                                    <AlertDialogAction onClick={resetData} disabled={isDeleting} className="bg-destructive text-white hover:bg-destructive/90">
                                        {isDeleting ? "Đang xoá..." : "Xoá toàn bộ dữ liệu"}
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
