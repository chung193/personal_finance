import './App.css'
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
        <MainRouter />
      </GlobalProvider>
    </ThemeProvider>
  )
}

export default App
