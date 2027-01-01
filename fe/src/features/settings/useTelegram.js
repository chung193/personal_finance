import { useEffect, useState } from "react";
import apiService from "@/services/common";
export function useTelegram() {
  const [telegram, setTelegram] = useState({
    configured: false,
    connected: false,
    wallet_id: "",
    expense_category_id: "",
    income_category_id: "",
  });
  const [telegramWallets, setTelegramWallets] = useState([]);
  const [telegramCategories, setTelegramCategories] = useState([]);
  const [telegramCode, setTelegramCode] = useState(null);
  const [botToken, setBotToken] = useState("");
  const [telegramBusy, setTelegramBusy] = useState(false);
  const [telegramMessage, setTelegramMessage] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([
      apiService.get("integrations/telegram"),
      apiService.get("wallet/all"),
      apiService.get("category/all"),
    ])
      .then(([telegramResponse, walletResponse, categoryResponse]) => {
        if (!active) return;
        setTelegram(telegramResponse.data.data);
        setTelegramWallets(walletResponse.data.data || []);
        setTelegramCategories(categoryResponse.data.data || []);
      })
      .catch(() => {
        if (active) setTelegramMessage("Không tải được trạng thái Telegram.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!telegramCode || telegram.connected) return undefined;
    const timer = window.setInterval(() => {
      apiService
        .get("integrations/telegram")
        .then((response) => {
          const latest = response.data.data;
          if (latest.connected) {
            setTelegram(latest);
            setTelegramCode(null);
            setTelegramMessage("Telegram đã kết nối thành công.");
          }
        })
        .catch(() => {});
    }, 3000);
    const expiry = window.setTimeout(() => {
      window.clearInterval(timer);
      setTelegramCode(null);
      setTelegramMessage("Mã đã hết hạn. Bấm Kết nối Telegram để tạo mã mới.");
    }, 600000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(expiry);
    };
  }, [telegramCode, telegram.connected]);

  function persistDefaults() {
    const { wallet_id, expense_category_id, income_category_id } = telegram;
    return apiService.post("integrations/telegram", { wallet_id, expense_category_id, income_category_id });
  }

  async function saveTelegramSettings() {
    setTelegramBusy(true);
    setTelegramMessage("");
    try {
      await persistDefaults();
      setTelegramMessage("Đã lưu thiết lập Telegram.");
    } catch (requestError) {
      setTelegramMessage(requestError.response?.data?.message || "Không lưu được thiết lập Telegram.");
    } finally {
      setTelegramBusy(false);
    }
  }

  async function createTelegramLink() {
    setTelegramBusy(true);
    setTelegramMessage("");
    try {
      await persistDefaults();
      const response = await apiService.post(
        "integrations/telegram/link",
        botToken.trim() ? { bot_token: botToken.trim() } : {},
      );
      setBotToken("");
      setTelegram((current) => ({
        ...current,
        configured: true,
        personal: response.data.data.personal,
        bot_username: response.data.data.bot_username,
      }));
      setTelegramCode(response.data.data);
    } catch (requestError) {
      setTelegramMessage(requestError.response?.data?.message || "Không tạo được liên kết Telegram.");
    } finally {
      setTelegramBusy(false);
    }
  }

  async function disconnectTelegram() {
    setTelegramBusy(true);
    try {
      await apiService.delete("integrations/telegram");
      setTelegram((current) => ({
        ...current,
        connected: false,
        configured: current.shared_configured,
        personal: false,
        bot_username: null,
      }));
      setBotToken("");
      setTelegramCode(null);
      setTelegramMessage("Đã ngắt kết nối Telegram.");
    } catch {
      setTelegramMessage("Không ngắt được kết nối Telegram.");
    } finally {
      setTelegramBusy(false);
    }
  }
  return {
    telegram,
    setTelegram,
    telegramWallets,
    telegramCategories,
    telegramCode,
    botToken,
    setBotToken,
    telegramBusy,
    telegramMessage,
    saveTelegramSettings,
    createTelegramLink,
    disconnectTelegram,
  };
}
