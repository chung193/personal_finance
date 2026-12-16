# Bật thông báo Firebase cho Android

Ứng dụng Android và máy chủ Laravel cần hai tệp khác nhau thuộc cùng một dự án Firebase. Không cần cấu hình Firebase trong frontend React.

## 1. Đăng ký ứng dụng Android

1. Mở [Firebase Console](https://console.firebase.google.com/), chọn hoặc tạo dự án. Vào **Project settings → General** và ghi lại **Project ID**. Dùng ID dạng `wallet-demo-123`, không dùng tên hiển thị hoặc Project number.
2. Trong **Your apps**, chọn **Add app → Android**. Nhập đúng package `com.example.wallet`. Nếu đã đăng ký package này, chọn ứng dụng hiện có.
3. Tải `google-services.json` và đặt tại `mobile/android/app/google-services.json`. Kiểm tra `project_info.project_id` trùng Project ID ở bước 1. Gradle đã có plugin và thư viện cần thiết.
4. Build lại trong Android Studio hoặc chạy lệnh sau từ thư mục dự án với JDK 25 và Android SDK đã cài.

```bash
cd mobile/android
bash gradlew :app:assembleDebug
```

Cài APK mới từ `app/build/outputs/apk/debug/app-debug.apk`. APK build trước khi có tệp JSON chỉ hỗ trợ kiểm tra nền.

## 2. Cấu hình máy chủ

1. Trong **Project settings → Cloud Messaging**, kiểm tra **Firebase Cloud Messaging API (V1)** đã bật. Nếu cần, mở [Google Cloud Console](https://console.cloud.google.com/apis/library/fcm.googleapis.com) và bật API cho cùng dự án.
2. Trong **Project settings → Service accounts → Firebase Admin SDK**, chọn **Generate new private key** nếu chưa có khóa. Dùng tài khoản dịch vụ có quyền gửi FCM. Lưu tệp ở máy chủ, ngoài thư mục web và Git, ví dụ `/etc/wallet/firebase-admin.json`. Chỉ cấp quyền đọc cho tài khoản chạy Laravel và scheduler. Nếu chạy Docker, mount tệp chỉ đọc và dùng đường dẫn bên trong container.
3. Điền vào `be/.env` của máy chạy Laravel. Thay ID và đường dẫn ví dụ bằng giá trị thật. Để trống `FCM_PROJECT_ID` nếu muốn lấy ID từ tệp, nhưng điền ID sẽ giúp phát hiện chọn nhầm dự án.

```dotenv
FCM_ENABLED=false
FCM_PROJECT_ID=wallet-demo-123
FCM_CREDENTIALS=/etc/wallet/firebase-admin.json
```

Trên Plesk, nếu Home directory chứa cả `firebase-admin.json` và thư mục `api-wallet.chung193.xyz/` có file `artisan`, đặt `FCM_CREDENTIALS=../firebase-admin.json`. Đường dẫn tương đối tính từ thư mục chứa `artisan`, kể cả khi chạy Scheduled Tasks. Không đặt dấu gạch chéo sau tên file. Nếu PHP báo `open_basedir`, nhờ hosting cho phép đọc thư mục riêng chứa khóa ngoài web root.

Không dán khóa riêng vào chat, mã nguồn hoặc APK. Không dùng tệp Android làm khóa máy chủ.

4. Trong thư mục `be`, kiểm tra cấu hình trước khi bật.

```bash
php artisan config:clear
php artisan finance:push-reminders --check
```

Lệnh kiểm tra đọc tệp, kiểm tra khóa và đối chiếu ID nếu có. Lệnh không gửi thông báo và không xác minh quyền trên Google.

5. Đổi thành `FCM_ENABLED=true`. Triển khai các migration trên database đích và kiểm tra lịch.

```bash
php artisan migrate
php artisan config:cache
php artisan finance:push-reminders --check
php artisan schedule:list
```

## 3. Chạy lịch và kiểm tra trên điện thoại

Nếu máy chủ đã chạy Laravel Scheduler thì dùng lịch hiện có. Nếu chưa, thêm dòng sau vào crontab của tài khoản chạy ứng dụng, thay đường dẫn cho phù hợp.

```cron
* * * * * cd /var/www/personal_finance/be && php artisan schedule:run >> /dev/null 2>&1
```

Khi phát triển có thể dùng `php artisan schedule:work`. Lịch kiểm tra mỗi giờ từ 08 giờ đến 20 giờ Việt Nam. Máy chủ gửi tối đa một tín hiệu thành công mỗi ngày cho mỗi thiết bị có khoản cần nhắc.

Đăng nhập APK mới trên máy có Google Play Services, cho phép thông báo, vào **Thêm → Lịch thanh toán** và tạo khoản đến hạn hôm nay. Kiểm tra chuông và thông báo hệ thống. Android cũng tự đồng bộ nền nên chỉ nhìn thấy thông báo chưa đủ để kết luận FCM đã hoạt động. Trong môi trường thử nghiệm riêng, chạy `php artisan finance:push-reminders` và kiểm tra `push_devices.sent_on` được cập nhật khi FCM chấp nhận yêu cầu. Lệnh không có `--check` gửi thật đến mọi thiết bị đủ điều kiện.

Để tắt gửi từ máy chủ, đặt `FCM_ENABLED=false` và cập nhật cache cấu hình. Android vẫn có thể tự kiểm tra hạn khi có mạng.

Tham khảo [hướng dẫn Android của Firebase](https://firebase.google.com/docs/android/setup) và [xác thực máy chủ FCM](https://firebase.google.com/docs/cloud-messaging/auth-server).
