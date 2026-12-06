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
