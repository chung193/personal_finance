import './App.css'
import Salary from '@/features/salary/SalaryPage'
import MainLayout from "@/layouts/MainLayout";
import { ThemeProvider } from "@/components/theme-provider"

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <MainLayout>
        <Salary />
      </MainLayout>
    </ThemeProvider>
  )
}

export default App
