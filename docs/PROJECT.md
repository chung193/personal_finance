# Tổng quan dự án

## Mục đích

Personal Finance là ứng dụng theo dõi các khoản thu, chi và số dư theo ví; quản lý danh mục, sự kiện, ngân sách, khoản vay và thẻ tín dụng; đồng thời cung cấp dashboard và báo cáo tổng hợp.

## Công nghệ

| Phần | Công nghệ |
| --- | --- |
| Frontend | React, Vite, React Router, Axios, Tailwind CSS, Base UI, Lucide |
| Backend | PHP 8.3+, Laravel 13, Laravel Sanctum, Eloquent, Spatie Query Builder |
| Database | Cấu hình qua Laravel `DB_CONNECTION`; môi trường phát triển hiện dùng MySQL |

## Cấu trúc thư mục

```text
fe/
  src/features/       Các màn hình theo nghiệp vụ
  src/layouts/        Layout đăng nhập và layout ứng dụng
  src/routers/        Route, bảo vệ đăng nhập và quyền admin
  src/services/       Axios instance và API service
be/
  app/Presentation/   API controllers, requests, resources
  app/Application/    Services và DTO
  app/Domain/         Entities, contracts, repositories
  app/Infrastructure/ Eloquent models và repository triển khai
  database/           Migrations, factories, seeders
  routes/api.php      API routes
docs/                 Tài liệu dự án, mô hình và database
```

Backend chia theo các lớp Presentation → Application → Domain/Infrastructure. Controller nhận và xác thực request, gọi service; service xử lý nghiệp vụ qua repository hoặc Eloquent; Resource định dạng response API.

## Chạy môi trường phát triển

### Backend

1. Cài PHP 8.3 trở lên, Composer và MySQL (hoặc database tương thích được Laravel hỗ trợ).
2. Tại `be/`, cài dependencies và tạo file cấu hình riêng:

   ```sh
   composer install
   cp .env.example .env
   php artisan key:generate
   ```

3. Cấu hình `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`. Cấu hình `FRONTEND_URL` để liên kết trong email đặt lại mật khẩu mở đúng frontend. Cấu hình mailer nếu cần gửi email thật.
4. Tạo/cập nhật schema và tài khoản admin:

   ```sh
   php artisan migrate
   php artisan db:seed --class=UserSeeder
   ```

   `UserSeeder` đọc `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Không commit `.env` hoặc thông tin đăng nhập.
5. Chạy API:

   ```sh
   php artisan serve
   ```

### Frontend

1. Tại `fe/`, cài dependencies:

   ```sh
   npm install
   ```

2. Đặt `VITE_APP_API_URL` thành URL gốc của API, ví dụ `http://localhost:8000/api/v1`. Các biến frontend được đọc lúc Vite khởi động/build.
3. Chạy giao diện:

   ```sh
   npm run dev
   ```

Lệnh hữu ích khác: `npm run build` tạo bản production; `npm run lint` chạy ESLint.

## Chức năng chính

- Đăng ký, đăng nhập bằng bearer token, quên và đặt lại mật khẩu.
- Dashboard và báo cáo thu chi theo thời gian.
- Quản lý ví, thẻ tín dụng, danh mục cha/con, giao dịch và chuyển tiền.
- Quản lý sự kiện, ngân sách, khoản vay/cho vay và nhắc việc trên header.
- Tìm khoản chi theo ghi chú từ ô tìm kiếm trên header.
- Admin quản lý tài khoản user tại `/users`.

Frontend responsive hiện tại cũng được dùng trong shell WebView ở Android/iOS để giữ cùng một bộ chức năng và API. Cách cấu hình, chạy emulator và giới hạn của app được ghi tại [tài liệu mobile](../mobile/README.md).

## Xác thực và phân quyền

API nằm dưới `/api/v1`. Các endpoint nghiệp vụ nằm trong middleware `auth:sanctum`; frontend dùng `authInstance` để đính kèm `Authorization: Bearer ...`. Đăng ký và các endpoint đăng nhập/đặt lại mật khẩu là public, có giới hạn tần suất.

Role lưu trong `users.type`: `user` hoặc `admin`. Route quản lý tài khoản yêu cầu admin; màn hình cũng được bảo vệ bằng route guard ở frontend.

Các bản ghi ví, danh mục, sự kiện, giao dịch và ngân sách được giới hạn theo user đã đăng nhập. Backend lấy chủ sở hữu từ token, không dùng `user_id` do client tự chọn. Tài khoản admin vẫn thao tác dữ liệu tài chính của chính mình; quyền admin không đồng nghĩa quyền xem dữ liệu tài chính của người khác.

## Nhóm API

Base URL: `/api/v1`.

| Nhóm | Endpoint tiêu biểu | Xác thực |
| --- | --- | --- |
| Tài khoản | `POST /register`, `/login`, `/forgot-password`, `/reset-password` | Public; có throttle |
| Ví | `/wallet`, `/wallet/all`, `/wallet/bulk` | Bearer token |
| Danh mục | `/category`, `/category/all`, `/category/bulk` | Bearer token |
| Giao dịch | `/transaction`, `/transaction/report`, `/transaction/transfer`, `/transaction/bulk` | Bearer token |
| Sự kiện | `/event`, `/event/all` | Bearer token |
| Ngân sách | `/budget`, `/budget/categories`, `/budget/copy-previous` | Bearer token |
| Thông báo | `GET /notifications/summary` | Bearer token |
| Quản trị tài khoản | `/admin/users` | Bearer token và role admin |

`/wallet`, `/category`, `/transaction` và `/event` dùng Laravel API Resource, gồm các phương thức GET/POST/GET by ID/PUT/DELETE theo cấu hình route. Xem `be/routes/api.php` để biết danh sách đầy đủ.

## Quy ước thay đổi database

Mọi thay đổi schema cần có migration mới trong `be/database/migrations/`. Không chỉnh dữ liệu production bằng tay khi có thể biểu diễn thay đổi dưới dạng migration. Sau khi thay đổi migration, cập nhật [tài liệu database](DATABASE.md) để khớp schema.

## Nhập bằng giọng nói và Telegram

Trong **Thêm giao dịch**, bấm micro, cấp quyền và nói một khoản bằng tiếng Việt: “Ăn trưa năm mươi nghìn”, “Chi tám mươi nghìn đổ xăng Tiền mặt” hoặc “Thu hai triệu lương”. Nói rõ đơn vị, đọc tên sự kiện đang mở trước tên ví ở cuối câu. Xem lại kết quả, bấm **Điền vào mẫu** rồi **Lưu**.

### Cấu hình máy chủ một lần

1. Triển khai API qua HTTPS công khai. Đặt `APP_URL` trong `be/.env` là địa chỉ gốc của backend, không kèm `/api/v1`. Ví dụ nếu API ở `https://example.com/public/api/v1/` thì đặt `APP_URL=https://example.com/public`. Giữ `APP_KEY` ổn định để giải mã token, tắt `APP_DEBUG` khi triển khai và tránh ghi log token, nội dung request hoặc đường dẫn Telegram Bot API.
2. Chạy `php artisan migrate` rồi `php artisan config:cache` từ `be`. Cho phép Telegram gửi POST tới `{APP_URL}/api/v1/integrations/telegram/webhook` và chuyển tiếp header `X-Telegram-Bot-Api-Secret-Token`. Máy chủ cần gọi được `https://api.telegram.org`. Kiểm thử bằng `php artisan test --filter=TelegramIntegrationTest`.
3. Bot riêng không cần biến `TELEGRAM_*`. Muốn cấp bot chung, đặt thêm `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` và `TELEGRAM_WEBHOOK_SECRET` (chuỗi ngẫu nhiên riêng, chỉ dùng chữ, số, `_`, `-`) trước khi cache cấu hình. Ứng dụng tự đăng ký webhook khi tạo liên kết.

### Liên kết cá nhân

1. Mở **Cài đặt → Telegram**. Nếu dùng bot riêng, mở [@BotFather](https://t.me/BotFather), gửi `/newbot`, chọn tên và username kết thúc bằng `bot`. Dùng bot mới vì Telegram chỉ hỗ trợ một webhook cho mỗi bot. Dán token vào ô **Token bot riêng**. Nếu đã có bot chung, có thể bỏ trống.
2. Chọn ví cá nhân, danh mục chi và danh mục thu. Bấm **Kết nối Telegram**, chọn **Mở Telegram để bắt đầu** và bấm **Start** trong 10 phút. Không chia sẻ liên kết hoặc mã. Nếu cần, gửi `/start MÃ` cho đúng bot. Khi hết hạn, tạo liên kết mới.
3. Nhắn riêng `50k cà phê`, `thu 1,5tr lương` hoặc `chi 50000 Ăn uống Đà Lạt Tiền mặt`. Bot tạo bản nháp theo ngày Việt Nam, tìm tên danh mục đúng loại, sự kiện đang mở và tên ví ở cuối câu, hỗ trợ viết không dấu. Nếu chưa khớp, bot dùng danh mục và ví mặc định, để trống sự kiện. Bot nhận văn bản; có thể dùng micro bàn phím để đọc thành chữ.
4. Dưới tin nhắn của bot, bấm **Thu** hoặc **Chi** để đổi loại và cập nhật danh sách danh mục. Bấm **Danh mục**, **Sự kiện** hoặc **Ví** để chọn. Có thể chọn **Không gắn sự kiện**. Chỉ **Lưu** mới ghi giao dịch. Chọn **Hủy** nếu nhập sai số tiền rồi nhắn lại. Mỗi tin nhắn có bản nháp riêng, hết hạn sau 15 phút kể từ lần thay đổi gần nhất. Máy chủ cần cache dùng chung giữa các request (database hoặc Redis).
5. Nếu bot cũ chỉ đăng ký `message`, hãy ngắt kết nối và liên kết lại một lần để nhận thêm `callback_query` cho các nút. **Ngắt kết nối** xóa liên kết và token đã lưu; cần nhập lại token nếu dùng bot riêng. Nếu token bị lộ, thu hồi qua `/revoke` trong @BotFather.

## Gia đình, nhập nhanh, báo cáo và đăng ký định kỳ

- **Quét ảnh hóa đơn**: chọn **Nhập chung** để ghi tổng tiền hoặc **Tách** để duyệt và lưu từng dòng. Mỗi dòng dùng cột thành tiền. Kiểm tra cảnh báo chênh lệch, ngày, danh mục và ví trước khi lưu. Các khoản đã lưu vẫn được giữ khi dừng giữa chừng.
- **Danh mục**: chuyển sang Font Awesome Free và tìm theo tên tiếng Anh. Khi nâng cấp gói Font Awesome, chạy `node scripts/font-awesome.mjs` trong `fe` để đồng bộ danh sách và phông chữ Android.
- **Ví**: chọn ảnh riêng hoặc biểu tượng có sẵn. Cần chạy migration `2027_01_01_000001_allow_wallet_thumbnails` trước khi lưu ảnh riêng.

Khi triển khai, chạy `php artisan migrate` trong thư mục `be` trước khi bật API mới. Bảng `subscriptions` được dùng cả khi tải chuông thông báo. Kiểm thử riêng bằng `vendor/bin/phpunit --filter HouseholdTest` trong `be` và `node --test tests/planning.test.js` trong `fe`.

- Trong **Gia đình**, chủ nhóm tạo ví chung và chia sẻ mã mời dùng một lần. Trên Android mở **Thêm → Gia đình**. Chọn **Làm mới** để cập nhật từ thành viên khác. Dùng mẫu **Thêm giao dịch** thường ngày với ví riêng hoặc ví có nhãn **Chung**. Chỉ người ghi sửa và xóa giao dịch của mình.
- **Gia đình → Dùng ví có sẵn** cho phép từng thành viên chuyển ví của chính mình sang một nhóm. Ví đang chia sẻ nằm trong danh sách ví chung. Trong thời gian này, các thành viên thấy số dư, có thể ghi thu chi và chủ ví có thể chọn **Ngừng chia sẻ**. Quyền xem giao dịch cá nhân từ ngày cùng tham gia vẫn giữ nguyên khi ngừng chia sẻ ví.
- Chỉ chủ nhóm có thể chọn **Giải tán nhóm** và xác nhận. Nhóm ngừng hoạt động, mã mời bị vô hiệu hóa và ví trở về chủ sở hữu. Số dư của ví được điều chỉnh theo phần thu chi các thành viên khác đã ghi. Mỗi người giữ lịch sử giao dịch của mình. Giao dịch đã ghi trên ví chung không xuất hiện trong báo cáo nhóm khác khi chuyển ví.
- Mỗi thành viên xem được thu chi hoàn tất của người khác từ ngày cả hai cùng ở trong nhóm, gồm ghi chú, danh mục và tên ví. Mốc tính theo ngày giao dịch và ngày tham gia ở Việt Nam. Giao dịch riêng hiển thị ở tất cả nhóm mà người ghi tham gia. Giao dịch ví chung chỉ hiện trong nhóm sở hữu ví đó. Chỉ ví chung hiển thị số dư hiện tại, bao gồm cả số dư tích lũy trước khi người xem tham gia.
- Trong **Báo cáo**, chọn cá nhân hoặc tên nhóm để xem quý, năm và cơ cấu thu chi. Không cộng chuyển ví, số dư ban đầu hay sổ nhập tay cũ. Thành viên cũ có thể xem lại sổ cũ theo tháng. Với nhóm đã có trước migration chia sẻ ví, mốc tham gia được đặt bằng ngày chạy migration do chưa có ngày tham gia thực tế.
- Trong **Giao dịch**, mở mẫu thêm mới và gõ một phần tên danh mục chi, ví dụ `an u` để tìm **Ăn uống**. Gõ thêm nếu có nhiều gợi ý. Nhập số tiền ở đầu hoặc cuối, ví dụ `50k cafe` hoặc `cafe 50000`. Có thể thêm tên đầy đủ của sự kiện đang mở, ví dụ `50000 an u da lat` nếu có sự kiện **Đà Lạt**. Nếu không tìm thấy sự kiện, mẫu giữ nguyên lựa chọn hiện tại. Nhấn Enter để điền mẫu, kiểm tra ví rồi bấm **Lưu**.
- **Báo cáo** tổng hợp giao dịch thu chi cá nhân đã hoàn tất theo quý hoặc cả năm, bỏ qua chuyển ví. Chọn tháng trên biểu đồ đường để xem số tiền. Chuyển giữa Thu và Chi để so sánh từng ví và danh mục bằng biểu đồ cột và xem tỷ trọng trên biểu đồ tròn.
- **Lịch thanh toán** hỗ trợ nhắc trả từng thẻ tín dụng theo tháng và đăng ký dịch vụ theo chu kỳ 1, 3, 6 hoặc 12 tháng. Chuông trong ứng dụng nhắc theo ngày Việt Nam, kể cả khi đã quá hạn. Chọn 0 để nhắc đúng hạn. Xem [cấu hình Android và Firebase](../mobile/README.md) để nhận thông báo trên điện thoại. **Đã đóng** chuyển sang kỳ tiếp theo, không tự tạo giao dịch.
