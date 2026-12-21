export const salaryFieldGroups = [
    {
        title: "Lương & ngày công",
        description: "Thông tin lương tháng và các ngày công thực tế.",
        fields: [
            {
                name: "salary",
                label: "Lương cơ bản",
                type: "currency",
                description: "Lương tháng theo hợp đồng.",
            },
            {
                name: "totalDay",
                label: "Ngày công chuẩn trong tháng",
                type: "days",
                description: "Mẫu số theo kế hoạch; bao gồm cả ngày công thường, ngày lễ và ngày nghỉ.",
            },
            {
                name: "standardHours",
                label: "Giờ công chuẩn trong tháng",
                type: "hours",
                description: "Dùng làm mẫu số tính lương giờ; ví dụ 192 giờ/tháng.",
            },
            {
                name: "normalDays",
                label: "Ngày đi làm thực tế (không tính lễ/Tết)",
                type: "days",
                description: "Gồm cả ngày thử việc. Nhập riêng ngày nghỉ phép, nghỉ bù và nghỉ việc riêng hưởng lương ở bên dưới.",
            },
            {
                name: "trialDays",
                label: "Ngày công thường trong thời gian thử việc",
                type: "days",
                description: "Phần ngày công thường được tính theo mức 85%; số ngày chính thức được tự tính.",
            },
            {
                name: "holidayWorkPay",
                label: "Số ngày đi làm lễ/Tết",
                type: "days",
            },
            {
                name: "holidayHoursPerDay",
                label: "Số giờ làm trong mỗi ngày lễ/Tết",
                type: "hours",
                description: "Tiền làm lễ = lương tháng / giờ công chuẩn × số giờ làm mỗi ngày lễ × số ngày lễ × 400%.",
            },
            {
                name: "trialHolidayWorkDays",
                label: "Số ngày lễ/Tết đi làm trong thời gian thử việc",
                type: "days",
                description: "Phần ngày lễ làm trong thời gian thử việc được nhân thêm mức hưởng 85%.",
            },
            {
                name: "holidayOffWorkPay",
                label: "Số ngày nghỉ lễ/Tết hưởng lương",
                type: "days",
            },
            {
                name: "trialHolidayOffDays",
                label: "Số ngày nghỉ lễ/Tết hưởng lương trong thời gian thử việc",
                type: "days",
                description: "Các ngày này hưởng 85% lương ngày; ngày nghỉ lễ chính thức hưởng 100%.",
            },
            {
                name: "annualLeave",
                label: "Nghỉ phép / nghỉ bù hưởng lương",
                type: "days",
            },
            {
                name: "statutoryLeave",
                label: "Nghỉ việc riêng hưởng lương",
                type: "days",
            },
            {
                name: "nightPay",
                label: "Số ca đêm",
                type: "days",
            },
        ],
    },
    {
        title: "Phụ cấp",
        description: "Nhập mức phụ cấp theo tháng hoặc theo ca như mô tả.",
        fields: [
            {
                name: "nightAllowance",
                label: "Phụ cấp ca đêm",
                type: "currency",
                description: "Mức phụ cấp cho mỗi ca đêm.",
            },
            {
                name: "mealAllowance",
                label: "Phụ cấp ăn ca",
                type: "currency",
                description: "Mức phụ cấp ăn cho mỗi ca đêm.",
            },
            {
                name: "parkingAllowance",
                label: "Phụ cấp gửi xe",
                type: "currency",
                description: "Mức phụ cấp gửi xe theo tháng.",
            },
            {
                name: "hazardousAllowance",
                label: "Phụ cấp độc hại",
                type: "currency",
                description: "Mức phụ cấp theo tháng.",
            },
        ],
    },
    {
        title: "Thuế & bảo hiểm",
        description: "Mức đóng và các khoản giảm trừ áp dụng cho kỳ lương.",
        fields: [
            {
                name: "insuranceSalaryBase",
                label: "Lương làm căn cứ đóng bảo hiểm",
                type: "currency",
                description: "Có thể khác với lương cơ bản.",
            },
            {
                name: "healthInsuranceContribution",
                label: "Tỷ lệ bảo hiểm người lao động đóng",
                type: "percentage",
                description: "Ví dụ: 10,5%.",
            },
            {
                name: "numberOfDependents",
                label: "Số người phụ thuộc",
                type: "count",
                description: "Thông tin hiển thị trên bảng lương; cộng khoản giảm trừ tương ứng vào ô tổng giảm trừ.",
            },
            {
                name: "totalPersonalIncomeTaxDeductions",
                label: "Tổng giảm trừ thuế TNCN",
                type: "currency",
                description: "Nhập tổng mức giảm trừ áp dụng trong tháng.",
            },
        ],
    },
    {
        title: "Điều chỉnh khác",
        description: "Các khoản cộng hoặc trừ riêng trong kỳ.",
        fields: [
            {
                name: "otherDeductions",
                label: "Khấu trừ khác",
                type: "currency",
            },
            {
                name: "otherAdditions",
                label: "Bổ sung khác",
                type: "currency",
            },
        ],
    },
];
