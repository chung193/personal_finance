import { DynamicIcon as LucideIcon } from "lucide-react/dynamic"
import glyphs from "@/utils/fontawesome.json"
import "@fortawesome/fontawesome-free/css/fontawesome.min.css"
import "@fortawesome/fontawesome-free/css/solid.min.css"
import "@fortawesome/fontawesome-free/css/regular.min.css"
import "@fortawesome/fontawesome-free/css/brands.min.css"

export function DynamicIcon({ name, className, ...props }) {
    if (!Object.hasOwn(glyphs, name)) return <LucideIcon name={name} className={className} {...props} />
    return <span {...props} className={`fa-${name.split("-")[1]} inline-flex items-center justify-center ${className}`}>{glyphs[name]}</span>
}
