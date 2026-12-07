# Ứng dụng mobile

Android là ứng dụng native Jetpack Compose và gọi Laravel API trực tiếp. Bản hiện tại có đăng nhập, tổng quan số dư ví, thu/chi trong tháng và danh sách giao dịch gần đây. Địa chỉ API mặc định nằm trong `mobile/android/app/build.gradle.kts`; mặc định là `https://api-wallet.chung193.xyz/public/api/v1/`.

Token đăng nhập được lưu trong vùng lưu trữ riêng của ứng dụng Android. App cần kết nối mạng; dữ liệu được tải lại từ API sau khi đăng nhập.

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

Android hiện hỗ trợ đăng nhập và xem tổng quan tài chính; các thao tác tạo/sửa giao dịch, ví, ngân sách và thông báo sẽ được triển khai tiếp. Android cần internet và chưa hỗ trợ offline mode hoặc push notification của hệ điều hành. iOS vẫn dùng WebView frontend.
