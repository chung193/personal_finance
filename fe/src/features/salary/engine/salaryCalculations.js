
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

            return Math.round(
                (data.salary / data.totalDay) *
                Math.max(0, payableDays)
            );
        },
    },

    {
        key: "nightMoney",
        dependencies: [
            "nightAllowance",
            "nightPay",
        ],
        calculate: (data) => {
            if (data.nightPay <= 0) return 0;

            const nightMoney =
                data.nightPay * data.nightAllowance;

            return Math.round(nightMoney);
        }
    },

    {
        key: "offSalary", // lương ngày nghỉ phép/ nghỉ bù
        dependencies: [
            "salary",
            "annualLeave",
        ],
        calculate: (data) => {
            if (data.annualLeave === 0) return 0;

            const offSalary =
                (data.salary / data.totalDay) * data.annualLeave;

            return Math.round(offSalary);
        }
    },

    {
        key: "hazardousMoney", // Hỗ trợ độc hại
        dependencies: [
            "hazardousAllowance",
            "annualLeave",
            "totalDay",
        ],
        calculate: (data) => {
            if (data.annualLeave <= 0) return data.hazardousAllowance;
            const hazardousMoney =
                (data.hazardousAllowance / data.totalDay) * (data.totalDay - data.annualLeave);
            return Math.round(hazardousMoney);
        },
    },

    {
        key: "mealMoney", // Hỗ trợ ăn ca
        dependencies: [
            "mealAllowance",
            "annualLeave",
            "totalDay",
        ],
        calculate: (data) => {
            const mealMoney =
                (data.mealAllowance * data.nightPay);
            return Math.round(mealMoney);
        },
    },

    {
        key: "parkingMoney", // Hỗ trợ gửi xe
        dependencies: [
            "parkingAllowance",
            "annualLeave",
            "totalDay",
        ],
        calculate: (data) => {
            if (data.annualLeave === 0) return data.parkingAllowance;
            const parkingMoney =
                (data.parkingAllowance / data.totalDay) * (data.totalDay - data.annualLeave);
            return Math.round(parkingMoney);
        },
    },

    {
        key: "totalMonthMoney", // Tổng tiền chưa trừ thuế các thứ
        dependencies: [
            "parkingMoney",
            "hazardousMoney",
            "offSalary",
            "nightMoney",
            "normalSalary",
        ],
        calculate: (data) => {
            const totalMonthMoney =
                data.parkingMoney
                + data.hazardousMoney
                + data.offSalary
                + data.nightMoney
                + data.normalSalary
                + data.mealMoney;
            return Math.round(totalMonthMoney);
        },
    },

    // AI viết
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
