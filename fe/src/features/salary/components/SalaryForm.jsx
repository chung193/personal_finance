import { useState } from "react";
import { Input } from "@/components/ui/input";
import { salaryFieldGroups } from "../config/salaryFields";

const fieldSuffixes = {
    currency: "đ",
    days: "ngày",
    hours: "giờ",
    count: "người",
    percentage: "%",
};

const getMaxValue = (name, salaryData) => {
    const maxValues = {
        normalDays: salaryData.totalDay,
        annualLeave: salaryData.totalDay,
        statutoryLeave: salaryData.totalDay,
        trialDays: salaryData.normalDays,
        holidayWorkPay: salaryData.totalDay,
        trialHolidayWorkDays: salaryData.holidayWorkPay,
        holidayOffWorkPay: salaryData.totalDay,
        trialHolidayOffDays: salaryData.holidayOffWorkPay,
    };

    return maxValues[name];
};

const parseCurrencyInput = (value) => {
    if (!/^[\d,]*(?:\.\d*)?$/.test(value) || value.endsWith(".")) {
        return null;
    }

    if (value === "") {
        return 0;
    }

    const parsedValue = Number(value.replace(/,/g, ""));
    return Number.isFinite(parsedValue) ? parsedValue : null;
};

const formatCurrencyInput = (value) => new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 20,
}).format(value);

const isValidCurrencyDraft = (value) => (
    /^[\d,]*(?:\.\d*)?$/.test(value)
);

export default function SalaryForm({ salaryData, updateField, updateFields }) {
    const [currencyDrafts, setCurrencyDrafts] = useState({});

    return (
        <div className="space-y-7">
            {salaryFieldGroups.map((group) => (
                <section key={group.title} className="space-y-4">
                    <div>
                        <h3 className="text-sm font-semibold text-foreground">
                            {group.title}
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            {group.description}
                        </p>
                    </div>

                    <div className="grid gap-4">
                        {group.fields.map((field) => (
                            <div key={field.name} className="space-y-1.5">
                                <label
                                    htmlFor={field.name}
                                    className="block text-sm font-medium text-foreground"
                                >
                                    {field.label}
                                </label>
                                <div className="relative">
                                    <Input
                                        id={field.name}
                                        type={field.type === "currency" ? "text" : "number"}
                                        inputMode={field.type === "currency" ? "decimal" : undefined}
                                        min={field.type === "currency" ? undefined : "0"}
                                        max={getMaxValue(field.name, salaryData)}
                                        step={field.type === "days" ? "0.5" : "any"}
                                        value={
                                            field.type === "currency"
                                                ? currencyDrafts[field.name] ??
                                                    formatCurrencyInput(salaryData[field.name] ?? 0)
                                                : salaryData[field.name] ?? 0
                                        }
                                        onChange={(event) => {
                                            if (field.type === "currency") {
                                                const rawValue = event.target.value;
                                                if (!isValidCurrencyDraft(rawValue)) {
                                                    return;
                                                }

                                                setCurrencyDrafts((drafts) => ({
                                                    ...drafts,
                                                    [field.name]: rawValue,
                                                }));
                                                const parsedValue = parseCurrencyInput(rawValue);
                                                if (parsedValue !== null) {
                                                    updateField(field.name, parsedValue);
                                                }
                                                return;
                                            }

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
                                                    annualLeave: Math.min(salaryData.annualLeave, nextValue),
                                                    statutoryLeave: Math.min(salaryData.statutoryLeave, nextValue),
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
                                        onBlur={() => {
                                            if (field.type === "currency") {
                                                setCurrencyDrafts((drafts) => {
                                                    const nextDrafts = { ...drafts };
                                                    delete nextDrafts[field.name];
                                                    return nextDrafts;
                                                });
                                            }
                                        }}
                                        className="h-10 pr-14 text-right text-foreground tabular-nums"
                                    />
                                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
                                        {fieldSuffixes[field.type]}
                                    </span>
                                </div>
                                {field.description && (
                                    <p className="text-xs leading-5 text-muted-foreground">
                                        {field.description}
                                    </p>
                                )}
                                {field.name === "trialDays" && (
                                    <p className="text-xs font-medium text-primary">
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
                                    <p className="text-xs font-medium text-primary">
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
                                    <p className="text-xs font-medium text-primary">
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
