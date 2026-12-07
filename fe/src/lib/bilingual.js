// Keep compact, commonly reused interface actions translated across the app.
const common = {
  "Thêm": "Add", "Tạo": "Create", "Sửa": "Edit", "Xóa": "Delete", "Xoá": "Delete", "Hủy": "Cancel", "Huỷ": "Cancel",
  "Lưu": "Save", "Tải lại": "Refresh", "Thử lại": "Try again", "Đóng": "Close", "Tìm kiếm": "Search", "Thao tác": "Actions",
  "Danh mục": "Categories", "Giao dịch": "Transactions", "Ví": "Wallets", "Tên": "Name", "Ngày": "Date", "Số tiền": "Amount", "Ghi chú": "Note", "Sự kiện": "Events", "Loại": "Type", "Trạng thái": "Status", "Tất cả": "All", "Ngân sách": "Budget", "Đã chi": "Spent", "Còn lại": "Remaining", "Email": "Email", "Mật khẩu": "Password", "Tổng thu": "Total income", "Tổng chi": "Total expenses"
};

export function bi(vietnamese, english = common[vietnamese] ?? "") {
  const savedLanguage = typeof localStorage !== "undefined" ? localStorage.getItem("finance-language") : null;
  const language = savedLanguage ?? (typeof document !== "undefined" ? document.documentElement.lang : "vi");
  return language === "en" ? english || vietnamese : vietnamese;
}
