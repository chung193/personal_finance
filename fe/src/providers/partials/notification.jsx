import { useEffect } from "react"
import { toast } from "@/components/ui/toast"

export default function Notification({ notification }) {
    useEffect(() => {
        if (!notification) return

        toast.add(notification)
    }, [notification])

    return null
}
