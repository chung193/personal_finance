import { useState } from 'react'
import './App.css'
import Salary from './features/salary/SalaryPage'
import Test from './features/Test'
import MainLayout from "./layouts/MainLayout";

function App() {
  return (
    <>
      <MainLayout>
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Tổng quan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi tình hình tài chính của bạn.
          </p>
        </div>

        {/* Dashboard content */}
        <div className="grid gap-4 md:grid-cols-1 xl:grid-cols-1">
          <div className="rounded-xl border bg-white p-5">
            <Salary />
          </div>
        </div>
      </MainLayout>

    </>
  )
}

export default App
