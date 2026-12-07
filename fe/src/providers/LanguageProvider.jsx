import { createContext, useContext, useEffect, useMemo, useState } from "react";

const translations = {
  vi: {
    overview: "TỔNG QUAN", transactions: "Giao dịch", finance: "QUẢN LÝ TÀI CHÍNH", categories: "Danh mục", events: "Sự kiện", wallets: "Ví", cards: "Thẻ tín dụng", loans: "Vay & cho vay", budgets: "Ngân sách", admin: "QUẢN TRỊ", users: "Người dùng", utilities: "TIỆN ÍCH", salary: "Tính lương", split: "Chia tiền", settings: "Cài đặt", search: "Tìm khoản chi theo ghi chú", openMenu: "Mở menu", notifications: "Thông báo", noNotifications: "Bạn chưa có thông báo mới.", account: "Thông tin tài khoản", administrator: "Quản trị viên", user: "Người dùng", logout: "Đăng xuất", language: "Ngôn ngữ", dashboard: "Tổng quan", theme: "Giao diện", light: "Sáng", dark: "Tối", system: "Theo hệ thống", welcome: "Chào mừng bạn quay lại!", loginHint: "Đăng nhập để tiếp tục quản lý tài chính của bạn.", registerPrompt: "Chưa có tài khoản?", register: "Đăng ký", loginPrompt: "Đã có tài khoản?", login: "Đăng nhập", secure: "Không gian quản lý tài chính an toàn", tagline: "Quản lý thu nhập, chi tiêu và tài sản của bạn trên một nền tảng duy nhất. Đơn giản, trực quan và hiệu quả.", email: "Email", password: "Mật khẩu", forgot: "Quên mật khẩu?", enterPassword: "Nhập mật khẩu", hidePassword: "Ẩn mật khẩu", showPassword: "Hiện mật khẩu", remember: "Ghi nhớ đăng nhập", signingIn: "Đang đăng nhập...", signIn: "Đăng nhập", createAccount: "Tạo tài khoản", fullName: "Họ tên", confirmPassword: "Nhập lại mật khẩu", creating: "Đang tạo...", loginFailed: "Đăng nhập thất bại. Vui lòng thử lại.", accountCreated: "Tạo tài khoản thành công. Hãy đăng nhập.", registerFailed: "Không thể tạo tài khoản."
  },
  en: {
    overview: "OVERVIEW", transactions: "Transactions", finance: "FINANCE MANAGEMENT", categories: "Categories", events: "Events", wallets: "Wallets", cards: "Credit cards", loans: "Loans", budgets: "Budgets", admin: "ADMINISTRATION", users: "Users", utilities: "TOOLS", salary: "Salary calculator", split: "Split expenses", settings: "Settings", search: "Search expenses by note", openMenu: "Open menu", notifications: "Notifications", noNotifications: "You have no new notifications.", account: "Account information", administrator: "Administrator", user: "User", logout: "Log out", language: "Language", dashboard: "Dashboard", theme: "Theme", light: "Light", dark: "Dark", system: "System", welcome: "Welcome back!", loginHint: "Sign in to continue managing your finances.", registerPrompt: "Don't have an account?", register: "Register", loginPrompt: "Already have an account?", login: "Sign in", secure: "Secure personal finance workspace", tagline: "Manage your income, expenses and assets in one place. Simple, clear and effective.", email: "Email", password: "Password", forgot: "Forgot password?", enterPassword: "Enter your password", hidePassword: "Hide password", showPassword: "Show password", remember: "Remember me", signingIn: "Signing in...", signIn: "Sign in", createAccount: "Create account", fullName: "Full name", confirmPassword: "Confirm password", creating: "Creating...", loginFailed: "Sign in failed. Please try again.", accountCreated: "Account created successfully. Please sign in.", registerFailed: "Could not create your account."
  }
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => localStorage.getItem("finance-language") === "en" ? "en" : "vi");
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  const changeLanguage = (value) => {
    localStorage.setItem("finance-language", value);
    setLanguage(value);
  };
  const value = useMemo(() => ({ language, setLanguage: changeLanguage, t: (key) => translations[language][key] ?? key }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
