import { LoaderCircle } from "lucide-react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"

export default function Modal({ title, open, handleClose, children, loading = false }) {
    return (
        <Dialog
            open={open}
            onOpenChange={(isOpen) => {
                if (!isOpen) handleClose()
            }}
        >

            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-md sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                </DialogHeader>
                <div className="relative" aria-busy={loading}>
                    <div
                        className={loading ? "invisible pointer-events-none" : undefined}
                        aria-hidden={loading}
                    >
                        {children}
                    </div>
                    {loading && (
                        <div
                            className="absolute inset-0 z-10 flex min-h-36 items-center justify-center gap-2 bg-popover/80 text-sm text-muted-foreground backdrop-blur-sm"
                            role="status"
                            aria-live="polite"
                        >
                            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                            Đang tải...
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
