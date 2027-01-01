import { useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/providers/languageContext";
import {
  ChevronDown,
  LayoutDashboard,
  ArrowLeftRight,
  CalendarDays,
  HandCoins,
  Tags,
  Wallet,
  CreditCard,
  PiggyBank,
  ChartNoAxesCombined,
  ReceiptText,
  Users,
  Banknote,
  Coins,
  Sparkles,
  LayoutGrid,
  Heart,
} from "lucide-react";
const navigation = [
  {
    titleKey: "overview",
    items: [
      { labelKey: "dashboard", icon: LayoutDashboard, href: "/" },
      { labelKey: "reports", icon: ChartNoAxesCombined, href: "/reports" },
      { labelKey: "billTracking", icon: ReceiptText, href: "/bill-tracking" },
    ],
  },
  {
    titleKey: "finance",
    items: [
      { labelKey: "transactions", icon: ArrowLeftRight, href: "/transactions" },
      { labelKey: "wallets", icon: Wallet, href: "/wallets" },
      { labelKey: "categories", icon: Tags, href: "/categories" },
      { labelKey: "budgets", icon: PiggyBank, href: "/budgets" },
      { labelKey: "subscriptions", icon: CalendarDays, href: "/subscriptions" },
      { labelKey: "families", icon: Users, href: "/families" },
      { labelKey: "events", icon: CalendarDays, href: "/events" },
      { labelKey: "cards", icon: CreditCard, href: "/credit-cards" },
      { labelKey: "loans", icon: HandCoins, href: "/loans" },
      { labelKey: "netWorth", icon: Coins, href: "/net-worth" },
    ],
  },
  {
    titleKey: "admin",
    adminOnly: true,
    items: [{ labelKey: "users", icon: Users, href: "/users", adminOnly: true }],
  },
  {
    titleKey: "utilities",
    items: [
      { labelKey: "salary", icon: Banknote, href: "/salary" },
      { labelKey: "split", icon: HandCoins, href: "/split-expenses" },
    ],
  },
  {
    titleKey: "about",
    items: [
      { labelKey: "whatsNew", icon: Sparkles, href: "/whats-new" },
      { labelKey: "allFeatures", icon: LayoutGrid, href: "/features" },
      { labelKey: "donate", icon: Heart, href: "/donate" },
    ],
  },
];

function matchesPath(path, href) {
  if (href === "/") return path === "/" || path === "/dashboard";
  return path === href || path.startsWith(href + "/");
}

export default function SidebarNavigation({ isAdmin, path, compact, onNavigate, tourGroup }) {
  const { t } = useLanguage();
  const groups = navigation.filter((group) => !group.adminOnly || isAdmin);
  const activeGroup = groups.find((group) => group.items.some((item) => matchesPath(path, item.href)));
  const [expanded, setExpanded] = useState(activeGroup?.titleKey ?? "overview");

  return (
    <nav className={`min-h-0 flex-1 overflow-y-auto py-3 ${compact ? "space-y-3 px-3" : "space-y-1 px-4"}`}>
      {groups.map(({ titleKey, items }) => {
        const open = (tourGroup ?? expanded) === titleKey;
        const id = "sidebar-" + titleKey;
        return (
          <div key={titleKey}>
            {!compact && (
              <button
                type="button"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setExpanded(open ? null : titleKey)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-3 text-left text-sm font-bold tracking-wide hover:bg-sidebar-accent
                                    ${activeGroup?.titleKey === titleKey ? "text-primary" : "text-sidebar-foreground/70"}`}
              >
                {t(titleKey)}
                <ChevronDown
                  aria-hidden="true"
                  size={16}
                  className={`shrink-0 transition-transform ${open ? "" : "-rotate-90"}`}
                />
              </button>
            )}
            <div id={id} hidden={!compact && !open} className="space-y-1">
              {items.map(({ href, icon: Icon, labelKey }) => {
                const active = matchesPath(path, href);
                const label = t(labelKey);
                return (
                  <Link
                    key={href}
                    data-tour={labelKey}
                    data-group={titleKey}
                    to={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    aria-label={label}
                    title={compact ? label : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors
                                            ${compact ? "justify-center" : ""}
                                            ${active ? "bg-primary/10 text-primary" : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"}`}
                  >
                    <Icon size={19} className="shrink-0" />
                    {!compact && label}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
