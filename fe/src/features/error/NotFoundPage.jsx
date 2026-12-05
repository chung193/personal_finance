import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"

export default function NotFound() {
    return (
        <div className="app-page">
            <section className="app-panel mx-auto max-w-xl px-6 py-12 text-center">
                <p className="text-sm font-semibold text-primary">404</p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight">Không tìm thấy trang</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Đường dẫn này không tồn tại hoặc đã được thay đổi.
                </p>
                <Button className="mt-6" render={<Link to="/" />}>
                    Về tổng quan
                </Button>
            </section>
        </div>
    )
}