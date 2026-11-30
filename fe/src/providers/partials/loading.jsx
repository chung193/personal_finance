
export default function Loading({ text = "Đang tải..." }) {
    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-background/70 backdrop-blur-sm"
            role="status"
            aria-live="polite"
        >
            <div className="flex items-center gap-3 rounded-lg px-5 py-4">
                <span
                    className="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent"
                    aria-hidden="true"
                />
                <span>{text}</span>
            </div>
        </div>
    )
}
