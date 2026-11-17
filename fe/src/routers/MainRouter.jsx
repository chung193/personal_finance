import { Routes, Route, Link } from 'react-router-dom';
import Salary from '@/features/salary/SalaryPage';
import Test from '@/features/test';
import NotFound from '@/features/error/NotFoundPage'
import WalletPage from '@/features/wallet/WalletPage'
export default function MainRouter() {
    return (
        <div className="min-h-screen text-zinc-100 p-6">
            {/* Thanh điều hướng (Navbar) */}
            <nav className="flex gap-4 mb-6 border-b border-zinc-800 pb-4">
                <Link to="/" className="hover:text-blue-400 font-medium">Trang chủ</Link>
                <Link to="/test" className="hover:text-blue-400 font-medium">Giới thiệu</Link>
            </nav>

            {/* Khu vực hiển thị component tương ứng với URL */}
            <Routes>
                <Route path="/wallet" element={<WalletPage />} />
                <Route path="/test" element={<Test />} />
                <Route path="/" element={<Salary />} />
                <Route path="*" element={<NotFound />} />
            </Routes>
        </div>
    );
}