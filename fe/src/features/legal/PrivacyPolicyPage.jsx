import LegalLayout from "./LegalLayout"

const externalLink = "font-medium text-primary underline underline-offset-2 hover:text-primary/80"

export default function PrivacyPolicyPage() {
    return (
        <LegalLayout
            type="privacy"
            title="Chính sách bảo mật"
            description="Chính sách này giải thích dữ liệu Persona Finance thu thập, mục đích sử dụng, nơi lưu trữ và cách bạn yêu cầu xóa dữ liệu."
        >
            <section>
                <h2 className="text-xl font-semibold">1. Thông tin về dịch vụ</h2>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance là ứng dụng quản lý tài chính cá nhân tại
                    {" "}
                    <a className={externalLink} href="https://wallet.chung193.xyz">wallet.chung193.xyz</a>
                    . Trong chính sách này, “Persona Finance”, “chúng tôi” hoặc “ứng dụng” là website, API, ứng dụng di động
                    và các tính năng liên quan do Persona Finance vận hành.
                </p>
                <p className="mt-2 text-muted-foreground">
                    Chính sách có hiệu lực từ ngày 02/01/2027 và áp dụng khi bạn tạo tài khoản, đăng nhập hoặc sử dụng
                    bất kỳ tính năng nào của Persona Finance.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">2. Dữ liệu chúng tôi thu thập</h2>
                <div className="mt-3 space-y-4 text-muted-foreground">
                    <div>
                        <h3 className="font-semibold text-foreground">2.1. Dữ liệu tài khoản</h3>
                        <p className="mt-1">
                            Khi đăng ký bằng email/mật khẩu, chúng tôi lưu tên, email và mật khẩu đã được băm. Khi bạn
                            đăng nhập bằng Google, chúng tôi nhận từ Google tên hiển thị, email đã xác minh và mã định
                            danh tài khoản Google (trường <code>sub</code>). Chúng tôi không lưu mật khẩu Google.
                        </p>
                    </div>
                    <div>
                        <h3 className="font-semibold text-foreground">2.2. Dữ liệu tài chính bạn nhập</h3>
                        <p className="mt-1">
                            Dữ liệu này gồm ví, số dư, giao dịch, số tiền, ngày, ghi chú, danh mục, ngân sách, sự kiện,
                            khoản vay, thẻ, đăng ký định kỳ, tài sản, báo cáo và các dữ liệu bạn tạo trong nhóm gia đình.
                        </p>
                    </div>
                    <div>
                        <h3 className="font-semibold text-foreground">2.3. Dữ liệu Telegram</h3>
                        <p className="mt-1">
                            Nếu bạn chủ động kết nối Telegram, chúng tôi lưu mã chat Telegram, tên bot, token bot riêng
                            đã được mã hóa, các ví/danh mục mặc định và nội dung tin nhắn giao dịch cần thiết để tạo bản
                            nháp. Token bot không được hiển thị lại trong giao diện. Tin nhắn Telegram chỉ được xử lý
                            khi gửi trong cuộc trò chuyện riêng với bot đã liên kết.
                        </p>
                    </div>
                    <div>
                        <h3 className="font-semibold text-foreground">2.4. Dữ liệu kỹ thuật</h3>
                        <p className="mt-1">
                            Máy chủ có thể ghi nhận địa chỉ IP, thời điểm truy cập, loại thiết bị/trình duyệt, thông tin
                            phiên đăng nhập và lỗi kỹ thuật để bảo mật, giới hạn lạm dụng, chẩn đoán sự cố và duy trì
                            dịch vụ.
                        </p>
                    </div>
                    <div>
                        <h3 className="font-semibold text-foreground">2.5. Bộ nhớ trình duyệt</h3>
                        <p className="mt-1">
                            Website sử dụng local storage/session storage để giữ phiên đăng nhập, lựa chọn ngôn ngữ,
                            giao diện và một số thiết lập hiển thị. Các giá trị này được lưu trên thiết bị của bạn;
                            bạn có thể xóa chúng bằng cài đặt trình duyệt hoặc đăng xuất.
                        </p>
                    </div>
                </div>
            </section>

            <section>
                <h2 className="text-xl font-semibold">3. Dữ liệu Google được sử dụng như thế nào</h2>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance sử dụng Google Identity Services để xác minh bạn là chủ tài khoản Google và thực hiện đăng
                    nhập. Nút đăng nhập chỉ yêu cầu các thông tin nhận diện cơ bản của OpenID Connect
                    (<code>openid</code>, <code>profile</code>, <code>email</code>), không yêu cầu quyền truy cập
                    Gmail, Drive hoặc API Google khác. Dữ liệu Google nhận được chỉ được dùng để:
                </p>
                <ul className="mt-2 list-disc space-y-2 pl-5 text-muted-foreground">
                    <li>Tạo tài khoản Persona Finance mới hoặc tìm tài khoản Persona Finance đã liên kết.</li>
                    <li>Liên kết mã định danh Google với tài khoản Persona Finance đã có sau khi bạn xác nhận bằng mật khẩu hiện tại.</li>
                    <li>Điền tên và email vào hồ sơ Persona Finance, đồng thời tạo phiên đăng nhập.</li>
                </ul>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance không yêu cầu và không truy cập Gmail, Google Drive, Google Photos, danh bạ, lịch, vị trí
                    hoặc dữ liệu Google khác. Credential Google được gửi đến máy chủ để xác minh chữ ký và thời hạn,
                    không được lưu làm mật khẩu hay bán cho bên thứ ba.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">4. Cam kết đối với dữ liệu người dùng Google</h2>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance tuân thủ Google API Services User Data Policy, bao gồm các yêu cầu Limited Use. Dữ liệu
                    người dùng Google chỉ được sử dụng để cung cấp hoặc cải thiện tính năng đăng nhập mà người dùng
                    trực tiếp nhìn thấy và chủ động sử dụng. Persona Finance không bán, cho thuê, dùng dữ liệu Google cho quảng
                    cáo, chuyển dữ liệu cho data broker, hoặc chuyển dữ liệu cho bên thứ ba vì mục đích không liên quan.
                </p>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance chỉ chia sẻ dữ liệu Google với nhà cung cấp cần thiết để vận hành tính năng đăng nhập, khi
                    người dùng yêu cầu, khi cần bảo mật/phòng chống lạm dụng hoặc khi pháp luật bắt buộc. Chúng tôi
                    không cho phép con người đọc dữ liệu Google, trừ trường hợp có sự đồng ý của bạn, cần thiết để xử
                    lý sự cố bảo mật/pháp lý hoặc để vận hành tính năng mà bạn yêu cầu.
                </p>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance không dùng dữ liệu Google để phục vụ quảng cáo, xác định khả năng tín dụng hoặc quyết định
                    cho vay, theo dõi người dùng, bán thông tin, hoặc huấn luyện mô hình AI/ML không cá nhân hóa. Persona Finance
                    cũng không dùng Google Workspace API nào ngoài thông tin đăng nhập OpenID Connect cơ bản.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">5. Mục đích sử dụng dữ liệu</h2>
                <ul className="mt-2 list-disc space-y-2 pl-5 text-muted-foreground">
                    <li>Cung cấp chức năng ghi chép, tổng hợp, tìm kiếm và phân tích tài chính.</li>
                    <li>Xác thực danh tính, duy trì phiên đăng nhập và bảo vệ tài khoản.</li>
                    <li>Đồng bộ ví, giao dịch, báo cáo và dữ liệu gia đình theo lựa chọn của bạn.</li>
                    <li>Gửi thông báo, nhắc hạn và cảnh báo ngân sách khi bạn bật hoặc sử dụng tính năng đó.</li>
                    <li>Phát hiện gian lận, ngăn chặn lạm dụng, sửa lỗi và cải thiện độ ổn định.</li>
                    <li>Tuân thủ yêu cầu pháp luật hoặc xử lý tranh chấp hợp lệ.</li>
                </ul>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance không bán dữ liệu cá nhân, không dùng dữ liệu giao dịch để quảng cáo cá nhân hóa và không
                    dùng dữ liệu Google cho mục đích quảng cáo.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">6. Chia sẻ và nhà cung cấp dịch vụ</h2>
                <p className="mt-2 text-muted-foreground">
                    Chúng tôi không bán hoặc cho thuê dữ liệu của bạn. Dữ liệu có thể được xử lý bởi nhà cung cấp hạ
                    tầng, lưu trữ, cơ sở dữ liệu, email, thông báo hoặc giám sát lỗi cần thiết để vận hành Persona Finance; các
                    nhà cung cấp này chỉ được sử dụng dữ liệu trong phạm vi cung cấp dịch vụ.
                </p>
                <p className="mt-2 text-muted-foreground">
                    Dữ liệu có thể được tiết lộ khi pháp luật yêu cầu, để bảo vệ an toàn của người dùng, hoặc khi bạn
                    chủ động dùng tích hợp Google/Telegram. Dữ liệu trong ví gia đình chỉ được chia sẻ với thành viên
                    theo thao tác chia sẻ của bạn.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">7. Lưu trữ, bảo mật và thời hạn lưu giữ</h2>
                <p className="mt-2 text-muted-foreground">
                    Mã định danh Google và email liên kết được lưu trên máy chủ của Persona Finance trong thời gian tài khoản
                    còn hoạt động để nhận diện tài khoản trong các lần đăng nhập sau. Credential Google chỉ tồn tại
                    trong thời gian xác minh yêu cầu và không được lưu. Chúng tôi áp dụng kiểm soát truy cập, mã hóa
                    thông tin nhạy cảm, băm mật khẩu, HTTPS và các biện pháp kỹ thuật phù hợp. Token Telegram riêng
                    được mã hóa trước khi lưu.
                </p>
                <p className="mt-2 text-muted-foreground">
                    Không có phương thức truyền hoặc lưu trữ nào an toàn tuyệt đối. Bạn không nên chia sẻ mật khẩu,
                    token bot, mã đăng nhập hoặc dữ liệu tài chính nhạy cảm; hãy đăng xuất trên thiết bị dùng chung.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">8. Quyền và yêu cầu xóa dữ liệu</h2>
                <ul className="mt-2 list-disc space-y-2 pl-5 text-muted-foreground">
                    <li>Xem và chỉnh sửa dữ liệu trong các màn hình tương ứng của Persona Finance.</li>
                    <li>Ngắt liên kết Telegram hoặc dừng sử dụng đăng nhập Google bất kỳ lúc nào.</li>
                    <li>Xóa toàn bộ dữ liệu tài chính bằng mục “Xóa dữ liệu và đặt lại” trong Cài đặt.</li>
                    <li>Yêu cầu truy cập, cải chính hoặc xóa mã định danh Google, email liên kết và dữ liệu tài khoản
                        qua kênh hỗ trợ của Persona Finance.</li>
                </ul>
                <p className="mt-2 text-muted-foreground">
                    Thao tác xóa dữ liệu tài chính là không thể hoàn tác. Khi nhận được yêu cầu xóa dữ liệu tài khoản,
                    Persona Finance sẽ xác minh quyền sở hữu tài khoản, xóa dữ liệu được yêu cầu trong thời gian hợp lý và chỉ
                    giữ lại bản ghi tối thiểu nếu cần để bảo mật, giải quyết tranh chấp hoặc tuân thủ nghĩa vụ pháp lý.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">9. Bảo vệ dữ liệu và trẻ em</h2>
                <p className="mt-2 text-muted-foreground">
                    Persona Finance không hướng đến trẻ em dưới độ tuổi mà pháp luật địa phương cho phép tự đồng ý xử lý dữ
                    liệu. Nếu người giám hộ phát hiện trẻ đã cung cấp dữ liệu mà không có sự đồng ý phù hợp, vui lòng
                    liên hệ để chúng tôi kiểm tra và xóa dữ liệu đó. Không có phương thức truyền hoặc lưu trữ nào an
                    toàn tuyệt đối; bạn không nên chia sẻ mật khẩu, token bot hoặc mã đăng nhập.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">10. Dịch vụ và chính sách bên ngoài</h2>
                <p className="mt-2 text-muted-foreground">
                    Google và Telegram là các dịch vụ độc lập. Việc bạn sử dụng các dịch vụ này còn chịu sự điều chỉnh
                    của
                    {" "}
                    <a className={externalLink} href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
                        Chính sách quyền riêng tư của Google
                    </a>
                    {" "}và chính sách tương ứng của Telegram. Persona Finance không kiểm soát cách các dịch vụ đó xử lý dữ liệu
                    ngoài phạm vi tích hợp của Persona Finance.
                </p>
            </section>

            <section>
                <h2 className="text-xl font-semibold">11. Thay đổi chính sách và liên hệ</h2>
                <p className="mt-2 text-muted-foreground">
                    Chúng tôi có thể cập nhật chính sách khi sản phẩm, nhà cung cấp hoặc yêu cầu pháp luật thay đổi.
                    Phiên bản mới sẽ được đăng tại trang này và ngày cập nhật sẽ được thay đổi. Nếu bạn có câu hỏi,
                    yêu cầu xóa dữ liệu hoặc khiếu nại về quyền riêng tư, hãy gửi yêu cầu qua
                    {" "}
                    <a className={externalLink} href="https://github.com/chung193/personal_finance/issues" target="_blank" rel="noreferrer">
                        kênh hỗ trợ của Persona Finance trên GitHub
                    </a>
                    {" "}hoặc địa chỉ liên hệ hỗ trợ được công bố trong ứng dụng/Google Cloud project của Persona Finance.
                </p>
            </section>

            <p className="border-t border-border pt-5 text-sm text-muted-foreground">
                Cập nhật lần cuối: 02/01/2027
            </p>
        </LegalLayout>
    )
}

