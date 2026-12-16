import { createContext, useContext } from "react"

export const GlobalContext = createContext(null)

export function useGlobalContext() {
    const context = useContext(GlobalContext)
    if (!context) throw new Error("useGlobalContext must be used inside GlobalProvider")
    return context
}
