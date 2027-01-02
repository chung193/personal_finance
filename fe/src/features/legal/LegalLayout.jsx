import { Link } from "react-router-dom"
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react"
import FinanceLogo from "@/components/FinanceLogo"
import { ModeToggle } from "@/components/mode-toggle"

export default function LegalLayout({ children, title, description, type }) {
    const isPrivacy = type === "privacy"

    return (
        <div className="min-h-screen bg-background text-foreground">
            <header className="border-b border-border bg-card/80 backdrop-blur">
                <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
                    <Link to="/" aria-label="Persona Finance" className="w-32 sm:w-40">
                        <FinanceLogo className="w-full" />
                    </Link>
                    <div className="flex items-center gap-2">
                        <ModeToggle />
                        <Link to="/login" className="hidden rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-muted sm:inline-flex">
                            Đăng nhập
                        </Link>
                    </div>
                </div>
            </header>

            <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
                <div className="mb-8 flex items-start gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        {isPrivacy ? <ShieldCheck aria-hidden="true" size={23} /> : <FileText aria-hidden="true" size={23} />}
                    </span>
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Persona Finance</p>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
                    </div>
                </div>

                <article className="app-panel space-y-8 p-5 leading-7 sm:p-8">
                    {children}
                </article>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
                    <Link to="/" className="inline-flex items-center gap-2 font-medium text-primary hover:underline">
                        <ArrowLeft aria-hidden="true" size={16} />
                        Về trang chủ
                    </Link>
                    <div className="flex gap-4">
                        <Link to="/proxy" className="hover:text-foreground hover:underline">Chính sách bảo mật</Link>
                        <Link to="/terms" className="hover:text-foreground hover:underline">Điều khoản sử dụng</Link>
                    </div>
                </div>
            </main>
        </div>
    )
}
