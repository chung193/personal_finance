
export const salaryTableSections = [
    {
        code: "A",
        title: "Ngày công",
        columnTitle: "Số lượng",
        rows: [
            {
                id: "1",
                label: "Ngày công bình thường (không phải ngày lễ)",
                subRows: [
                    { label: "Chính thức", field: "officialNormalDays" },
                    { label: "Thử việc", field: "trialDays" },
                ],
            },
            { id: "2", label: "Tổng ngày công chuẩn", field: "totalDay" },
            { id: "2a", label: "Giờ công chuẩn tháng", field: "standardHours" },
            {
                id: "3",
                label: "Ngày đi làm lễ/Tết",
                subRows: [
                    { label: "Chính thức", field: "officialHolidayWorkDays" },
                    { label: "Thử việc", field: "trialHolidayWorkDays" },
                ],
            },
            { id: "3a", label: "Giờ làm trong mỗi ngày lễ", field: "holidayHoursPerDay" },
            {
                id: "4",
                label: "Ngày nghỉ lễ/Tết hưởng lương",
                subRows: [
                    { label: "Chính thức", field: "officialHolidayOffDays" },
                    { label: "Thử việc", field: "trialHolidayOffDays" },
                ],
            },
            { id: "5", label: "Nghỉ phép/nghỉ bù", field: "annualLeave" },
            { id: "6", label: "Nghỉ việc riêng hưởng lương", field: "statutoryLeave" },
            { id: "7", label: "Số ca đêm", field: "nightPay" },
        ],
    },
    {
        code: "B",
        title: "Tiền lương",
        columnTitle: "Thành tiền",
        rows: [
            { id: "8a", label: "Lương ngày đi làm chính thức", field: "workedSalary" },
            { id: "8b", label: "Lương nghỉ phép, nghỉ bù và nghỉ việc riêng (100%)", field: "paidLeaveSalary" },
            { id: "9", label: "Lương ngày thường thử việc (85%)", field: "probationSalary" },
            { id: "10", label: "Đi làm lễ/Tết (400% lương giờ)", field: "holidayWorkSalary" },
            { id: "11", label: "Nghỉ lễ/Tết hưởng lương", field: "holidayOffSalary" },
            { id: "12", label: "Hỗ trợ ăn ca", field: "mealMoney" },
            { id: "13", label: "Hỗ trợ gửi xe", field: "parkingMoney" },
            {
                id: "14",
                label: "Hỗ trợ nặng nhọc độc hại | Mức hưởng theo QĐ: IV",
                field: "hazardousMoney",
            },
            { id: "15", label: "Phụ cấp ca đêm", field: "nightMoney" },
            { id: "16", label: "Tổng lương tháng", field: "totalMonthMoney" },
        ],
    },
    {
        code: "C",
        title: "Các khoản giảm trừ",
        columnTitle: "Thành tiền",
        rows: [
            {
                id: "*",
                label: "Thuế TNCN",
                type: "group",
            },
            {
                id: "18",
                label: "Thu nhập tính thuế",
                field: "taxableIncomeMoney",
            },
            {
                id: "19",
                label: "Số người phụ thuộc",
                field: "numberOfDependents",
            },
            {
                id: "20",
                label: "Tổng giảm trừ thuế TNCN",
                field: "totalPersonalIncomeTaxDeductions",
            },
            {
                id: "21",
                label: "Thu nhập chịu thuế",
                field: "taxableIncome",
            },
            {
                id: "22",
                label: "Thuế thu nhập cá nhân (ước tính theo tỷ lệ 5%)",
                field: "tax",
            },
            {
                id: "*",
                label: "Bảo hiểm xã hội",
                type: "group",
            },
            {
                id: "23",
                label: "Mức đóng BHXH-BHYT",
                field: "insuranceContribution",
            },
            {
                id: "24",
                label: "Mức đóng BHTN-BNN",
                field: "socialSecurityContribution",
            },
            {
                id: "25",
                label: "Trích đóng bảo hiểm (10,5%)",
                field: "healthInsuranceContributionMoney",
            },
            {
                id: "26",
                label: "Tổng các khoản giảm trừ (26=22+25)",
                field: "totalTaxMoney",
            },
            {
                id: "27",
                label: "Khấu trừ khác",
                field: "otherDeductions",
            },
            {
                id: "28",
                label: "Bổ sung khác",
                field: "otherAdditions",
            },
            {
                id: "29",
                label: "Thực lĩnh (29=18-26-27+28)",
                field: "netSalary",
            },
        ],
    },
];
