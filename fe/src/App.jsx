import './App.css'
import MainLayout from "@/layouts/MainLayout";
import { ThemeProvider } from "@/components/theme-provider"
import { useEffect } from "react";
import MainRouter from '@/routers/MainRouter'
import GlobalProvider from "@/providers/globalProvider"
function App() {
  useEffect(() => {
  }, []);

  return (
    <ThemeProvider>
      <GlobalProvider>
        <MainLayout>
          <MainRouter />
        </MainLayout>
      </GlobalProvider>
    </ThemeProvider>
  )
}

export default App
