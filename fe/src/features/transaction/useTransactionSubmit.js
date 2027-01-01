import { format } from "date-fns";
import { useGlobalContext } from "@/providers/globalContext";
import apiService from "@/services/common";
import { getStoredAuthUser } from "@/utils/auth";
import { formatMoney } from "@/utils/common";
export function useTransactionSubmit({
  transaction,
  onSaved,
  categories,
  receiptQueue,
  setReceiptQueue,
  fillReceiptItem,
}) {
  const isEditing = Boolean(transaction?.id);
  const { closeModal, setModalLoading, showConfirm, showNotification } = useGlobalContext();
  const saveTransaction = async (values, userId) => {
    const payload = {
      date: format(values.date, "yyyy-MM-dd"),
      amount: values.amount,
      wallet_id: Number(values.wallet_id),
      category_id: Number(values.category_id),
      event_id: values.event_id ? Number(values.event_id) : null,
      note: values.note,
      name: values.note,
      ...(isEditing ? {} : { user_id: userId }),
    };

    setModalLoading(true);
    try {
      if (isEditing) {
        await apiService.put(`transaction/${transaction.id}`, payload);
      } else {
        await apiService.post("transaction", payload);
      }

      if (receiptQueue.length > 1) {
        setReceiptQueue(receiptQueue.slice(1));
        fillReceiptItem(receiptQueue[1]);
        await onSaved?.();
        return;
      }
      closeModal();
      showNotification(
        "Thành công",
        isEditing ? "Đã cập nhật giao dịch." : "Đã thêm giao dịch mới.",
        "success",
      );
      await onSaved?.();
    } catch (error) {
      const errors = error.response?.data?.errors;
      const validationMessage =
        errors && typeof errors === "object"
          ? Object.values(errors)
              .flat()
              .find((message) => typeof message === "string")
          : undefined;
      const message =
        validationMessage ??
        error.response?.data?.message ??
        `Không thể ${isEditing ? "cập nhật" : "thêm"} giao dịch. Vui lòng thử lại.`;

      showNotification(`${isEditing ? "Cập nhật" : "Thêm"} giao dịch thất bại`, message, "error");
    } finally {
      setModalLoading(false);
    }
  };

  const submitTransaction = async (values) => {
    let user;
    try {
      user = getStoredAuthUser();
    } catch {
      showNotification("Phiên đăng nhập không hợp lệ", "Vui lòng đăng nhập lại rồi thử lại.", "error");
      return;
    }

    const userId = Number(user?.id);
    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      typeof user?.token !== "string" ||
      !user.token ||
      typeof user?.token_type !== "string" ||
      !user.token_type.trim()
    ) {
      showNotification("Chưa đăng nhập", "Vui lòng đăng nhập lại rồi thử lại.", "error");
      return;
    }

    const selectedCategory = categories.find((category) => String(category.id) === values.category_id);
    if (selectedCategory?.type !== "expense") {
      await saveTransaction(values, userId);
      return;
    }

    const month = format(values.date, "yyyy-MM");
    try {
      const response = await apiService.get("budget", { month });
      const budget = (response.data.data.budgets ?? []).find(
        (item) => String(item.category_id) === values.category_id,
      );
      if (!budget) {
        await saveTransaction(values, userId);
        return;
      }

      let spentBefore = Number(budget.spent ?? 0);
      const originalCategoryId = transaction?.category_id ?? transaction?.category?.id;
      const originalCategory = categories.find(
        (category) => String(category.id) === String(originalCategoryId),
      );
      const originalIsExpense =
        originalCategory?.type === "expense" || transaction?.category?.type === "expense";
      if (
        isEditing &&
        originalIsExpense &&
        String(originalCategoryId) === values.category_id &&
        String(transaction.date).slice(0, 7) === month
      ) {
        spentBefore = Math.max(0, spentBefore - Number(transaction.amount || 0));
      }

      const limit = Number(budget.amount);
      const spentAfter = spentBefore + Number(values.amount);
      if (spentAfter > limit) {
        const exceededBy = spentAfter - limit;
        showConfirm(
          "Khoản chi vượt ngân sách",
          `Sau khi lưu, danh mục ${selectedCategory.name} sẽ chi ${formatMoney(spentAfter)} đ, vượt ngân sách ${formatMoney(exceededBy)} đ. Bạn vẫn muốn lưu giao dịch?`,
          () => {
            void saveTransaction(values, userId);
          },
        );
        return;
      }

      await saveTransaction(values, userId);
    } catch (error) {
      console.error(error);
      showNotification(
        "Không thể kiểm tra ngân sách",
        error.response?.data?.message ?? "Vui lòng thử lại trước khi lưu giao dịch.",
        "error",
      );
    }
  };

  return submitTransaction;
}
