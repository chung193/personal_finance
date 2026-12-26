import { Link } from "react-router-dom";
import {
    ArrowLeftRight,
    ArrowRight,
    Banknote,
    Bell,
    CalendarDays,
    Camera,
    ChartNoAxesCombined,
    Coins,
    CreditCard,
    HandCoins,
    Languages,
    LayoutDashboard,
    Palette,
    PiggyBank,
    ReceiptText,
    Send,
    Settings,
    Sparkles,
    Trash2,
    TrendingUp,
    Users,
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

const groups = [
    {
        icon: ChartNoAxesCombined,
        tone: "primary",
        title: ["Tổng quan & phân tích", "Overview & analytics"],
        description: ["Nắm nhanh dòng tiền và hiệu quả chi tiêu.", "Understand cash flow and spending at a glance."],
        items: [
            {
                icon: LayoutDashboard,
                isNew: true,
                title: ["Tổng quan tháng", "Monthly overview"],
                description: [
                    "Thu chi, ngân sách, biểu đồ, tổng số dư ví hiện tại và giao dịch gần đây trong tháng.",
                    "Income, expenses, budgets, charts, current total wallet balance and recent transactions for the month.",
                ],
            },
            {
                icon: ChartNoAxesCombined,
                title: ["Báo cáo", "Reports"],
                description: [
                    "Xem thu chi theo quý, năm, ví và danh mục với biểu đồ trực quan.",
                    "Review income and expenses by quarter, year, wallet and category with clear charts.",
                ],
            },
            {
                icon: TrendingUp,
                isNew: true,
                title: ["Theo dõi hóa đơn", "Bill tracking"],
                description: [
                    "So sánh tối đa 20 danh mục chi tiêu theo ngày, tuần hoặc tháng trên cùng biểu đồ.",
                    "Compare up to 20 expense categories by day, week or month on one chart.",
                ],
            },
            {
                icon: Coins,
                isNew: true,
                title: ["Tài sản ròng", "Net worth"],
                description: [
                    "Theo dõi vàng, bạc, ngoại tệ theo giá tham chiếu, lịch sử biến động và tổng tài sản ước tính.",
                    "Track gold, silver and currencies at reference prices, price history and estimated total net worth.",
                ],
            },
            {
                icon: Bell,
                title: ["Thông báo", "Notifications"],
                description: [
                    "Trung tâm thông báo, cảnh báo ngân sách và nhắc nhở các khoản quan trọng.",
                    "Notification center, budget alerts and reminders for important items.",
                ],
            },
        ],
    },
    {
        icon: ArrowLeftRight,
        tone: "transfer",
        title: ["Giao dịch", "Transactions"],
        description: ["Ghi chép, tìm kiếm và quản lý mọi khoản thu chi.", "Record, search and manage every income and expense."],
        items: [
            {
                icon: ReceiptText,
                isNew: true,
                title: ["Sổ giao dịch", "Transaction ledger"],
                description: [
                    "Lọc theo ví, danh mục, sự kiện, loại, khoảng tiền và ghi chú; nhóm theo ngày; xem số dư sau giao dịch.",
                    "Filter by wallet, category, event, type, amount range and note; group by day; view balance after each transaction.",
                ],
            },
            {
                icon: Sparkles,
                isNew: true,
                title: ["Thêm giao dịch nhanh", "Quick transaction entry"],
                description: [
                    "Nhập câu tự nhiên, biểu thức tính tiền hoặc giọng nói; tự nhận diện số tiền, danh mục và ví.",
                    "Type a natural sentence, a money expression or use voice input; detect amount, category and wallet automatically.",
                ],
            },
            {
                icon: Camera,
                isNew: true,
                title: ["Quét hóa đơn", "Receipt scanning"],
                description: [
                    "Chụp ảnh hóa đơn để trích xuất khoản chi và các dòng sản phẩm.",
                    "Photograph a receipt to extract the expense and its line items.",
                ],
            },
            {
                icon: ArrowLeftRight,
                title: ["Chuyển tiền giữa các ví", "Transfers between wallets"],
                description: [
                    "Ghi nhận chuyển khoản nội bộ và tự điều chỉnh số dư của cả hai ví.",
                    "Record internal transfers and automatically adjust both wallet balances.",
                ],
            },
            {
                icon: CalendarDays,
                title: ["Giao dịch theo sự kiện", "Event transactions"],
                description: [
                    "Gắn khoản thu chi với sự kiện để thống kê chi phí và tiến độ.",
                    "Attach income and expenses to events to track costs and progress.",
                ],
            },
            {
                icon: Trash2,
                title: ["Sửa, xóa và xóa hàng loạt", "Edit, delete and bulk delete"],
                description: [
                    "Chỉnh sửa giao dịch hoặc chọn nhiều khoản để xóa, số dư ví được hoàn lại tương ứng.",
                    "Edit transactions or select several to delete, with wallet balances restored accordingly.",
                ],
            },
        ],
    },
    {
        icon: Wallet,
        tone: "income",
        title: ["Ví & tài sản", "Wallets & assets"],
        description: ["Quản lý tiền mặt, ngân hàng, thẻ và các khoản vay.", "Manage cash, banks, cards and loans."],
        items: [
            {
                icon: Wallet,
                title: ["Quản lý ví", "Wallet management"],
                description: [
                    "Tiền mặt, ngân hàng, ví điện tử, thẻ tín dụng; theo dõi số dư và lịch sử giao dịch từng ví.",
                    "Cash, bank accounts, e-wallets and credit cards with balances and transaction history per wallet.",
                ],
            },
            {
                icon: CreditCard,
                title: ["Thẻ tín dụng", "Credit cards"],
                description: [
                    "Theo dõi hạn mức, dư nợ, sao kê tháng, ngày đến hạn và nhắc thanh toán.",
                    "Track credit limits, outstanding balance, monthly statements, due dates and payment reminders.",
                ],
            },
            {
                icon: HandCoins,
                title: ["Vay & cho vay", "Loans"],
                description: [
                    "Quản lý khoản vay, cho vay, trạng thái và tất toán khi hoàn tất.",
                    "Manage borrowing and lending, statuses and completion when settled.",
                ],
            },
            {
                icon: Users,
                title: ["Gia đình", "Family"],
                description: [
                    "Ví chung và sổ thu chi gia đình cho các thành viên.",
                    "Shared wallets and a family ledger for members.",
                ],
            },
        ],
    },
    {
        icon: PiggyBank,
        tone: "warning",
        title: ["Kế hoạch", "Planning"],
        description: ["Lập ngân sách, theo dõi mục tiêu và tính toán thu nhập.", "Budget, track goals and calculate income."],
        items: [
            {
                icon: PiggyBank,
                title: ["Ngân sách", "Budgets"],
                description: [
                    "Đặt hạn mức theo danh mục/tháng, sao chép tháng trước và cảnh báo khi sắp hoặc đã vượt ngân sách.",
                    "Set monthly category limits, copy the previous month and get alerts when approaching or exceeding a budget.",
                ],
            },
            {
                icon: CalendarDays,
                title: ["Sự kiện", "Events"],
                description: [
                    "Gom giao dịch theo sự kiện, xem tổng thu chi và tiến độ hoàn thành.",
                    "Group transactions by event and review totals and completion progress.",
                ],
            },
            {
                icon: Bell,
                title: ["Lịch thanh toán & định kỳ", "Payments & subscriptions"],
                description: [
                    "Quản lý đăng ký định kỳ và các khoản sắp đến hạn thanh toán.",
                    "Manage recurring subscriptions and upcoming payments.",
                ],
            },
            {
                icon: HandCoins,
                title: ["Chia tiền nhóm", "Split expenses"],
                description: [
                    "Tạo nhóm, thêm thành viên và các khoản chi để chia tiền tiện lợi.",
                    "Create groups, add members and expenses to split costs easily.",
                ],
            },
            {
                icon: Banknote,
                isNew: true,
                title: ["Tính lương", "Salary calculator"],
                description: [
                    "Ước tính thực lĩnh với giờ chuẩn, tăng ca, ngày lễ (hệ số ×4) và các khoản khấu trừ.",
                    "Estimate take-home pay with standard hours, overtime, holidays (×4 multiplier) and deductions.",
                ],
            },
        ],
    },
    {
        icon: Palette,
        tone: "expense",
        title: ["Tiện ích & cá nhân hóa", "Tools & personalization"],
        description: ["Tùy biến trải nghiệm và kết nối thêm nhiều công cụ.", "Customize your experience and connect more tools."],
        items: [
            {
                icon: Send,
                isNew: true,
                title: ["Telegram bot", "Telegram bot"],
                description: [
                    "Liên kết bot để tạo giao dịch bằng tin nhắn với ví và danh mục mặc định.",
                    "Connect a bot to create transactions by message using default wallets and categories.",
                ],
            },
            {
                icon: Palette,
                isNew: true,
                title: ["Giao diện cá nhân hóa", "Personalized appearance"],
                description: [
                    "Sáng/tối/hệ thống, màu sắc, cỡ chữ, logo, favicon và nút tạo nhanh giao dịch.",
                    "Light/dark/system mode, colors, text size, logo, favicon and the quick transaction button.",
                ],
            },
            {
                icon: Languages,
                title: ["Song ngữ Việt/Anh", "Vietnamese/English interface"],
                description: [
                    "Chuyển đổi ngôn ngữ giao diện trên bản web.",
                    "Switch the interface language on the web app.",
                ],
            },
            {
                icon: Users,
                title: ["Quản trị người dùng", "User administration"],
                description: [
                    "Quản trị viên quản lý tài khoản và phân quyền người dùng.",
                    "Administrators manage user accounts and permissions.",
                ],
            },
            {
                icon: Settings,
                title: ["Tài khoản & đồng bộ", "Account & sync"],
                description: [
                    "Đăng nhập, quên mật khẩu, dữ liệu đồng bộ giữa Web và Android; xóa dữ liệu tài chính khi cần.",
                    "Sign in, password recovery, data synced between Web and Android, and the option to clear financial data.",
                ],
            },
        ],
    },
];

export default function AllFeaturesPage() {
    const { language } = useLanguage();
    const en = language === "en";
    const pick = (pair) => (en ? pair[1] : pair[0]);
    const totalFeatures = groups.reduce((sum, group) => sum + group.items.length, 0);

    return (
        <main className="app-page">
            <section className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 via-card to-card p-6 shadow-sm sm:p-8">
                <div className="max-w-3xl space-y-4">
                    <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
                        <Sparkles className="size-3.5" aria-hidden="true" />
                        {en ? "Feature catalog" : "Danh mục tính năng"}
                    </span>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        {en ? "Everything you need to manage your finances" : "Mọi thứ bạn cần để quản lý tài chính"}
                    </h1>
                    <p className="text-sm leading-6 text-muted-foreground sm:text-base">
                        {en
                            ? "From everyday expense tracking to long-term planning, all the tools live in one app."
                            : "Từ ghi chép chi tiêu hằng ngày đến lập kế hoạch dài hạn, tất cả được gom gọn trong một ứng dụng."}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs font-medium text-muted-foreground">
                        <span className="rounded-lg border bg-background/70 px-3 py-2">{en ? `${groups.length} groups` : `${groups.length} nhóm`}</span>
                        <span className="rounded-lg border bg-background/70 px-3 py-2">{en ? `${totalFeatures} features` : `${totalFeatures} tính năng`}</span>
                        <span className="rounded-lg border bg-background/70 px-3 py-2">Web & Android</span>
                    </div>
                </div>
            </section>

            <section className="grid gap-5 lg:grid-cols-2" aria-label={en ? "All features" : "Tất cả tính năng"}>
                {groups.map((group) => {
                    const GroupIcon = group.icon;
                    return (
                        <article key={group.title[1]} className="rounded-xl border bg-card p-5 shadow-sm">
                            <header className="flex items-start gap-3">
                                <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${toneClasses[group.tone]}`}>
                                    <GroupIcon className="size-5" aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <h2 className="font-semibold text-card-foreground">{pick(group.title)}</h2>
                                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                                            {group.items.length}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-sm text-muted-foreground">{pick(group.description)}</p>
                                </div>
                            </header>

                            <ul className="mt-4 divide-y divide-border">
                                {group.items.map((item) => {
                                    const ItemIcon = item.icon;
                                    return (
                                        <li key={item.title[1]} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                                            <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${toneClasses[group.tone]}`}>
                                                <ItemIcon className="size-4" aria-hidden="true" />
                                            </span>
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="text-sm font-medium text-card-foreground">{pick(item.title)}</h3>
                                                    {item.isNew && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground">
                                                            <Sparkles className="size-2.5" aria-hidden="true" />
                                                            {en ? "New" : "Mới"}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm leading-5 text-muted-foreground">{pick(item.description)}</p>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </article>
                    );
                })}
            </section>

            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm">
                <div className="space-y-1">
                    <h2 className="font-semibold">{en ? "See what changed recently" : "Xem những thay đổi gần đây"}</h2>
                    <p className="text-sm text-muted-foreground">
                        {en ? "Read the highlights of the latest version." : "Đọc tóm tắt các cải tiến ở phiên bản mới nhất."}
                    </p>
                </div>
                <Link
                    to="/whats-new"
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                    <Sparkles className="size-4" aria-hidden="true" />
                    {en ? "What's new" : "Có gì mới"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
            </section>
        </main>
    );
}
