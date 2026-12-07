import { Routes, Route } from 'react-router-dom';
import Salary from '@/features/salary/SalaryPage';
import Test from '@/features/test';
import NotFound from '@/features/error/NotFoundPage'
import WalletPage from '@/features/wallet/WalletPage'
import CategoryPage from '@/features/category/CategoryPage'
import EventPage from '@/features/event/EventPage'
import EventDetailsPage from '@/features/event/EventDetailsPage'
import TransactionPage from '@/features/transaction/TransactionPage'
import LoanManagementPage from '@/features/loan/LoanManagementPage'
import BudgetPage from '@/features/budget/BudgetPage'
import DashboardPage from '@/features/dashboard/DashboardPage'
import CreditCardPage from '@/features/credit-card/CreditCardPage'
import LoginPage from '@/features/authentication/LoginPage'
import RegisterPage from '@/features/authentication/RegisterPage'
import { ForgotPasswordPage, ResetPasswordPage } from '@/features/authentication/PasswordResetPages'
import MainLayout from "@/layouts/MainLayout";
import AuthLayout from "@/layouts/AuthLayout";
import SettingsPage from "@/features/settings/SettingsPage";
import UserManagementPage from "@/features/users/UserManagementPage";
import SplitExpensesPage from "@/features/split-expenses/SplitExpensesPage";
import { RequireAdmin, RequireAuth } from "@/routers/RequireAuth";
import { useLanguage } from "@/providers/LanguageProvider";

export default function MainRouter() {
    const { language } = useLanguage();
    // Subscribe the route tree so bi() labels and generated table columns refresh immediately.
    void language;
    return (
        <Routes>
            <Route element={<RequireAuth />}>
              <Route path="/" element={<MainLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/reports" element={<DashboardPage />} />
                <Route path="/wallets" element={<WalletPage />} />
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
              </Route>
            </Route>
            <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}
