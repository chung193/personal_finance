import { RotateCcw, WalletCards } from "lucide-react";
import { Button } from "@/components/ui/button";
import useSalary from "./hooks/useSalary";
import SalaryForm from "./components/SalaryForm";
import SalaryTable from "./components/SalaryTable";
import { formatMoney } from "./utils/formatMoney";
import { bi } from "@/lib/bilingual";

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
        salaryData.annualLeave +
        salaryData.statutoryLeave +
        salaryData.holidayWorkPay +
        salaryData.holidayOffWorkPay;

    return (
        <div className="app-page">
            <header className="app-page-header">
                <div>
                    <p className="text-sm font-semibold text-primary">
                        {bi("BẢNG TÍNH THU NHẬP", "INCOME CALCULATOR")}
                    </p>
                    <h1 className="app-page-title mt-1">
                        {bi("Tính lương hàng tháng", "Monthly salary calculator")}
                    </h1>
                    <p className="app-page-description max-w-2xl">{bi("Nhập ngày công, phụ cấp và các khoản giảm trừ để xem ước tính thực lĩnh.", "Enter workdays, allowances and deductions to estimate your take-home pay.")}</p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    onClick={resetSalary}
                    className="h-10 gap-2 self-start sm:self-auto"
                >
                    <RotateCcw size={16} />
                    {bi("Khôi phục mặc định", "Restore defaults")}
                </Button>
            </header>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-xl bg-primary p-5 text-primary-foreground sm:col-span-2 xl:col-span-1">
                    <div className="flex items-center gap-2 text-sm font-medium text-primary-foreground/80">
                        <WalletCards size={18} />
                        {bi("Thực lĩnh ước tính", "Estimated take-home pay")}
                    </div>
                    <p className="mt-5 text-3xl font-bold tracking-tight tabular-nums">
                        {formatMoney(calculatedSalary.netSalary)} đ
                    </p>
                    <p className="mt-2 text-xs text-primary-foreground/80">
                        {bi("Sau thuế, bảo hiểm và các khoản điều chỉnh", "After tax, insurance and adjustments")}
                    </p>
                </div>

                <div className="app-panel p-5">
                    <p className="text-sm font-medium text-muted-foreground">
                        {bi("Tổng lương & phụ cấp", "Salary and allowances")}
                    </p>
                    <p className="mt-5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                        {formatMoney(calculatedSalary.totalMonthMoney)} đ
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                        {bi("Tổng thu nhập trước các khoản giảm trừ", "Total income before deductions")}
                    </p>
                </div>

                <div className="app-panel p-5">
                    <p className="text-sm font-medium text-muted-foreground">
                        {bi("Thuế & bảo hiểm", "Tax and insurance")}
                    </p>
                    <p className="mt-5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                        {formatMoney(calculatedSalary.totalTaxMoney)} đ
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                        {bi("Chưa bao gồm khấu trừ khác", "Excludes other deductions")}
                    </p>
                </div>
            </section>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.5fr)]">
                <section className="app-panel p-5 sm:p-6">
                    <div className="mb-6">
                        <h2 className="text-lg font-semibold text-card-foreground">
                            {bi("Thông tin tính lương", "Salary details")}
                        </h2>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">
                            {bi("Các khoản tiền nhập theo đồng Việt Nam.", "Enter monetary amounts in Vietnamese dong.")}
                        </p>
                    </div>
                    {allocatedDays > salaryData.totalDay && (
                        <p
                            role="alert"
                            className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm leading-5 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
                        >
                            Tổng ngày đi làm và ngày nghỉ hưởng lương vượt quá ngày công chuẩn. Hãy kiểm tra xem có nhập trùng ngày nghỉ vào ngày đi làm không.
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
                            {bi("Chi tiết bảng lương", "Salary breakdown")}
                        </h2>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">
                            {bi("Bảng được cập nhật ngay khi anh thay đổi thông tin.", "The table updates as you change the inputs.")}
                        </p>
                    </div>
                    <SalaryTable
                        salaryData={salaryData}
                        calculatedSalary={calculatedSalary}
                    />
                    <p className="mt-4 text-xs leading-5 text-muted-foreground">
                        Ngày lễ đi làm tính tổng 3 lần lương ngày. Nghỉ lễ, nghỉ phép, nghỉ bù và nghỉ việc riêng hưởng lương được tự động tính 1 lần lương ngày. Ngày nghỉ lễ trong thời gian thử việc hưởng 85%.
                    </p>
                    <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                        Kết quả là ước tính: thuế hiện đang tính cố định 5%, chưa áp dụng mức riêng cho thử việc hoặc biểu thuế lũy tiến. Vui lòng đối chiếu bảng lương thực tế.
                    </p>
                </section>
            </div>
        </div>
    );
}
