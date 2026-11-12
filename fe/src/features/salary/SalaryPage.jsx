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
        <div className="space-y-6">
            <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm font-semibold text-indigo-600">
                        BẢNG TÍNH THU NHẬP
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        Tính lương hàng tháng
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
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
                <div className="rounded-2xl bg-indigo-700 p-5 text-white shadow-sm sm:col-span-2 xl:col-span-1">
                    <div className="flex items-center gap-2 text-sm font-medium text-indigo-100">
                        <WalletCards size={18} />
                        Thực lĩnh ước tính
                    </div>
                    <p className="mt-5 text-3xl font-bold tracking-tight tabular-nums">
                        {formatMoney(calculatedSalary.netSalary)} đ
                    </p>
                    <p className="mt-2 text-xs text-indigo-100">
                        Sau thuế, bảo hiểm và các khoản điều chỉnh
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">
                        Tổng lương & phụ cấp
                    </p>
                    <p className="mt-5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                        {formatMoney(calculatedSalary.totalMonthMoney)} đ
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                        Tổng thu nhập trước các khoản giảm trừ
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">
                        Thuế & bảo hiểm
                    </p>
                    <p className="mt-5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                        {formatMoney(calculatedSalary.totalTaxMoney)} đ
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                        Chưa bao gồm khấu trừ khác
                    </p>
                </div>
            </section>

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.5fr)]">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-6">
                        <h2 className="text-lg font-semibold text-slate-900">
                            Thông tin tính lương
                        </h2>
                        <p className="mt-1 text-sm leading-6 text-slate-500">
                            Các khoản tiền nhập theo đồng Việt Nam.
                        </p>
                    </div>
                    {allocatedDays > salaryData.totalDay && (
                        <p
                            role="alert"
                            className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm leading-5 text-rose-800"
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

                <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="mb-5">
                        <h2 className="text-lg font-semibold text-slate-900">
                            Chi tiết bảng lương
                        </h2>
                        <p className="mt-1 text-sm leading-6 text-slate-500">
                            Bảng được cập nhật ngay khi anh thay đổi thông tin.
                        </p>
                    </div>
                    <SalaryTable
                        salaryData={salaryData}
                        calculatedSalary={calculatedSalary}
                    />
                    <p className="mt-4 text-xs leading-5 text-slate-500">
                        Ngày lễ đi làm tính tổng 3 lần lương ngày; ngày lễ nghỉ hưởng lương tính 1 lần. Ngày phép/nghỉ việc riêng cần được tính trong ngày công thường nếu có hưởng lương.
                    </p>
                    <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
                        Kết quả là ước tính: thuế hiện đang tính cố định 5%, chưa áp dụng mức riêng cho thử việc hoặc biểu thuế lũy tiến. Vui lòng đối chiếu bảng lương thực tế.
                    </p>
                </section>
            </div>
        </div>
    );
}
