import { useAppearance } from "@/providers/appearanceContext"

export default function FinanceLogo({ className = "", alt = "Finance" }) {
    const { mode, settings } = useAppearance()
    if (settings.logo) {
        return <img src={settings.logo} alt={alt} className={`aspect-[4782/1101] object-contain ${className}`} />
    }

    const src = mode === "dark" ? "/logo-dark.png" : "/logo-light.png"
    // Keep the gradient mark. Only the lettering follows the surrounding text color.
    return (
        <span className={`relative inline-block aspect-[4782/1101] ${className}`}>
            <img src={src} alt={alt} className="size-full [clip-path:inset(0_73%_0_0)]" />
            <span
                aria-hidden="true"
                className="absolute inset-0 bg-current [clip-path:inset(0_0_0_27%)]"
                style={{ mask: `url("${src}") center / 100% 100% no-repeat` }}
            />
        </span>
    )
}
