import { iconNames as lucide } from "lucide-react/dynamic"
import glyphs from "./fontawesome.json"

export const iconNames = [...lucide, ...Object.keys(glyphs)]
