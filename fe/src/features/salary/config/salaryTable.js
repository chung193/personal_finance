
export const salaryTableSections = [
    {
        code: "A",
        title: "Ngày công",
        columnTitle: "Số lượng",
        rows: [
            {
                id: "1",
                label: "Số công ngày thường",
                subRows: [
                    { label: "Chính thức", field: "totalDay" },
                    { label: "Thử việc", field: "totalDay" },
                ],
            },
            {
                id: "2",
                label: "Số công nghỉ phép/nghỉ bù",
                field: "annualLeave",
            },
            {
                id: "3",
                label: "Số công nghỉ Lễ/Tết có hưởng lương",
                subRows: [
                    { label: "Chính thức", field: "holidayOffWorkPay" },
                    { label: "Thử việc", field: "holidayOffWorkPay" },
                ],
            },
            {
                id: "4",
                label: "Số công đi làm ngày Lễ/Tết",
                subRows: [
                    { label: "Chính thức", field: "holidayWorkPay" },
                    { label: "Thử việc", field: "holidayWorkPay" },
                ],
            },
            {
                id: "5",
                label:
                    "Số công nghỉ việc riêng có hưởng lương theo QĐ Công ty (Hiếu, hỷ,...); nghỉ chế độ khác.",
                subRows: [
                    { label: "Chính thức", field: "statutoryLeave" },
                    { label: "Thử việc", field: "statutoryLeave" },
                ],
            },
            {
                id: "6",
                label: "Số công đêm",
                field: "nightPay",
            },
            {
                id: "7",
                label: "Tổng công (7=1+2+3+4+5)",
                field: "totalDay",
            },
        ],
    },
    {
        code: "B",
        title: "Tiền lương",
        columnTitle: "Thành tiền",
        rows: [
            { id: "8", label: "Lương ngày thường", field: "normalSalary" },
            { id: "9", label: "Lương ngày phép/nghỉ bù", field: "salary" },
            { id: "10", label: "Lương nghỉ Lễ/Tết", field: "salary" },
            { id: "11", label: "Lương đi làm ngày Lễ/Tết", field: "salary" },
            {
                id: "12",
                label: "Lương nghỉ việc riêng có hưởng lương theo QĐ Công ty (Hiếu, hỷ,...)",
                field: "salary",
            },
            { id: "13", label: "Hỗ trợ ăn ca", field: "mealAllowance" },
            { id: "14", label: "Hỗ trợ gửi xe", field: "parkingAllowance" },
            {
                id: "15",
                label: "Hỗ trợ nặng nhọc độc hại | Mức hưởng theo QĐ: IV",
                field: "hazardousAllowance",
            },
            { id: "16", label: "Phụ cấp ca đêm", field: "nightAllowance" },
            { id: "17", label: "Lương điều chỉnh / Khác", field: "salary" },
            { id: "18", label: "Tổng lương tháng", field: "salary" },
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
                field: "salary",
            },
            {
                id: "19",
                label: "Số người phụ thuộc",
                field: "salary",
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
                label: `Trừ thuế thu nhập cá nhân tháng

Mức thuế:
+ NS thử việc: 10% Thu nhập chịu thuế
+ NS nghỉ việc: 10% Thu nhập tính thuế
+ NS ký Hợp đồng lao động: Theo biểu luỹ tiến`,
                field: "salary",
                multiline: true,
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
                field: "healthInsuranceContribution",
            },
            {
                id: "26",
                label: "Tổng các khoản giảm trừ (26=22+25)",
                field: "salary",
            },
            {
                id: "27",
                label: "Khấu trừ khác",
                field: "salary",
            },
            {
                id: "28",
                label: "Bổ sung khác",
                field: "salary",
            },
            {
                id: "29",
                label: "Thực lĩnh (29=18-26-27+28)",
                field: "salary",
            },
        ],
    },
];
