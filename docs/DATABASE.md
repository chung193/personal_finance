# Database

Schema được quản lý bằng Laravel migrations trong `be/database/migrations/`. Bảng dưới mô tả các trường nghiệp vụ quan trọng; các bảng Laravel hỗ trợ như `cache`, `jobs`, `sessions`, `migrations`, `password_reset_tokens` và `personal_access_tokens` cũng được tạo bởi migrations/framework.

## Bảng nghiệp vụ

### `users`

| Cột | Ý nghĩa |
| --- | --- |
| `id` | Khóa chính |
| `name`, `email` | Tên và email; email duy nhất |
| `password` | Mật khẩu đã hash |
| `type` | Vai trò `user`/`admin`, mặc định `user` |
| `email_verified_at`, `remember_token` | Trạng thái xác minh và token remember của Laravel |
| `created_at`, `updated_at` | Thời điểm tạo/cập nhật |

### `wallets`

| Cột | Ý nghĩa |
| --- | --- |
| `id`, `user_id` | Khóa ví và chủ sở hữu; xóa user sẽ xóa ví |
| `name`, `icon` | Tên ví và biểu tượng. `icon` là TEXT nullable, chứa tên biểu tượng có sẵn hoặc ảnh JPEG 96 × 96 dạng `data:image/jpeg;base64,…` (tối đa 24.000 ký tự). |
| `amount` | Số dư lưu trữ, decimal(15,2) |
| `include_in_total` | Có tính vào tổng tài sản hay không |
| `wallet_type` | Loại ví: `cash`, `bank`, `credit_card` |
| `credit_limit` | Hạn mức thẻ, nullable |
| `metadata` | JSON thông tin mở rộng |
| timestamps | Thời điểm tạo/cập nhật |

### `categories`

| Cột | Ý nghĩa |
| --- | --- |
| `id`, `user_id` | Khóa danh mục và chủ sở hữu (`user_id` nullable trong schema legacy) |
| `name`, `type`, `icon` | Tên, loại `income`/`expense`, tên biểu tượng hiện có hoặc mã Font Awesome Free dạng `fa-solid-utensils`, `fa-regular-star`, `fa-brands-apple`. |
| `parent_id` | Danh mục cha; `nullOnDelete` nếu danh mục cha bị xóa |
| timestamps | Thời điểm tạo/cập nhật |

### `events`

`id`, `user_id`, `name`, `description`, `start_date`, `end_date`, `is_completed`, `created_at`, `updated_at`. `user_id` tham chiếu `users` và cascade khi xóa user.

### `telegram_connections` và `telegram_receipts`

Mỗi tài khoản có một liên kết Telegram với ví và hai danh mục mặc định. Bot riêng lưu `bot_id`, `bot_username`, `bot_token` mã hóa bằng Laravel và `secret_hash` để kiểm tra webhook. Bot chung dùng cấu hình máy chủ. Bản nháp được lưu tạm trong cache 15 phút. `telegram_receipts` lưu cặp `connection_id` và `message_id` duy nhất khi hủy hoặc xác nhận bản nháp để tránh xử lý trùng. Khi xác nhận, mã này và khoản thu chi được ghi trong cùng giao dịch cơ sở dữ liệu. Ngắt liên kết xóa các mã đã nhận, giữ nguyên giao dịch tài chính.

### `transactions`

| Cột | Ý nghĩa |
| --- | --- |
| `id`, `user_id` | Khóa giao dịch và chủ sở hữu |
| `note`, `date`, `amount` | Ghi chú, ngày hạch toán và số tiền decimal(15,2) |
| `status` | `pending`, `completed` hoặc `cancelled`; mặc định `completed` |
| `wallet_id` | Ví chính; cascade khi ví bị xóa |
| `related_wallet_id` | Ví đối ứng của chuyển tiền; nullable, cascade khi ví bị xóa |
| `category_id` | Danh mục; nullable để hỗ trợ chuyển tiền, hạn chế xóa nếu còn giao dịch liên kết |
| `event_id` | Sự kiện tùy chọn; đặt null khi sự kiện bị xóa |
| `transaction_subtype` | Loại nghiệp vụ bổ sung |
| `transfer_group_id` | UUID nhóm hai dòng chuyển tiền, có index |
| `transfer_direction` | Hướng `out` hoặc `in` |
| `loan_transaction_id` | Giao dịch vay/cho vay gốc mà khoản trả liên kết tới; nullable |
| `metadata` | JSON thông tin bổ sung |
| timestamps | Thời điểm tạo/cập nhật |

### `budgets`

`id`, `user_id`, `category_id`, `month` (`CHAR(7)`, định dạng `YYYY-MM`), `amount` decimal(15,2), timestamps. Có unique constraint trên `(user_id, category_id, month)`, cascade khi user hoặc category bị xóa.

## Quan hệ khóa ngoại

- `wallets.user_id`, `events.user_id`, `transactions.user_id`, `budgets.user_id` tham chiếu `users.id`.
- `transactions.wallet_id` và `related_wallet_id` tham chiếu ví.
- `transactions.category_id` tham chiếu danh mục; nullable sau migration hỗ trợ chuyển tiền.
- `transactions.event_id` tham chiếu sự kiện.
- `transactions.loan_transaction_id` tự tham chiếu `transactions.id`.
- `categories.parent_id` tự tham chiếu `categories.id`.
- `budgets.category_id` tham chiếu `categories.id`.

## Migrations đáng chú ý

| Migration | Thay đổi |
| --- | --- |
| `0001_01_01_000000_create_users_table` | users, password reset tokens, sessions |
| `2026_10_26_*_create_*_table` | wallets, events, categories, transactions |
| `2026_11_30_063945_add_wallet_type_to_wallets_table` | Loại ví |
| `2026_12_04_000001_add_transfer_fields_to_transactions_table` | Chuyển tiền và danh mục nullable |
| `2026_12_05_000001_cascade_delete_wallet_transactions` | Xóa giao dịch theo ví |
| `2026_12_05_000002_add_status_to_transactions_table` | Trạng thái giao dịch |
| `2026_12_05_000003_link_existing_loan_repayments` | Liên kết giao dịch khoản vay cũ |
| `2026_12_05_000004_create_budgets_table` | Ngân sách theo tháng |
| `2026_12_05_000005_add_credit_limit_to_wallets_table` | Hạn mức thẻ |
| `2026_12_05_000006_add_type_to_users_table` | Vai trò tài khoản |
| `2026_12_06_000001_add_metadata_to_wallets_and_transactions` | JSON metadata cho ví và giao dịch |

Chạy `php artisan migrate` để áp dụng migration chưa chạy. Không xóa hoặc sửa trực tiếp các migration đã áp dụng trên môi trường có dữ liệu; tạo migration mới cho thay đổi tiếp theo.
