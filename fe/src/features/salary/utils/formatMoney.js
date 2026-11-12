
export const formatMoney = (value) => {
    return new Intl.NumberFormat("vi-VN", {
        style: "decimal",
        maximumFractionDigits: 0,
    }).format(value || 0);
};
