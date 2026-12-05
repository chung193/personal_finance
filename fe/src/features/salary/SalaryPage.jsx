import { RotateCcw, WalletCards } from "lucide-react";
import { Button } from "@/components/ui/button";
import useSalary from "./hooks/useSalary";
import SalaryForm from "./components/SalaryForm";
import SalaryTable from "./components/SalaryTable";
import { formatMoney } from "./utils/formatMoney";

export default function SalaryPage() {
    const {
        salaryData,
        updateField,
        updateFields,
        calculatedSalary,
        resetSalary,
    } = useSalary();
    const allocatedDays =
        salaryData.normalDays +
        salaryData.holidayWorkPay +
        salaryData.holidayOffWorkPay;

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <p className="text-sm font-semibold text-primary">
                        BẢNG TÍNH THU NHẬP
                    </p>
                    <h1 className="app-page-title mt-1">
                        Tính lương hàng tháng
                    </h1>
                    <p className="app-page-description max-w-2xl">
                        Nhập ngày công, phụ cấp và các khoản giảm trừ để xem ước tính thực lĩnh.
                    </p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    onClick={resetSalary}
                    className="h-10 gap-2 self-start sm:self-auto"
                >
                    <RotateCcw size={16} />
                    Khôi phục mặc định
                </Button>
            </header>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-xl bg-primary p-5 text-primary-foreground sm:col-span-2 xl:col-span-1">
                    <div className="flex items-center gap-2 text-sm font-medium text-primary-foreground/80">
                        <WalletCards size={18} />
                        Thực lĩnh ước tính
                    </div>
                    <p className="mt-5 text-3xl font-bold tracking-tight tabular-nums">
                        {formatMoney(calculatedSalary.netSalary)} đ
                    </p>
                    <p className="mt-2 text-xs text-primary-foreground/80">
                        Sau thuế, bảo hiểm và các khoản điều chỉnh
                    </p>
                </div>

                <div className="app-panel p-5">
                    <p className="text-sm font-medium text-muted-foreground">
                        Tổng lương & phụ cấp
                    </p>
                    <p className="mt-5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                        {formatMoney(calculatedSalary.totalMonthMoney)} đ
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                        Tổng thu nhập trước các khoản giảm trừ
                    </p>
                </div>

                <div className="app-panel p-5">
                    <p className="text-sm font-medium text-muted-foreground">
                        Thuế & bảo hiểm
                    </p>
                    <p className="mt-5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                        {formatMoney(calculatedSalary.totalTaxMoney)} đ
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                        Chưa bao gồm khấu trừ khác
                    </p>
                </div>
            </section>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.5fr)]">
                <section className="app-panel p-5 sm:p-6">
                    <div className="mb-6">
                        <h2 className="text-lg font-semibold text-card-foreground">
                            Thông tin tính lương
                        </h2>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">
                            Các khoản tiền nhập theo đồng Việt Nam.
                        </p>
                    </div>
                    {allocatedDays > salaryData.totalDay && (
                        <p
                            role="alert"
                            className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm leading-5 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
                        >
                            Tổng ngày công thường, ngày lễ đi làm và ngày nghỉ lễ hưởng lương đang vượt quá ngày công chuẩn. Hãy kiểm tra lại để tránh tính trùng ngày.
                        </p>
                    )}
                    <SalaryForm
                        salaryData={salaryData}
                        updateField={updateField}
                        updateFields={updateFields}
                    />
                </section>

                <section className="app-panel min-w-0 p-5 sm:p-6">
                    <div className="mb-5">
                        <h2 className="text-lg font-semibold text-card-foreground">
                            Chi tiết bảng lương
                        </h2>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">
                            Bảng được cập nhật ngay khi anh thay đổi thông tin.
                        </p>
                    </div>
                    <SalaryTable
                        salaryData={salaryData}
                        calculatedSalary={calculatedSalary}
                    />
                    <p className="mt-4 text-xs leading-5 text-muted-foreground">
                        Ngày lễ đi làm tính tổng 3 lần lương ngày; ngày lễ nghỉ hưởng lương tính 1 lần. Ngày phép/nghỉ việc riêng cần được tính trong ngày công thường nếu có hưởng lương.
                    </p>
                    <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                        Kết quả là ước tính: thuế hiện đang tính cố định 5%, chưa áp dụng mức riêng cho thử việc hoặc biểu thuế lũy tiến. Vui lòng đối chiếu bảng lương thực tế.
                    </p>
                </section>
            </div>
        </div>
    );
}
