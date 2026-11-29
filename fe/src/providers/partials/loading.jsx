
export default function Loading() {
    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-background/70 backdrop-blur-sm"
            role="status"
            aria-live="polite"
        >
            <div className="flex items-center gap-3 rounded-lg border bg-background px-5 py-4 shadow-lg">
                <span
                    className="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent"
                    aria-hidden="true"
                />
                <span>Đang tải...</span>
            </div>
        </div>
    )
}
