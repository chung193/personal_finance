import './App.css'
import { ThemeProvider } from "@/components/theme-provider"
import MainRouter from '@/routers/MainRouter'
import GlobalProvider from "@/providers/globalProvider"
import { LanguageProvider } from "@/providers/LanguageProvider"
import { AppearanceProvider } from "@/providers/AppearanceProvider"

function App() {

  return (
    <ThemeProvider>
      <AppearanceProvider>
        <LanguageProvider>
          <GlobalProvider>
            <MainRouter />
          </GlobalProvider>
        </LanguageProvider>
      </AppearanceProvider>
    </ThemeProvider>
  )
}

export default App
