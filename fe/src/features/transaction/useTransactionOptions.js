import { useState, useEffect, useMemo } from "react";
import { useGlobalContext } from "@/providers/globalContext";
import { orderCategoriesAsTree } from "@/features/category/category-tree";
import { getCategories, getEvents, getWallets } from "./add-modal-helpers";
export function useTransactionOptions({ transaction, eventId, setValue }) {
  const { setModalLoading, showNotification } = useGlobalContext();
  const isEditing = Boolean(transaction?.id);
  const [categories, setCategories] = useState([]);
  const [events, setEvents] = useState([]);
  const [sharedError, setSharedError] = useState(false);
  const [wallets, setWallets] = useState([]);
  const orderedCategories = useMemo(() => orderCategoriesAsTree(categories), [categories]);
  const availableEvents = useMemo(() => events.filter((event) => !event.is_completed), [events]);

  useEffect(() => {
    let isActive = true;

    async function loadData() {
      try {
        const [categoriesData, eventsData, walletsData] = await Promise.all([
          getCategories(),
          getEvents(),
          getWallets(),
        ]);

        if (!isActive) return;

        setCategories(categoriesData);
        setEvents(eventsData);
        setWallets(walletsData.wallets);
        setSharedError(walletsData.unavailable);

        if (
          !isEditing &&
          eventId != null &&
          !eventsData.some((event) => String(event.id) === String(eventId) && !event.is_completed)
        ) {
          setValue("event_id", "");
        }

        if (isEditing) {
          setValue("date", new Date(transaction.date));
        }
      } catch (error) {
        if (!isActive) return;

        console.error(error);
        showNotification("Không thể tải dữ liệu", "Vui lòng thử lại.", "error");
      } finally {
        if (isActive) setModalLoading(false);
      }
    }

    void loadData();

    return () => {
      isActive = false;
    };
    // The modal loads once on mount; provider callbacks are recreated each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { categories, setCategories, events, sharedError, wallets, orderedCategories, availableEvents };
}
