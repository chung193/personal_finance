Cách vận hành luồng này:
- Request đẩy lên AuthController -> Validate bằng RegisterRequest.
- Đóng gói vào RegisterUserDTO rồi ném sang RegisterUserService.
- RegisterUserService dùng UserRepositoryInterface để kiểm tra email và gọi EloquentUserRepository lưu xuống bảng users trong MySQL.
- Trả kết quả bọc qua UserResource và ApiResponse Trait vô cùng sạch sẽ.