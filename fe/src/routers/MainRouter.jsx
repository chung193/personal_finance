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
import LoginPage from '@/features/authentication/LoginPage'
import MainLayout from "@/layouts/MainLayout";
import AuthLayout from "@/layouts/AuthLayout";

export default function MainRouter() {
    return (
        <Routes>
            <Route path="/" element={<MainLayout />}>
                <Route path="/wallets" element={<WalletPage />} />
                <Route path="/categories" element={<CategoryPage />} />
                <Route path="/events" element={<EventPage />} />
                <Route path="/events/:id" element={<EventDetailsPage />} />
                <Route path="/transactions" element={<TransactionPage />} />
                <Route path="/loans" element={<LoanManagementPage />} />
                <Route path="/budgets" element={<BudgetPage />} />
                <Route path="/test" element={<Test />} />
                <Route path="/salary" element={<Salary />} />
            </Route>
            <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}
