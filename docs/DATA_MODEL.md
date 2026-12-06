# Mô hình nghiệp vụ và quan hệ

## Sơ đồ quan hệ

```mermaid
erDiagram
    USERS ||--o{ WALLETS : owns
    USERS ||--o{ CATEGORIES : owns
    USERS ||--o{ EVENTS : owns
    USERS ||--o{ TRANSACTIONS : records
    USERS ||--o{ BUDGETS : sets
    WALLETS ||--o{ TRANSACTIONS : contains
    CATEGORIES ||--o{ TRANSACTIONS : classifies
    EVENTS o|--o{ TRANSACTIONS : groups
    CATEGORIES o|--o{ CATEGORIES : parent_of
    WALLETS o|--o{ TRANSACTIONS : transfer_pair
    TRANSACTIONS o|--o{ TRANSACTIONS : loan_repayment
    CATEGORIES ||--o{ BUDGETS : budgeted
```

## Thực thể

- **User**: tài khoản đăng nhập và chủ sở hữu dữ liệu; `type` là `user` hoặc `admin`.
- **Wallet**: nguồn tiền; `wallet_type` hiện gồm `cash`, `bank`, `credit_card`. Số dư gốc nằm ở `amount`; thông tin mở rộng như ảnh biểu tượng có thể nằm trong `metadata`.
- **Category**: phân loại `income` hoặc `expense`. `parent_id` tạo cây danh mục; giá trị rỗng/0 ở giao diện biểu thị danh mục gốc.
- **Event**: nhóm giao dịch theo một sự kiện, có thể có ngày bắt đầu/kết thúc và trạng thái hoàn tất.
- **Transaction**: khoản thu/chi, chuyển tiền hoặc nghiệp vụ liên quan vay/cho vay. Giao dịch thuộc một user và một ví; danh mục và sự kiện có thể rỗng tùy loại giao dịch.
- **Budget**: giới hạn chi theo user, danh mục và tháng `YYYY-MM`.

## Nghiệp vụ giao dịch

- Thu/chi thông thường gắn với danh mục và ví.
- Chuyển tiền được lưu thành hai dòng giao dịch đối ứng; cùng `transfer_group_id`, có `transfer_direction` là `out` hoặc `in`, và cùng số tiền/ngày. `related_wallet_id` lưu ví đối diện.
- Giao dịch vay/cho vay có thể bắt đầu ở trạng thái `pending`; các khoản trả/thu hồi liên kết với giao dịch gốc qua `loan_transaction_id`. Trạng thái giao dịch gồm `pending`, `completed`, `cancelled`.
- Giao dịch có `transaction_subtype` để phân biệt chuyển tiền, nghiệp vụ thẻ tín dụng, tiết kiệm hoặc khoản vay.
- Backend chịu trách nhiệm cập nhật số dư ví khi tạo, sửa hoặc xóa giao dịch liên quan.

## Quy tắc sở hữu dữ liệu

`Wallet`, `Category`, `Event`, `Transaction` và `Budget` dùng scope theo user đang xác thực. Scope giới hạn các truy vấn Eloquent và tự gán `user_id` khi tạo model trong request đã đăng nhập. Các request giao dịch kiểm tra ví/danh mục/sự kiện tham chiếu cũng thuộc cùng user. Với thao tác quản trị xóa tài khoản, backend chủ động bỏ scope để xóa dữ liệu của đúng user mục tiêu.

`categories.user_id` được khai báo nullable trong migration ban đầu nhằm tương thích dữ liệu cũ. Dữ liệu mới qua API luôn được gán user hiện tại. Nếu còn category cũ có `user_id` rỗng, chúng không xuất hiện trong truy vấn đã xác thực cho tới khi xác định đúng chủ sở hữu và gán lại.
