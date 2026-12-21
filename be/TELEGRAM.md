# Telegram transaction entry

1. Create a bot with `@BotFather` and copy its token and username.
2. Set these backend environment values. `APP_URL` must be the public HTTPS URL of the API:

   ```dotenv
   APP_URL=https://api.example.com
   TELEGRAM_BOT_TOKEN=token-from-botfather
   TELEGRAM_BOT_USERNAME=your_bot_username
   TELEGRAM_WEBHOOK_SECRET=use-a-random-letters-numbers-underscore-or-hyphen-secret
   ```

3. Run `php artisan migrate --force`, then restart the backend or clear its cached config.
4. In the app, open **Settings → Telegram**, choose the default wallet and income/expense categories, save, then connect. Open the generated link and press **Start** in Telegram.
5. Send messages such as `chi 50k cà phê` or `thu 2tr lương`. The bot confirms the amount, category, and wallet after saving.

The webhook accepts private chats only. The generated linking code expires after 10 minutes. Telegram photos and voice notes are not imported; use the app's receipt scanner or microphone for those inputs.
