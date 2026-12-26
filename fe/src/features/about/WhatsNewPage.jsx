import { Link } from "react-router-dom";
import {
    ArrowRight,
    Calculator,
    Coins,
    LayoutGrid,
    Palette,
    ReceiptText,
    Send,
    Sparkles,
    TrendingUp,
    Wallet,
} from "lucide-react";
import { useLanguage } from "@/providers/languageContext";

const toneClasses = {
    primary: "bg-primary/10 text-primary",
    income: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    expense: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
    transfer: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
};

const entries = [
    {
        icon: Palette,
        tone: "primary",
        tag: ["Mới", "New"],
        title: ["Giao diện theo phong cách của bạn", "Make the interface your own"],
        description: [
            "Tùy chỉnh màu nhấn, màu nền, màu khoản thu/chi và biểu đồ cho cả chế độ sáng/tối. Đổi cỡ chữ, logo, favicon và bật nút tạo giao dịch nhanh trên mọi màn hình.",
            "Customize accent, background, income/expense and chart colors for light and dark mode. Change text size, logo, favicon and show the quick transaction button on every screen.",
        ],
    },
    {
        icon: Wallet,
        tone: "income",
        tag: ["Mới", "New"],
        title: ["Tổng số dư ví hiện tại", "Current total wallet balance"],
        description: [
            "Thẻ tổng quan hiển thị tổng số dư tất cả ví theo số liệu mới nhất từ máy chủ, giúp bạn nắm tiền đang có ngay khi mở ứng dụng.",
            "The dashboard card now shows the latest total balance across all wallets, so you know how much you have as soon as you open the app.",
        ],
    },
    {
        icon: ReceiptText,
        tone: "transfer",
        tag: ["Cải tiến", "Improved"],
        title: ["Giao dịch chia theo ngày", "Transactions grouped by day"],
        description: [
            "Danh sách giao dịch được nhóm theo từng ngày kèm số lượng giao dịch, dễ theo dõi và đối chiếu hơn. Mỗi khoản vẫn hiển thị số dư sau giao dịch.",
            "Transactions are grouped by day with a count for each day, making them easier to review and reconcile. Every row still shows the balance after the transaction.",
        ],
    },
    {
        icon: Sparkles,
        tone: "warning",
        tag: ["Cải tiến", "Improved"],
        title: ["Thêm chi tiêu nhanh thông minh", "Smarter quick expense entry"],
        description: [
            "Nhập câu tự nhiên, dùng máy tính tiền, nhập bằng giọng nói hoặc quét hóa đơn. Ứng dụng tự nhận diện số tiền, danh mục và ví; ví được phát hiện sẽ được chọn sẵn.",
            "Type a natural sentence, use the money calculator, dictate by voice or scan a receipt. The app detects the amount, category and wallet, and pre-selects the detected wallet.",
        ],
    },
    {
        icon: TrendingUp,
        tone: "expense",
        tag: ["Mới", "New"],
        title: ["Theo dõi hóa đơn theo thời gian", "Track bills over time"],
        description: [
            "So sánh chi tiêu của tối đa 20 danh mục theo ngày, tuần hoặc tháng trên cùng một biểu đồ, kèm tổng chi và bảng số liệu theo từng kỳ.",
            "Compare spending for up to 20 categories by day, week or month on one chart, with totals and period-by-period figures.",
        ],
    },
    {
        icon: Coins,
        tone: "income",
        tag: ["Mới", "New"],
        title: ["Tài sản ròng và giá thị trường", "Net worth and market prices"],
        description: [
            "Theo dõi vàng, bạc và các ngoại tệ phổ biến theo giá tham chiếu, xem lịch sử biến động và cộng số dư ví vào tổng tài sản ước tính.",
            "Track gold, silver and popular currencies at reference prices, review price history and add wallet balances to your estimated net worth.",
        ],
    },
    {
        icon: Calculator,
        tone: "primary",
        tag: ["Cải tiến", "Improved"],
        title: ["Tính lương có ngày lễ", "Salary calculation with holidays"],
        description: [
            "Bổ sung số giờ chuẩn và giờ làm ngày lễ; tiền làm ngày lễ được tính theo lương giờ × số giờ lễ × 4, giúp ước tính thực lĩnh sát hơn.",
            "Added standard hours and holiday hours; holiday pay is calculated as hourly rate × holiday hours × 4 for a more accurate take-home estimate.",
        ],
    },
    {
        icon: Send,
        tone: "transfer",
        tag: ["Mới", "New"],
        title: ["Telegram và thông báo", "Telegram and notifications"],
        description: [
            "Liên kết bot Telegram để tạo giao dịch bằng tin nhắn với ví và danh mục mặc định. Trung tâm thông báo và cảnh báo ngân sách giúp bạn không bỏ lỡ khoản quan trọng.",
            "Connect a Telegram bot to create transactions by message using default wallets and categories. The notification center and budget alerts keep you on top of important items.",
        ],
    },
];

export default function WhatsNewPage() {
    const { language } = useLanguage();
    const en = language === "en";
    const pick = (pair) => (en ? pair[1] : pair[0]);

    return (
        <main className="app-page">
            <section className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 via-card to-card p-6 shadow-sm sm:p-8">
                <div className="max-w-3xl space-y-4">
                    <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
                        <Sparkles className="size-3.5" aria-hidden="true" />
                        {en ? "Latest update" : "Bản cập nhật mới nhất"}
                    </span>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        {en ? "What's new in the latest version" : "Những cải tiến ở phiên bản mới"}
                    </h1>
                    <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                        {en
                            ? "The app has been upgraded with new tools that make tracking your finances faster and more intuitive."
                            : "Ứng dụng vừa được nâng cấp với nhiều tiện ích giúp việc theo dõi tài chính nhanh và trực quan hơn."}
                    </p>
                    <p className="inline-flex rounded-lg border bg-background/70 px-3 py-2 text-xs text-muted-foreground">
                        {en ? "Some features may differ between Web and Android." : "Một số tính năng có thể khác nhau giữa Web và Android."}
                    </p>
                </div>
            </section>

            <section className="grid gap-4 md:grid-cols-2" aria-label={en ? "Version highlights" : "Cải tiến phiên bản"}>
                {entries.map((entry) => {
                    const Icon = entry.icon;
                    return (
                        <article key={entry.title[1]} className="rounded-xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40 sm:p-5">
                            <div className="flex items-start gap-4">
                                <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${toneClasses[entry.tone]}`}>
                                    <Icon className="size-5" aria-hidden="true" />
                                </span>
                                <div className="min-w-0 space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="font-semibold text-card-foreground">{pick(entry.title)}</h2>
                                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                                            {pick(entry.tag)}
                                        </span>
                                    </div>
                                    <p className="text-sm leading-6 text-muted-foreground">{pick(entry.description)}</p>
                                </div>
                            </div>
                        </article>
                    );
                })}
            </section>

            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm">
                <div className="space-y-1">
                    <h2 className="font-semibold">{en ? "Want the full picture?" : "Muốn xem đầy đủ hơn?"}</h2>
                    <p className="text-sm text-muted-foreground">
                        {en ? "Explore every tool available in the app." : "Khám phá toàn bộ công cụ đang có trong ứng dụng."}
                    </p>
                </div>
                <Link
                    to="/features"
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                    <LayoutGrid className="size-4" aria-hidden="true" />
                    {en ? "Explore all features" : "Khám phá tất cả tính năng"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
            </section>
        </main>
    );
}
