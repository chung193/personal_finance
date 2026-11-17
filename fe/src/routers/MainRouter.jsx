import { Routes, Route, Link } from 'react-router-dom';
import Salary from '@/features/salary/SalaryPage';
import Test from '@/features/test';
import NotFound from '@/features/error/NotFoundPage'
import WalletPage from '@/features/wallet/WalletPage'
import CategoryPage from '@/features/category/CategoryPage'
import EventPage from '@/features/event/EventPage'
import TransactionPage from '@/features/transaction/TransactionPage'


export default function MainRouter() {
    return (
        <Routes>
            <Route path="/wallets" element={<WalletPage />} />
            <Route path="/categories" element={<CategoryPage />} />
            <Route path="/events" element={<EventPage />} />
            <Route path="/transactions" element={<TransactionPage />} />
            <Route path="/test" element={<Test />} />
            <Route path="/salary" element={<Salary />} />
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}