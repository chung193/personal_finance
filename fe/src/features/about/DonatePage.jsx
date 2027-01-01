import { Download, Heart } from "lucide-react";
import { useLanguage } from "@/providers/languageContext";

export default function DonatePage() {
  const en = useLanguage().language === "en";
  return (
    <section className="mx-auto max-w-2xl space-y-4 rounded-2xl border bg-card p-5 text-center shadow-sm sm:p-8">
      <Heart className="mx-auto size-8 text-pink-600" aria-hidden />
      <h1 className="text-2xl font-bold">{en ? "Support Personal Finance" : "Ủng hộ Personal Finance"}</h1>
      <p className="text-sm text-muted-foreground">
        {en
          ? "Thank you for supporting development. Donations are optional."
          : "Cảm ơn bạn đã đồng hành cùng ứng dụng. Mọi đóng góp đều tự nguyện."}
      </p>
      <a href="/momo.jpg" target="_blank" rel="noreferrer" className="block">
        <img
          src="/momo.jpg"
          width="988"
          height="1080"
          className="mx-auto w-full max-w-md rounded-2xl"
          alt="MoMo VietQR · VU DINH CHUNG"
        />
      </a>
      <p className="text-sm">
        {en
          ? "Scan in MoMo or your banking app. Check the recipient before confirming:"
          : "Quét bằng MoMo hoặc ứng dụng ngân hàng. Kiểm tra tên người nhận trước khi chuyển:"}{" "}
        <strong>VU DINH CHUNG</strong>.
      </p>
      <a
        href="/momo.jpg"
        download="momo.jpg"
        className="inline-flex items-center gap-2 rounded-lg bg-pink-700 px-4 py-2 text-sm font-medium text-white hover:bg-pink-800"
      >
        <Download size={16} />
        {en ? "Download QR image" : "Tải ảnh QR"}
      </a>
    </section>
  );
}
