import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { bi } from "@/lib/bilingual"

export default function NotFound() {
    return (
        <div className="app-page">
            <section className="app-panel mx-auto max-w-xl px-6 py-12 text-center">
                <p className="text-sm font-semibold text-primary">404</p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight">{bi("Không tìm thấy trang", "Page not found")}</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    {bi("Đường dẫn này không tồn tại hoặc đã được thay đổi.", "This address does not exist or may have changed.")}
                </p>
                <Button className="mt-6" render={<Link to="/" />}>
                    {bi("Về tổng quan", "Back to overview")}
                </Button>
            </section>
        </div>
    )
}
