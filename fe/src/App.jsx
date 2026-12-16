import './App.css'
import { ThemeProvider } from "@/components/theme-provider"
import MainRouter from '@/routers/MainRouter'
import GlobalProvider from "@/providers/globalProvider"
import { LanguageProvider } from "@/providers/LanguageProvider"

function App() {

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
