import './App.css'
import { ThemeProvider } from "@/components/theme-provider"
import { useEffect } from "react";
import MainRouter from '@/routers/MainRouter'
import GlobalProvider from "@/providers/globalProvider"
import { LanguageProvider } from "@/providers/LanguageProvider"
function App() {
  useEffect(() => {
  }, []);

  return (
    <ThemeProvider>
      <LanguageProvider>
        <GlobalProvider>
          <MainRouter />
        </GlobalProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}

export default App
