import { Input } from "@/components/ui/input";
import { salaryFieldGroups } from "../config/salaryFields";

const fieldSuffixes = {
    currency: "đ",
    days: "ngày",
    count: "người",
    percentage: "%",
};

const getMaxValue = (name, salaryData) => {
    const maxValues = {
        normalDays: salaryData.totalDay,
        trialDays: salaryData.normalDays,
        holidayWorkPay: salaryData.totalDay,
        trialHolidayWorkDays: salaryData.holidayWorkPay,
        holidayOffWorkPay: salaryData.totalDay,
        trialHolidayOffDays: salaryData.holidayOffWorkPay,
    };

    return maxValues[name];
};

export default function SalaryForm({ salaryData, updateField, updateFields }) {
    return (
        <div className="space-y-7">
            {salaryFieldGroups.map((group) => (
                <section key={group.title} className="space-y-4">
                    <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                            {group.title}
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                            {group.description}
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        {group.fields.map((field) => (
                            <div key={field.name} className="space-y-1.5">
                                <label
                                    htmlFor={field.name}
                                    className="block text-sm font-medium text-slate-700"
                                >
                                    {field.label}
                                </label>
                                <div className="relative">
                                    <Input
                                        id={field.name}
                                        type="number"
                                        min="0"
                                        max={getMaxValue(field.name, salaryData)}
                                        step={field.type === "days" ? "0.5" : "any"}
                                        value={salaryData[field.name] ?? 0}
                                        onChange={(event) => {
                                            const value = event.target.value === ""
                                                ? 0
                                                : Number(event.target.value);
                                            const nextValue = Number.isFinite(value)
                                                ? Math.max(0, value)
                                                : 0;
                                            const maxValue = getMaxValue(
                                                field.name,
                                                salaryData
                                            );
                                            const boundedValue = maxValue === undefined
                                                ? nextValue
                                                : Math.min(nextValue, maxValue);

                                            if (field.name === "totalDay") {
                                                updateFields({
                                                    totalDay: nextValue,
                                                    normalDays: Math.min(
                                                        salaryData.normalDays,
                                                        nextValue
                                                    ),
                                                    trialDays: Math.min(
                                                        salaryData.trialDays,
                                                        salaryData.normalDays,
                                                        nextValue
                                                    ),
                                                    holidayWorkPay: Math.min(
                                                        salaryData.holidayWorkPay,
                                                        nextValue
                                                    ),
                                                    trialHolidayWorkDays: Math.min(
                                                        salaryData.trialHolidayWorkDays,
                                                        salaryData.holidayWorkPay,
                                                        nextValue
                                                    ),
                                                    holidayOffWorkPay: Math.min(
                                                        salaryData.holidayOffWorkPay,
                                                        nextValue
                                                    ),
                                                    trialHolidayOffDays: Math.min(
                                                        salaryData.trialHolidayOffDays,
                                                        salaryData.holidayOffWorkPay,
                                                        nextValue
                                                    ),
                                                });
                                                return;
                                            }

                                            if (field.name === "normalDays") {
                                                updateFields({
                                                    normalDays: boundedValue,
                                                    trialDays: Math.min(
                                                        salaryData.trialDays,
                                                        boundedValue
                                                    ),
                                                });
                                                return;
                                            }

                                            if (field.name === "holidayWorkPay") {
                                                updateFields({
                                                    holidayWorkPay: boundedValue,
                                                    trialHolidayWorkDays: Math.min(
                                                        salaryData.trialHolidayWorkDays,
                                                        boundedValue
                                                    ),
                                                });
                                                return;
                                            }

                                            if (field.name === "holidayOffWorkPay") {
                                                updateFields({
                                                    holidayOffWorkPay: boundedValue,
                                                    trialHolidayOffDays: Math.min(
                                                        salaryData.trialHolidayOffDays,
                                                        boundedValue
                                                    ),
                                                });
                                                return;
                                            }

                                            updateField(field.name, boundedValue);
                                        }}
                                        className="h-10 pr-14 text-right tabular-nums"
                                    />
                                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400">
                                        {fieldSuffixes[field.type]}
                                    </span>
                                </div>
                                {field.description && (
                                    <p className="text-xs leading-5 text-slate-500">
                                        {field.description}
                                    </p>
                                )}
                                {field.name === "trialDays" && (
                                    <p className="text-xs font-medium text-indigo-700">
                                        Ngày công thường chính thức:{" "}
                                        {new Intl.NumberFormat("vi-VN", {
                                            maximumFractionDigits: 1,
                                        }).format(
                                            Math.max(0, salaryData.normalDays - salaryData.trialDays)
                                        )}{" "}
                                        ngày
                                    </p>
                                )}
                                {field.name === "trialHolidayWorkDays" && (
                                    <p className="text-xs font-medium text-indigo-700">
                                        Ngày lễ đi làm chính thức:{" "}
                                        {new Intl.NumberFormat("vi-VN", {
                                            maximumFractionDigits: 1,
                                        }).format(
                                            Math.max(
                                                0,
                                                salaryData.holidayWorkPay -
                                                    salaryData.trialHolidayWorkDays
                                            )
                                        )}{" "}
                                        ngày
                                    </p>
                                )}
                                {field.name === "trialHolidayOffDays" && (
                                    <p className="text-xs font-medium text-indigo-700">
                                        Ngày nghỉ lễ hưởng lương chính thức:{" "}
                                        {new Intl.NumberFormat("vi-VN", {
                                            maximumFractionDigits: 1,
                                        }).format(
                                            Math.max(
                                                0,
                                                salaryData.holidayOffWorkPay -
                                                    salaryData.trialHolidayOffDays
                                            )
                                        )}{" "}
                                        ngày
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
