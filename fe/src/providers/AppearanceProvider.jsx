import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from "react"
import { useTheme } from "@/components/theme-provider"

const STORAGE_KEY = "finance-appearance"
const DEFAULTS = {
    light: {
        primary: "#176b87", background: "#f7f9fb", surface: "#ffffff", text: "#18232c",
        income: "#16734a", expense: "#b93832",
        chart1: "#277da1", chart2: "#25835a", chart3: "#c48926", chart4: "#b14f75", chart5: "#6957a5",
    },
    dark: {
        primary: "#50c0d5", background: "#101923", surface: "#1a2733", text: "#e8f0f5",
        income: "#55d69e", expense: "#ff8178",
        chart1: "#50c0d5", chart2: "#55d69e", chart3: "#f3c36b", chart4: "#f28db0", chart5: "#b5a1ff",
    },
}
const COLOR_VARS = {
    primary: "--primary", background: "--background", surface: "--card", text: "--foreground",
    income: "--money-income", expense: "--money-expense",
    chart1: "--chart-1", chart2: "--chart-2", chart3: "--chart-3", chart4: "--chart-4", chart5: "--chart-5",
}
const AppearanceContext = createContext(null)

function readSettings() {
    try {
        const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")
        return {
            fontSize: Math.min(20, Math.max(14, Number(value.fontSize) || 16)),
            colors: value.colors && typeof value.colors === "object" ? value.colors : {},
            logo: typeof value.logo === "string" ? value.logo : "",
            favicon: typeof value.favicon === "string" ? value.favicon : "",
            quickTransactionButton: value.quickTransactionButton !== false,
        }
    } catch {
        return { fontSize: 16, colors: {}, logo: "", favicon: "", quickTransactionButton: true }
    }
}

function contrastText(hex) {
    const parts = hex.replace("#", "").match(/.{2}/g)?.map((part) => parseInt(part, 16) / 255) || [0, 0, 0]
    const luminance = parts.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
        .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0)
    return luminance > 0.42 ? "#10202b" : "#ffffff"
}

export function AppearanceProvider({ children }) {
    const [settings, setSettings] = useState(readSettings)
    const { theme } = useTheme()
    const mode = theme === "system"
        ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
        : theme

    useLayoutEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
        const root = document.documentElement
        root.style.fontSize = `${settings.fontSize}px`
        const colors = { ...DEFAULTS[mode], ...(settings.colors?.[mode] || {}) }
        for (const [key, variable] of Object.entries(COLOR_VARS)) {
            const value = colors[key]
            if (value) root.style.setProperty(variable, value)
            else root.style.removeProperty(variable)
        }
        const primary = colors.primary
        const surface = colors.surface
        const background = colors.background
        const text = colors.text
        if (primary) {
            root.style.setProperty("--ring", primary)
            root.style.setProperty("--sidebar-primary", primary)
            root.style.setProperty("--primary-foreground", contrastText(primary))
            root.style.setProperty("--sidebar-primary-foreground", contrastText(primary))
        } else {
            root.style.removeProperty("--ring")
            root.style.removeProperty("--sidebar-primary")
        }
        if (background) root.style.setProperty("--sidebar", background)
        else root.style.removeProperty("--sidebar")
        if (surface) root.style.setProperty("--sidebar-accent", surface)
        else root.style.removeProperty("--sidebar-accent")
        if (surface) root.style.setProperty("--popover", surface)
        else root.style.removeProperty("--popover")
        if (text) {
            root.style.setProperty("--card-foreground", text)
            root.style.setProperty("--popover-foreground", text)
            root.style.setProperty("--sidebar-foreground", text)
        } else {
            root.style.removeProperty("--card-foreground")
            root.style.removeProperty("--popover-foreground")
            root.style.removeProperty("--sidebar-foreground")
        }
        let icon = document.querySelector('link[rel="icon"]')
        if (!icon) {
            icon = document.createElement("link")
            icon.rel = "icon"
            document.head.appendChild(icon)
        }
        icon.href = settings.favicon || "/only-logo.png"
        document.querySelectorAll('link[rel="apple-touch-icon"]').forEach((link) => {
            link.href = settings.favicon || "/only-logo.png"
        })
    }, [settings, mode])

    const update = useCallback((patch) => setSettings((current) => ({ ...current, ...patch })), [])
    const setColor = useCallback((key, value) => setSettings((current) => ({
        ...current,
        colors: { ...current.colors, [mode]: { ...(current.colors?.[mode] || {}), [key]: value } },
    })), [mode])
    const resetAppearance = useCallback(() => setSettings({ fontSize: 16, colors: DEFAULTS, logo: "", favicon: "" }), [])
    const value = useMemo(() => ({
        settings,
        mode,
        defaults: DEFAULTS[mode],
        setColor,
        setFontSize: (fontSize) => update({ fontSize: Number(fontSize) }),
        setLogo: (logo) => update({ logo }),
        setFavicon: (favicon) => update({ favicon }),
        setQuickTransactionButton: (quickTransactionButton) => update({ quickTransactionButton }),
        resetAppearance,
    }), [settings, mode, setColor, update, resetAppearance])

    return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>
}

export function useAppearance() {
    const value = useContext(AppearanceContext)
    if (!value) throw new Error("useAppearance must be used inside AppearanceProvider")
    return value
}
