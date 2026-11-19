import './App.css'
import Salary from '@/features/salary/SalaryPage'
import MainLayout from "@/layouts/MainLayout";
import { ThemeProvider } from "@/components/theme-provider"
import Login from '@/features/authentication/LoginPage'
import { useEffect } from "react";
import MainRouter from '@/routers/MainRouter'
function App() {

  useEffect(() => {
  }, []);

  return (
    <ThemeProvider>
      <MainLayout>
        <MainRouter />
      </MainLayout>
    </ThemeProvider>
  )
}

export default App
