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

## Android · Gia đình, nhập nhanh, báo cáo và lịch thanh toán

Triển khai API Laravel cùng phiên bản trước khi dùng APK. Trong thư mục `be`, chạy `php artisan migrate` trên cơ sở dữ liệu đích. Bản Android gọi API được khai báo ở `android/app/build.gradle.kts`. Build và kiểm tra bằng `bash gradlew :app:assembleDebug :app:testDebugUnitTest` từ `mobile/android` với JDK 25 đầy đủ và Android SDK. APK debug nằm tại `app/build/outputs/apk/debug/app-debug.apk`.

- Mở **Thêm → Lịch thanh toán**. Có thể bật **Nhắc trả thẻ hằng tháng** ngay khi thêm hoặc sửa ví loại **Thẻ tín dụng**, rồi đặt ngày đến hạn và số ngày nhắc trước. Tắt nhắc hoặc đổi sang loại ví khác và lưu sẽ xóa lịch của thẻ đó. Số tiền dự kiến có thể để trống. Mỗi thẻ có một lịch theo tháng. Ngày đến hạn do người dùng nhập, ứng dụng không đọc sao kê ngân hàng.
- Chọn **Thêm đăng ký định kỳ** cho dịch vụ có chu kỳ 1, 3, 6 hoặc 12 tháng. Đặt 0 ngày để nhắc đúng hạn. **Đã đóng** chuyển sang kỳ kế tiếp và không ghi thêm giao dịch. Nếu thanh toán ở ngân hàng, hãy xác nhận trong ứng dụng.
- Cho phép thông báo và giữ phiên đăng nhập. Khi có mạng, Android yêu cầu đồng bộ lúc đăng nhập, sau khi đổi lịch và định kỳ 4 giờ. Android có thể trì hoãn tác vụ nền. Mỗi kỳ được nhắc tối đa một lần mỗi ngày theo giờ Việt Nam từ mốc đã chọn, kể cả quá hạn. Nếu tắt quyền thông báo hoặc buộc dừng ứng dụng, hãy mở lại và kiểm tra quyền.
- Trong **Gia đình**, chủ nhóm tạo ví chung và chia sẻ mã mời dùng một lần. Trên Android mở **Thêm → Gia đình**. Chọn **Làm mới** để cập nhật từ thành viên khác. Dùng mẫu **Thêm giao dịch** thường ngày với ví riêng hoặc ví có nhãn **Chung**. Chỉ người ghi sửa và xóa giao dịch của mình.
- **Gia đình → Dùng ví có sẵn** cho phép từng thành viên chuyển ví của chính mình sang một nhóm. Ví đang chia sẻ nằm trong danh sách ví chung. Trong thời gian này, các thành viên thấy số dư, có thể ghi thu chi và chủ ví có thể chọn **Ngừng chia sẻ**. Quyền xem giao dịch cá nhân từ ngày cùng tham gia vẫn giữ nguyên khi ngừng chia sẻ ví.
- Chỉ chủ nhóm có thể chọn **Giải tán nhóm** và xác nhận. Nhóm ngừng hoạt động, mã mời bị vô hiệu hóa và ví trở về chủ sở hữu. Số dư của ví được điều chỉnh theo phần thu chi các thành viên khác đã ghi. Mỗi người giữ lịch sử giao dịch của mình. Giao dịch đã ghi trên ví chung không xuất hiện trong báo cáo nhóm khác khi chuyển ví.
- Mỗi thành viên xem được thu chi hoàn tất của người khác từ ngày cả hai cùng ở trong nhóm, gồm ghi chú, danh mục và tên ví. Mốc tính theo ngày giao dịch và ngày tham gia ở Việt Nam. Giao dịch riêng hiển thị ở tất cả nhóm mà người ghi tham gia. Giao dịch ví chung chỉ hiện trong nhóm sở hữu ví đó. Chỉ ví chung hiển thị số dư hiện tại, bao gồm cả số dư tích lũy trước khi người xem tham gia.
- Trong **Báo cáo**, chọn cá nhân hoặc tên nhóm để xem quý, năm và cơ cấu thu chi. Không cộng chuyển ví, số dư ban đầu hay sổ nhập tay cũ. Thành viên cũ có thể xem lại sổ cũ theo tháng. Với nhóm đã có trước migration chia sẻ ví, mốc tham gia được đặt bằng ngày chạy migration do chưa có ngày tham gia thực tế.
- **Thêm → Báo cáo** có biểu đồ đường theo tháng và biểu đồ cột, tròn theo ví và danh mục. Chọn quý hoặc cả năm, chuyển giữa thu và chi. Trong mẫu giao dịch mới, nhập `50k cafe` và chọn **Điền vào mẫu**.

### Bật Firebase Cloud Messaging

Xem [hướng dẫn cấu hình Android, Laravel và lịch gửi](FIREBASE.md). Mặc định `FCM_ENABLED=false`. Chạy `php artisan finance:push-reminders --check` trong thư mục `be` để kiểm tra cấu hình mà không gửi thông báo.
