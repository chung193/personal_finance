# Ứng dụng mobile

Android và iOS dùng shell native để mở giao diện React hiện tại trong WebView. Nhờ dùng chung frontend và API, các chức năng trên web cũng có trên mobile: đăng nhập/đăng ký/quên mật khẩu, dashboard và báo cáo, ví/thẻ, danh mục, giao dịch/chuyển tiền/tìm kiếm ghi chú, sự kiện, ngân sách, vay/cho vay, quản lý user theo quyền admin, cài đặt và thông báo trong ứng dụng.

Ứng dụng cần mạng và một frontend đang được host. Token đăng nhập được lưu trong vùng lưu trữ của WebView theo cơ chế hiện tại của frontend; mỗi tài khoản tiếp tục được backend cô lập dữ liệu.

## Chạy frontend cho emulator

Trước khi khởi động Vite, cấu hình `VITE_APP_API_URL` trỏ tới backend mà emulator truy cập được. Vite phải lắng nghe trên các giao diện mạng:

```sh
cd fe
npm run dev -- --host 0.0.0.0
```

- Android Emulator: frontend thường là `http://10.0.2.2:5173`; API có thể là `http://10.0.2.2:8000/api/v1` khi Laravel chạy cổng 8000.
- iOS Simulator: frontend/API có thể dùng `http://localhost:5173` và `http://localhost:8000/api/v1`.
- Điện thoại thật: dùng IP/tên miền của máy chủ có thể truy cập từ điện thoại; `localhost` trỏ về chính điện thoại. Frontend build phải được cấu hình với `VITE_APP_API_URL` có thể truy cập từ thiết bị.

Nếu `VITE_APP_API_URL` đang trỏ tới `localhost`, frontend sẽ đổi host API theo host của trang khi chạy trên emulator/thiết bị khác loopback. Cách này phù hợp khi API và frontend nằm cùng máy chủ; nếu API nằm ở host/port khác, hãy cấu hình `VITE_APP_API_URL` rõ ràng trước khi chạy/build frontend.

Build debug mặc định thử Vite trên emulator (Android `10.0.2.2:5173`, iOS Simulator `localhost:5173`). Hãy chạy frontend trước; nếu dùng điện thoại thật, đổi sang IP/tên miền của máy chủ bằng nút **Máy chủ**. Build release sẽ yêu cầu nhập URL frontend khi mở lần đầu. App lưu địa chỉ này trên thiết bị.

Nếu backend chạy bằng `php artisan serve` ở cổng 8000, đặt `VITE_APP_API_URL=http://localhost:8000/api/v1` trong `fe/.env.development` trước khi khởi động Vite. Nếu backend đã được proxy ở cổng 80 như cấu hình hiện tại, URL API `http://localhost/api/v1` có thể giữ nguyên; app tự thay `localhost` thành host mà emulator dùng để mở frontend.

## Android

Mở `mobile/android` bằng Android Studio hoặc chạy:

```sh
cd mobile/android
./gradlew assembleDebug
```

Build debug cho phép HTTP để phát triển trên emulator/mạng nội bộ. Build release chặn cleartext HTTP; triển khai thật cần HTTPS và cấu hình ký APK/AAB trong Android Studio.

Android app hỗ trợ từ API 26 trở lên.

## iOS

Mở `mobile/ios/wallet/wallet.xcodeproj` trong Xcode, chọn scheme `wallet`, chọn simulator/thiết bị và chạy. Cần Xcode đầy đủ cùng signing team để cài lên iPhone. Cấu hình App Transport Security chỉ cho phép local networking trong môi trường phát triển; máy chủ triển khai thật nên dùng HTTPS.

iOS app hỗ trợ từ iOS 17 trở lên.

## Giới hạn hiện tại

Đây là WebView app có giao diện native để kết nối, tải lại và cấu hình máy chủ; các màn hình nghiệp vụ được render từ frontend web responsive. App cần internet và chưa hỗ trợ offline mode hoặc push notification của hệ điều hành. Chuông thông báo trong ứng dụng vẫn dùng API hiện có.
