import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { CircleHelp } from "lucide-react";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { useLanguage } from "@/providers/languageContext";
import { tourDescriptions } from "./tourDescriptions";

function buildSteps(t, en, title, setTourGroup) {
  const find = (key) => document.querySelector(`[data-tour="${key}"]`);
  const steps = [];
  function add(element, label, description, group = null) {
    if (!element) return;
    steps.push({
      element,
      popover: { title: label, description },
      onHighlightStarted() {
        // Driver measures the target immediately, including previously collapsed links.
        flushSync(() => setTourGroup(group));
        if (group) element.scrollIntoView({ block: "nearest", behavior: "instant" });
      },
    });
  }

  const mobile = find("menu")?.getClientRects().length > 0;
  add(mobile ? find("menu") : find("collapse"), en ? "Navigation" : "Menu điều hướng",
    en ? "Open or collapse the menu here. Use Next or choose a feature below to jump directly to its guide."
      : "Bấm vào đây để mở hoặc thu gọn menu. Bấm Tiếp để xem lần lượt hoặc chọn ngay mục bạn muốn tìm hiểu bên dưới.");

  const describe = (key) => tourDescriptions[key][en ? 1 : 0];
  for (const key of ["search", "language", "theme", "notifications", "account"]) {
    add(find(key), t(key), describe(key));
  }
  add(find("add"), t("quickAddTransaction"), describe("quickAddTransaction"));

  // Only links rendered for this account are included, in sidebar order.
  for (const link of document.querySelectorAll("aside nav [data-tour]")) {
    const { tour: key, group } = link.dataset;
    add(link, t(key), `${t(group)} · ${describe(key)}`, group);
  }
  add(find("settings"), t("settings"), describe("settings"), "footer");
  add(find("guide"), title, en
    ? "Open this guide again here. Use the list to revisit any menu without leaving your page."
    : "Bạn có thể mở lại hướng dẫn ở đây và chọn bất kỳ menu nào để xem lại mà không rời trang hiện tại.", "footer");
  return steps;
}

function menuPicker(steps, en) {
  return ({ description }, { driver, index }) => {
    const select = document.createElement("select");
    select.setAttribute("aria-label", en ? "Jump to menu" : "Chọn menu cần xem");
    select.className = "mt-3 block w-full rounded border border-gray-300 bg-white p-2 text-sm text-gray-900";
    steps.forEach(({ popover }, i) => select.add(new Option(`${i + 1}. ${popover.title}`, String(i))));
    select.selectedIndex = index;
    select.onchange = () => driver.moveTo(select.selectedIndex);
    select.onkeydown = (event) => event.stopPropagation();
    description.append(select);
  };
}

export default function FeatureTour({ userId, compact, onStart, setTourGroup }) {
  const { language, t } = useLanguage();
  const en = language === "en";
  const title = en ? "Feature tour" : "Hướng dẫn sử dụng";
  const [running, setRunning] = useState(() =>
    Boolean(userId && sessionStorage.getItem("finance:welcome") === String(userId)),
  );

  useEffect(() => {
    if (!running) return;
    const steps = buildSteps(t, en, title, setTourGroup);
    const nav = document.querySelector("aside nav");
    const previousScroll = nav?.scrollTop;
    const tour = driver({
      steps,
      showProgress: true,
      disableActiveInteraction: true,
      animate: false,
      nextBtnText: en ? "Next" : "Tiếp",
      prevBtnText: en ? "Back" : "Quay lại",
      doneBtnText: en ? "Done" : "Hoàn tất",
      closeBtnLabel: en ? "Skip tour" : "Bỏ qua",
      progressText: "{{current}} / {{total}}",
      onPopoverRender: menuPicker(steps, en),
      onDestroyed() {
        setRunning(false);
        setTourGroup(null);
        requestAnimationFrame(() => { if (nav) nav.scrollTop = previousScroll; });
      },
    });
    const frame = requestAnimationFrame(() => {
      tour.drive();
      sessionStorage.removeItem("finance:welcome");
    });
    return () => {
      cancelAnimationFrame(frame);
      if (tour.isActive()) tour.destroy();
    };
  }, [running, en, t, title, setTourGroup]);

  return (
    <button type="button" data-tour="guide" title={title} aria-label={title}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-sidebar-accent ${compact ? "justify-center" : ""}`}
      onClick={() => { onStart(); setRunning(true); }}>
      <CircleHelp size={19} className="shrink-0" />
      {!compact && title}
    </button>
  );
}
