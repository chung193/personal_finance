
import { createCalculationEngine } from "./calculationEngine";

export const salaryInputKeys = [
    "isTrial",
    "salary",
    "totalDay",
    "holidayWorkPay",
    "annualLeave",
    "nightPay",
    "holidayOffWorkPay",
    "statutoryLeave",
    "nightAllowance",
    "mealAllowance",
    "parkingAllowance",
    "hazardousAllowance",
    "insuranceContribution",
    "socialSecurityContribution",
    "healthInsuranceContribution",
    "taxableIncome",
    "totalPersonalIncomeTaxDeductions",
];

// Danh sách công thức
const formulas = [
    {
        key: "actualWorkDays",

        dependencies: [
            "totalDay",
            "annualLeave",
        ],

        calculate: (data) => {
            return Math.max(
                0,
                data.totalDay - data.annualLeave
            );
        },
    },

    {
        key: "normalSalary",
        dependencies: [
            "salary",
            "totalDay",
            "annualLeave",
            "holidayOffWorkPay",
        ],
        calculate: (data) => {
            if (data.totalDay <= 0) return 0;

            const payableDays =
                data.totalDay -
                data.annualLeave -
                data.holidayOffWorkPay;

            return (
                (data.salary / data.totalDay) *
                Math.max(0, payableDays)
            );
        },
    },

    {
        key: "calculatedNightAllowance",

        dependencies: [
            "actualWorkDays",
            "nightPay",
            "totalDay",
            "nightAllowance",
        ],

        calculate: (data) => {
            if (data.totalDay <= 0) return 0;

            const actualNightDays = Math.min(
                data.nightPay,
                data.actualWorkDays
            );

            return (
                data.nightAllowance *
                actualNightDays /
                data.totalDay
            );
        },
    },

    {
        key: "totalIncome",

        dependencies: [
            "salary",
            "calculatedNightAllowance",
            "mealAllowance",
            "parkingAllowance",
            "hazardousAllowance",
        ],

        calculate: (data) => {
            return (
                data.salary +
                data.calculatedNightAllowance +
                data.mealAllowance +
                data.parkingAllowance +
                data.hazardousAllowance
            );
        },
    },

    {
        key: "calculatedTaxableIncome",

        dependencies: [
            "totalIncome",
            "totalPersonalIncomeTaxDeductions",
        ],

        calculate: (data) => {
            return Math.max(
                0,
                data.totalIncome -
                data.totalPersonalIncomeTaxDeductions
            );
        },
    },

    {
        key: "netSalary",

        dependencies: [
            "totalIncome",
            "calculatedTaxableIncome",
        ],

        calculate: (data) => {
            return (
                data.totalIncome -
                data.calculatedTaxableIncome
            );
        },
    },
];

// Khởi tạo Engine
export const salaryEngine = createCalculationEngine({
    inputKeys: salaryInputKeys,
    formulas,
});
