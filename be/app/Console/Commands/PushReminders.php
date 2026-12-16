<?php

namespace App\Console\Commands;

use App\Infrastructure\Persistence\Models\Subscription;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class PushReminders extends Command
{
    protected $signature = 'finance:push-reminders {--check : Validate local configuration without sending messages}';

    protected $description = 'Wake Android devices with pending payment reminders';

    public function handle(): int
    {
        $file = trim((string) config('services.fcm.credentials'));
        if ($file === '') {
            $this->error('Chưa đặt FCM_CREDENTIALS trong .env.');

            return self::FAILURE;
        }
        if (str_ends_with($file, '\\') || str_ends_with($file, '/')) {
            $this->error('FCM_CREDENTIALS phải kết thúc bằng tên tệp JSON. Bỏ dấu gạch chéo ở cuối dòng.');

            return self::FAILURE;
        }

        // Plesk can start Artisan from a different working directory.
        if (! str_starts_with($file, '/') && ! str_starts_with($file, '\\\\') && ! preg_match('~^[A-Za-z]:[\\\\/]~', $file)) {
            $file = base_path($file);
        }
        if (! is_file($file) || ! is_readable($file)) {
            $this->error('Không đọc được tệp FCM_CREDENTIALS. Kiểm tra đường dẫn, quyền đọc và open_basedir.');
            if ($this->option('check')) {
                $this->line('Đường dẫn Laravel đang kiểm tra: '.$file);
            }

            return self::FAILURE;
        }
        $credentials = json_decode(file_get_contents($file), true);
        if (empty($credentials['project_id']) || empty($credentials['client_email'])
            || ! is_string($credentials['private_key'] ?? null)
            || ! openssl_pkey_get_private($credentials['private_key'])) {
            $this->error('Cần tệp JSON tài khoản dịch vụ Firebase hợp lệ của máy chủ.');

            return self::FAILURE;
        }
        $project = config('services.fcm.project_id');
        if ($project && $project !== $credentials['project_id']) {
            $this->error('FCM_PROJECT_ID không khớp với project_id trong tệp tài khoản dịch vụ.');

            return self::FAILURE;
        }
        if ($this->option('check')) {
            $this->info('Tệp cấu hình hợp lệ. Gửi FCM '.(config('services.fcm.enabled') ? 'đang bật.' : 'đang tắt.'));

            return self::SUCCESS;
        }
        if (! config('services.fcm.enabled')) {
            $this->error('FCM_ENABLED đang tắt.');

            return self::FAILURE;
        }
        $today = now('Asia/Ho_Chi_Minh')->startOfDay();
        $users = Subscription::dueReminders($today)
            ->pluck('user_id')->unique();
        $devices = DB::table('push_devices')->whereIn('user_id', $users)
            ->where(fn ($q) => $q->whereNull('sent_on')->orWhere('sent_on', '<', $today->toDateString()))
            ->where('updated_at', '>=', now()->subDays(60))->lazyById();
        $endpoint = 'https://fcm.googleapis.com/v1/projects/'.$credentials['project_id'].'/messages:send';
        $access = null;
        $failed = false;
        foreach ($devices as $device) {
            $access ??= $this->accessToken($credentials);
            // Only request a sync. Payment details never travel through FCM.
            $response = Http::withToken($access)->timeout(12)->post($endpoint, ['message' => [
                'token' => decrypt($device->token),
                'data' => ['sync' => 'payments'],
                'android' => ['priority' => 'high', 'ttl' => '3600s', 'collapse_key' => 'payments'],
            ]]);
            $query = DB::table('push_devices')->where('id', $device->id)->where('user_id', $device->user_id);
            if ($response->successful()) {
                $query->update(['sent_on' => $today->toDateString()]);
            } elseif ($response->json('error.details.0.errorCode') === 'UNREGISTERED') {
                $query->delete();
            } else {
                $failed = true;
                $this->error('FCM HTTP '.$response->status());
            }
        }

        return $failed ? self::FAILURE : self::SUCCESS;
    }

    private function accessToken(array $credentials): string
    {
        $encode = fn ($value) => rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
        $url = 'https://oauth2.googleapis.com/token';
        $jwt = $encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT'])).'.'.$encode(json_encode([
            'iss' => $credentials['client_email'], 'aud' => $url,
            'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
            'iat' => time(), 'exp' => time() + 3600,
        ]));
        if (! openssl_sign($jwt, $signature, $credentials['private_key'], OPENSSL_ALGO_SHA256)) {
            throw new \RuntimeException('Không ký được yêu cầu FCM.');
        }

        return Http::asForm()->timeout(12)->post($url, [
            'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            'assertion' => $jwt.'.'.$encode($signature),
        ])->throw()->json('access_token');
    }
}
