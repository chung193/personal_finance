# Ứng dụng mobile

Android là ứng dụng native Jetpack Compose và gọi Laravel API trực tiếp. Bản hiện tại có đăng nhập, tổng quan số dư ví, thu/chi trong tháng và danh sách giao dịch gần đây. Địa chỉ API mặc định nằm trong `mobile/android/app/build.gradle.kts`; mặc định là `https://api-wallet.chung193.xyz/public/api/v1/`.

Token đăng nhập được lưu trong vùng lưu trữ riêng của ứng dụng Android. Dữ liệu chính (ví, danh mục, sự kiện, giao dịch và số dư ví) được lưu đệm trên máy để xem khi ngoại tuyến và tự làm mới từ API khi có mạng trở lại.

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

Android hỗ trợ đăng nhập, xem tổng quan tài chính, quản lý ví/giao dịch/ngân sách và thông báo. Khi ngoại tuyến, ứng dụng vẫn xem được dữ liệu đã lưu đệm và tạo giao dịch mới (sẽ tự đồng bộ khi có mạng); một số thao tác cần mạng như chuyển tiền, sửa/xóa giao dịch đã đồng bộ và tải ngân sách. iOS vẫn dùng WebView frontend.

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
- **Thêm → Báo cáo** có biểu đồ đường theo tháng và biểu đồ cột, tròn theo ví và danh mục. Chọn quý hoặc cả năm, chuyển giữa thu và chi.
- Trong mẫu giao dịch mới, gõ một phần tên danh mục chi để xem gợi ý. Nhập `50k cafe` hoặc `cafe 50000`. Nếu có sự kiện **Đà Lạt**, nhập `50000 an u da lat` để tìm danh mục **Ăn uống** và gắn sự kiện. Kiểm tra kết quả rồi chọn **Điền vào mẫu**.

### Bật Firebase Cloud Messaging

Xem [hướng dẫn cấu hình Android, Laravel và lịch gửi](FIREBASE.md). Mặc định `FCM_ENABLED=false`. Chạy `php artisan finance:push-reminders --check` trong thư mục `be` để kiểm tra cấu hình mà không gửi thông báo.

## Android · Ngoại tuyến và tự động điền từ thông báo

- **Ngoại tuyến:** khi không có kết nối mạng hợp lệ, đầu màn hình hiển thị thanh đỏ cho biết trạng thái ngoại tuyến và số giao dịch đang chờ đồng bộ. Ứng dụng đọc dữ liệu từ bộ nhớ đệm và vẫn cho phép tạo giao dịch mới. Giao dịch tạo khi ngoại tuyến (hoặc khi gọi API gặp lỗi mạng) được xếp hàng trên thiết bị, hiển thị trong danh sách với nhãn **Chờ đồng bộ**, có thể sửa hoặc xóa cục bộ trước khi đồng bộ. Khi có mạng trở lại, ứng dụng tự gửi hàng đợi lên API (kèm tác vụ nền ràng buộc mạng của hệ thống) và làm mới dữ liệu; giao dịch bị từ chối do dữ liệu không còn hợp lệ sẽ bị loại khỏi hàng đợi và có thông báo. Chuyển tiền và thao tác trên giao dịch đã đồng bộ vẫn cần mạng.
- **Tự động điền từ thông báo:** vào **Mở rộng → Cài đặt → Tự động điền từ thông báo**, bật công tắc và cấp quyền đọc thông báo cho ứng dụng trong cài đặt hệ thống. Khi nhận thông báo biến động số dư từ MoMo hoặc ứng dụng ngân hàng được nhận diện, ứng dụng chỉ xử lý trên thiết bị để tách số tiền, chiều thu/chi, nội dung và ngày, sau đó mở sẵn biểu mẫu giao dịch với ví/danh mục gợi ý. Người dùng nên kiểm tra lại trước khi lưu. Tắt công tắc sẽ ngừng đọc thông báo và xóa các bản nháp đang chờ. Ứng dụng bỏ qua thông báo khuyến mãi, thông báo chỉ có số dư và tự chống trùng lặp các thông báo lặp lại.
- **Quyền và dịch vụ:** Android khai báo `ACCESS_NETWORK_STATE`, dịch vụ `NotificationListenerService` (`BIND_NOTIFICATION_LISTENER_SERVICE`) và `JobService` đồng bộ nền; các thành phần này đã được giữ lại khi rút gọn mã trong bản release.
