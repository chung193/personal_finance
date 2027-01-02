import { useAppearance } from "@/providers/appearanceContext"

export default function FinanceLogo({ className = "", alt = "Persona Finance" }) {
    const { settings } = useAppearance()
    if (settings.logo) {
        return <img src={settings.logo} alt={alt} className={`aspect-[4782/1101] object-contain ${className}`} />
    }

    return (
        <span className={`inline-flex items-center gap-2.5 text-current ${className}`} aria-label={alt}>
            <img src="/finance-logo.png" alt="" className="size-8 shrink-0 object-contain" />
            <span className="truncate text-[1.15em] font-bold tracking-tight">Persona Finance</span>
        </span>
    )
}
