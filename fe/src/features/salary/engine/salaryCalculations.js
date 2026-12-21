
import { createCalculationEngine } from "./calculationEngine.js";

const TRIAL_PAY_RATE = 0.85;
const HOLIDAY_PAY_MULTIPLIER = 4;

export const salaryInputKeys = [
    "salary",
    "totalDay",
    "standardHours",
    "normalDays",
    "trialDays",
    "holidayWorkPay",
    "holidayHoursPerDay",
    "trialHolidayWorkDays",
    "annualLeave",
    "nightPay",
    "holidayOffWorkPay",
    "trialHolidayOffDays",
    "statutoryLeave",
    "nightAllowance",
    "mealAllowance",
    "parkingAllowance",
    "hazardousAllowance",
    "healthInsuranceContribution",
    "totalPersonalIncomeTaxDeductions",
    "numberOfDependents",
    "otherDeductions",
    "otherAdditions",
    "insuranceSalaryBase",
];

// Danh sách công thức
const formulas = [
    {
        key: "officialNormalDays",
        dependencies: [
            "normalDays",
            "trialDays",
        ],
        calculate: (data) => {
            const trialDays = Math.min(
                Math.max(data.trialDays, 0),
                Math.max(data.normalDays, 0)
            );
            return Math.max(0, data.normalDays - trialDays);
        },
    },

    {
        key: "officialHolidayWorkDays",
        dependencies: [
            "holidayWorkPay",
            "trialHolidayWorkDays",
        ],
        calculate: (data) => {
            const trialHolidayWorkDays = Math.min(
                Math.max(data.trialHolidayWorkDays, 0),
                Math.max(data.holidayWorkPay, 0)
            );
            return Math.max(0, data.holidayWorkPay - trialHolidayWorkDays);
        },
    },

    {
        key: "officialHolidayOffDays",
        dependencies: [
            "holidayOffWorkPay",
            "trialHolidayOffDays",
        ],
        calculate: (data) => {
            const trialHolidayOffDays = Math.min(
                Math.max(data.trialHolidayOffDays, 0),
                Math.max(data.holidayOffWorkPay, 0)
            );
            return Math.max(0, data.holidayOffWorkPay - trialHolidayOffDays);
        },
    },

    {
        key: "probationSalary",
        dependencies: [
            "salary",
            "totalDay",
            "normalDays",
            "trialDays",
        ],
        calculate: (data) => {
            if (data.totalDay <= 0) return 0;

            const trialDays = Math.min(
                Math.max(data.trialDays, 0),
                Math.max(data.normalDays, 0)
            );
            return Math.round(
                (data.salary / data.totalDay) * trialDays * TRIAL_PAY_RATE
            );
        },
    },

    {
        key: "workedSalary",
        dependencies: ["salary", "totalDay", "officialNormalDays"],
        calculate: (data) => {
            if (data.totalDay <= 0) return 0;
            return Math.round((data.salary / data.totalDay) * data.officialNormalDays);
        },
    },

    {
        key: "paidLeaveSalary",
        dependencies: ["salary", "totalDay", "annualLeave", "statutoryLeave"],
        calculate: (data) => {
            if (data.totalDay <= 0) return 0;
            return Math.round((data.salary / data.totalDay) * (data.annualLeave + data.statutoryLeave));
        },
    },
    {
        key: "normalSalary",
        dependencies: ["workedSalary", "paidLeaveSalary"],
        calculate: (data) => data.workedSalary + data.paidLeaveSalary,
    },
    {
        key: "holidayWorkBase",
        dependencies: [
            "salary",
            "standardHours",
            "holidayHoursPerDay",
            "holidayWorkPay",
            "trialHolidayWorkDays",
        ],
        calculate: (data) => {
            if (data.standardHours <= 0) return 0;

            const trialHolidayWorkDays = Math.min(
                Math.max(data.trialHolidayWorkDays, 0),
                data.holidayWorkPay
            );
            const officialHolidayWorkDays =
                Math.max(0, data.holidayWorkPay - trialHolidayWorkDays);
            const hourlyRate = data.salary / data.standardHours;

            return hourlyRate * data.holidayHoursPerDay *
                (trialHolidayWorkDays * TRIAL_PAY_RATE + officialHolidayWorkDays);
        },
    },
    {
        key: "holidayWorkSalary",
        dependencies: ["holidayWorkBase"],
        calculate: (data) => Math.round(data.holidayWorkBase * HOLIDAY_PAY_MULTIPLIER),
    },

    {
        key: "holidayOffSalary",
        dependencies: [
            "salary",
            "totalDay",
            "holidayOffWorkPay",
            "trialHolidayOffDays",
        ],
        calculate: (data) => {
            if (data.totalDay <= 0) return 0;

            const trialHolidayOffDays = Math.min(
                Math.max(data.trialHolidayOffDays, 0),
                data.holidayOffWorkPay
            );
            const officialHolidayOffDays =
                Math.max(0, data.holidayOffWorkPay - trialHolidayOffDays);
            const dayRate = data.salary / data.totalDay;

            return Math.round(
                dayRate *
                (
                    trialHolidayOffDays * TRIAL_PAY_RATE +
                    officialHolidayOffDays
                )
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
        key: "hazardousMoney", // Hỗ trợ độc hại
        dependencies: [
            "hazardousAllowance",
            "annualLeave",
            "totalDay",
        ],
        calculate: (data) => {
            if (data.totalDay <= 0) return 0;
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
            "nightPay",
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
            if (data.totalDay <= 0) return 0;
            if (data.annualLeave === 0) return data.parkingAllowance;
            const parkingMoney =
                (data.parkingAllowance / data.totalDay) * (data.totalDay - data.annualLeave);
            return Math.round(parkingMoney);
        },
    },

    {
        key: "totalMonthMoney", // Tổng tiền tháng (lương + phụ cấp)
        dependencies: [
            "parkingMoney",
            "hazardousMoney",
            "probationSalary",
            "holidayWorkSalary",
            "holidayOffSalary",
            "nightMoney",
            "mealMoney",
            "normalSalary",
        ],
        calculate: (data) => {
            const totalMonthMoney =
                data.parkingMoney
                + data.hazardousMoney
                + data.probationSalary
                + data.holidayWorkSalary
                + data.holidayOffSalary
                + data.nightMoney
                + data.normalSalary
                + data.mealMoney;
            return Math.round(totalMonthMoney);
        },
    },

    {
        key: "taxableIncomeMoney", // Tổng tiền chưa trừ thuế các thứ
        dependencies: [
            "parkingMoney",
            "probationSalary",
            "holidayWorkBase",
            "holidayOffSalary",
            "normalSalary",
        ],
        calculate: (data) => {
            const taxableIncomeMoney =
                data.normalSalary
                + data.probationSalary
                + Math.round(data.holidayWorkBase)
                + data.holidayOffSalary
                + data.parkingMoney
            return Math.round(taxableIncomeMoney);
        },
    },

    {
        key: "taxableIncome", // Thu nhập chịu thuế
        dependencies: [
            "taxableIncomeMoney",
            "totalPersonalIncomeTaxDeductions",
            "healthInsuranceContributionMoney",
        ],
        calculate: (data) => {
            const taxableIncome =
                data.taxableIncomeMoney
                - data.totalPersonalIncomeTaxDeductions
                - data.healthInsuranceContributionMoney;
            return Math.max(0, Math.round(taxableIncome));
        },
    },

    {
        key: "tax", // Thuế TNCN
        dependencies: [
            "taxableIncome",
        ],
        calculate: (data) => {
            const tax =
                (data.taxableIncome / 100) * 5;
            return Math.round(tax);
        },
    },


    {
        key: "insuranceContribution", // Thuế TNCN
        dependencies: [
            "insuranceSalaryBase",
        ],
        calculate: (data) => {
            const insuranceContribution = data.insuranceSalaryBase;
            return Math.round(insuranceContribution);
        },
    },
    {
        key: "socialSecurityContribution", // Thuế TNCN
        dependencies: [
            "insuranceSalaryBase",
        ],
        calculate: (data) => {
            const socialSecurityContribution = data.insuranceSalaryBase;
            return Math.round(socialSecurityContribution);
        },
    },

    {
        key: "healthInsuranceContributionMoney", // Thuế TNCN
        dependencies: [
            "insuranceSalaryBase",
            "healthInsuranceContribution",
        ],
        calculate: (data) => {
            const healthInsuranceContributionMoney =
                (data.insuranceSalaryBase / 100) * data.healthInsuranceContribution;
            return Math.round(healthInsuranceContributionMoney);
        },
    },

    {
        key: "totalTaxMoney", // Thuế TNCN
        dependencies: [
            "tax",
            "healthInsuranceContributionMoney"
        ],
        calculate: (data) => {
            return Math.round(data.tax + data.healthInsuranceContributionMoney);
        },
    },


    {
        key: "netSalary",

        dependencies: [
            "totalMonthMoney",
            "totalTaxMoney",
            "otherDeductions",
            "otherAdditions",
        ],

        calculate: (data) => {
            return Math.round(
                data.totalMonthMoney -
                data.totalTaxMoney - data.otherDeductions + data.otherAdditions
            );
        },
    },
];

// Khởi tạo Engine
export const salaryEngine = createCalculationEngine({
    inputKeys: salaryInputKeys,
    formulas,
});
