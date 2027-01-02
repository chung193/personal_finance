import { lazy, Suspense } from "react";
import { Routes, Route } from 'react-router-dom';
import { ForgotPasswordPage, ResetPasswordPage } from '@/features/authentication/PasswordResetPages'
import { RequireAdmin, RequireAuth } from "@/routers/RequireAuth";
import { useLanguage } from "@/providers/languageContext";

const MainLayout = lazy(() => import("@/layouts/MainLayout"));
const AuthLayout = lazy(() => import("@/layouts/AuthLayout"));
const Reports = lazy(() => import("@/features/planning/Reports"));
const BillTrackingPage = lazy(() => import("@/features/planning/BillTrackingPage"));
const WhatsNewPage = lazy(() => import("@/features/about/WhatsNewPage"));
const AllFeaturesPage = lazy(() => import("@/features/about/AllFeaturesPage"));
const DonatePage = lazy(() => import("@/features/about/DonatePage"));
const Family = lazy(() => import("@/features/planning/Family"));
const Subscriptions = lazy(() => import("@/features/planning/Subscriptions"));
const Salary = lazy(() => import("@/features/salary/SalaryPage"));
const Test = lazy(() => import("@/features/Test"));
const NotFound = lazy(() => import("@/features/error/NotFoundPage"));
const WalletPage = lazy(() => import("@/features/wallet/WalletPage"));
const CategoryPage = lazy(() => import("@/features/category/CategoryPage"));
const EventPage = lazy(() => import("@/features/event/EventPage"));
const EventDetailsPage = lazy(() => import("@/features/event/EventDetailsPage"));
const TransactionPage = lazy(() => import("@/features/transaction/TransactionPage"));
const LoanManagementPage = lazy(() => import("@/features/loan/LoanManagementPage"));
const BudgetPage = lazy(() => import("@/features/budget/BudgetPage"));
const DashboardPage = lazy(() => import("@/features/dashboard/DashboardPage"));
const CreditCardPage = lazy(() => import("@/features/credit-card/CreditCardPage"));
const LoginPage = lazy(() => import("@/features/authentication/LoginPage"));
const RegisterPage = lazy(() => import("@/features/authentication/RegisterPage"));
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage"));
const UserManagementPage = lazy(() => import("@/features/users/UserManagementPage"));
const SplitExpensesPage = lazy(() => import("@/features/split-expenses/SplitExpensesPage"));
const NetWorthPage = lazy(() => import("@/features/assets/NetWorthPage"));
const NotificationsPage = lazy(() => import("@/features/notifications/NotificationsPage"));
const PrivacyPolicyPage = lazy(() => import("@/features/legal/PrivacyPolicyPage"));
const TermsPage = lazy(() => import("@/features/legal/TermsPage"));

export default function MainRouter() {
    // Re-render translated labels and generated columns on language changes.
    const { language } = useLanguage();
    return (
        <Suspense fallback={<div className="p-6 text-center" role="status">
            {language === "en" ? "Loading…" : "Đang tải…"}
        </div>}>
            <Routes>
                <Route element={<RequireAuth />}>
                  <Route path="/" element={<MainLayout />}>
                    <Route index element={<DashboardPage />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/bill-tracking" element={<BillTrackingPage />} />
                    <Route path="/families" element={<Family />} />
                    <Route path="/subscriptions" element={<Subscriptions />} />
                    <Route path="/wallets" element={<WalletPage />} />
                    <Route path="/net-worth" element={<NetWorthPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/credit-cards" element={<CreditCardPage />} />
                    <Route path="/categories" element={<CategoryPage />} />
                    <Route path="/events" element={<EventPage />} />
                    <Route path="/events/:id" element={<EventDetailsPage />} />
                    <Route path="/transactions" element={<TransactionPage />} />
                    <Route path="/loans" element={<LoanManagementPage />} />
                    <Route path="/budgets" element={<BudgetPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route element={<RequireAdmin />}>
                        <Route path="/users" element={<UserManagementPage />} />
                    </Route>
                    <Route path="/test" element={<Test />} />
                    <Route path="/salary" element={<Salary />} />
                    <Route path="/split-expenses" element={<SplitExpensesPage />} />
                    <Route path="/whats-new" element={<WhatsNewPage />} />
                    <Route path="/features" element={<AllFeaturesPage />} />
                    <Route path="/donate" element={<DonatePage />} />
                  </Route>
                </Route>
                <Route element={<AuthLayout />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                 <Route path="/reset-password" element={<ResetPasswordPage />} />
                 </Route>
                 <Route path="/proxy" element={<PrivacyPolicyPage />} />
                 <Route path="/terms" element={<TermsPage />} />
                 <Route path="*" element={<NotFound />} />
            </Routes>
        </Suspense>
    );
}
