import LegalLayout from "./LegalLayout"

export default function TermsPage() {
    return (
        <LegalLayout
            title="Điều khoản sử dụng"
            description="Các quy tắc áp dụng khi bạn sử dụng Persona Finance."
        >
            <section>
                <h2 className="text-xl font-semibold">1. Chấp nhận điều khoản</h2>
                <p className="mt-2 text-muted-foreground">
                    Khi tạo tài khoản hoặc tiếp tục sử dụng Persona Finance, bạn xác nhận đã đọc, hiểu và đồng ý với các điều
                    khoản này. Nếu không đồng ý, vui lòng ngừng sử dụng dịch vụ.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">2. Mục đích của dịch vụ</h2>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance là công cụ hỗ trợ ghi chép, tổng hợp và phân tích tài chính cá nhân. Các báo cáo, gợi ý,
                    điểm đánh giá và phép tính chỉ nhằm mục đích tham khảo, không phải tư vấn tài chính, đầu tư, thuế
                    hoặc pháp lý.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">3. Tài khoản của bạn</h2>
                <ul className="mt-2 list-disc space-y-2 pl-5 text-muted-foreground">
                    <li>Bạn phải cung cấp thông tin chính xác và tự chịu trách nhiệm bảo vệ thông tin đăng nhập.</li>
                    <li>Mỗi tài khoản chỉ được sử dụng cho mục đích cá nhân, không bán, cho thuê hoặc chia sẻ trái phép.</li>
                    <li>Bạn chịu trách nhiệm với mọi hoạt động phát sinh từ tài khoản của mình.</li>
                    <li>Hãy thông báo ngay khi phát hiện truy cập hoặc sử dụng tài khoản trái phép.</li>
                </ul>
            </section>

            <section>
                <h2 className="text-xl font-semibold">4. Dữ liệu và nội dung người dùng</h2>
                <p className="mt-2 text-muted-foreground">
                    Bạn giữ quyền đối với dữ liệu mình nhập vào Persona Finance và cấp cho chúng tôi quyền cần thiết để lưu
                    trữ, xử lý và hiển thị dữ liệu nhằm cung cấp dịch vụ. Bạn không được nhập dữ liệu vi phạm pháp luật,
                    xâm phạm quyền của người khác hoặc chứa mã độc.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">5. Tích hợp Google và Telegram</h2>
                <p className="mt-2 text-muted-foreground">
                    Tích hợp bên ngoài là tùy chọn. Bạn phải có quyền sử dụng tài khoản, bot và token mà mình liên kết.
                    Bạn chịu trách nhiệm giữ bí mật token Telegram. Persona Finance có thể tạm dừng tích hợp khi phát hiện rủi
                    ro bảo mật, lạm dụng hoặc vi phạm điều khoản của nhà cung cấp liên quan.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">6. Hành vi không được phép</h2>
                <p className="mt-2 text-muted-foreground">
                    Bạn không được can thiệp trái phép vào hệ thống, vượt qua giới hạn truy cập, quét hoặc tấn công
                    dịch vụ, giả mạo người dùng, phát tán mã độc, sử dụng bot để spam hoặc dùng Persona Finance cho hoạt động
                    bất hợp pháp.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">7. Tính sẵn sàng và giới hạn trách nhiệm</h2>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance được cung cấp theo hiện trạng và có thể được bảo trì, thay đổi hoặc gián đoạn tạm thời.
                    Bạn nên tự sao lưu thông tin quan trọng và kiểm tra giao dịch trước khi đưa ra quyết định tài chính.
                    Trong phạm vi pháp luật cho phép, Persona Finance không chịu trách nhiệm cho thiệt hại phát sinh từ dữ liệu
                    nhập sai, mất quyền truy cập, lỗi dịch vụ bên ngoài hoặc quyết định chỉ dựa trên thông tin tham khảo.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">8. Ngừng sử dụng</h2>
                <p className="mt-2 text-muted-foreground">
                    Bạn có thể ngừng sử dụng và yêu cầu xóa tài khoản bất kỳ lúc nào. Persona Finance có thể giới hạn hoặc chấm
                    dứt quyền truy cập nếu tài khoản gây rủi ro, vi phạm điều khoản hoặc có hành vi trái pháp luật.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">9. Thay đổi điều khoản</h2>
                <p className="mt-2 text-muted-foreground">
                    Chúng tôi có thể cập nhật điều khoản để phản ánh thay đổi về sản phẩm, pháp luật hoặc bảo mật.
                    Phiên bản mới sẽ được đăng trên trang này; việc tiếp tục sử dụng sau ngày cập nhật nghĩa là bạn
                    chấp nhận nội dung mới.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">10. Liên hệ</h2>
                <p className="mt-2 text-muted-foreground">
                    Nếu cần giải thích về điều khoản hoặc muốn báo cáo vấn đề, hãy liên hệ với đội ngũ Persona Finance qua địa
                    chỉ hỗ trợ được công bố trong ứng dụng.
                </p>
            </section>

            <p className="border-t border-border pt-5 text-sm text-muted-foreground">
                Cập nhật lần cuối: 02/01/2027
            </p>
        </LegalLayout>
    )
}

