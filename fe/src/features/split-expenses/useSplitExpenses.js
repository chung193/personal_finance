import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/providers/languageContext";
import { messages } from "./labels";
import { calculateBalances } from "./balances";
const STORAGE_KEY = "finance-split-expenses-v1";
const makeId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

function readEvents() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved)
      ? saved.map((event) => {
          const members = event.members ?? [];
          return {
            ...event,
            members,
            expenses: (event.expenses ?? []).map((expense) =>
              expense.payerId || !members[0] ? expense : { ...expense, payerId: members[0].id },
            ),
          };
        })
      : [];
  } catch {
    return [];
  }
}

export function useSplitExpenses() {
  const { language } = useLanguage();
  const en = language === "en";
  const copy = messages(en);
  const [events, setEvents] = useState(readEvents);
  const [activeId, setActiveId] = useState(() => events[0]?.id ?? null);
  const [eventName, setEventName] = useState("");
  const [creating, setCreating] = useState(false);
  const [memberName, setMemberName] = useState("");
  const [expenseName, setExpenseName] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  }, [events]);
  const activeEvent = events.find((event) => event.id === activeId) ?? null;
  const totals = useMemo(
    () =>
      activeEvent ? calculateBalances(activeEvent) : { shares: {}, paid: {}, balances: {}, transfers: [] },
    [activeEvent],
  );
  const total = activeEvent?.expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0) ?? 0;
  const fairShare = activeEvent?.members.length ? Math.round(total / activeEvent.members.length) : 0;
  const money = (value) =>
    new Intl.NumberFormat(en ? "en-US" : "vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(value);
  const updateActive = (updater) =>
    setEvents((previous) => previous.map((event) => (event.id === activeId ? updater(event) : event)));

  const createEvent = (event) => {
    event.preventDefault();
    const name = eventName.trim();
    if (!name) {
      setMessage(copy.fillEvent);
      return;
    }
    const next = { id: makeId(), name, createdAt: new Date().toISOString(), members: [], expenses: [] };
    setEvents((previous) => [next, ...previous]);
    setActiveId(next.id);
    setEventName("");
    setCreating(false);
    setMessage("");
    setPayerId("");
  };
  const addMember = (event) => {
    event.preventDefault();
    const name = memberName.trim();
    if (!name) {
      setMessage(copy.fillMember);
      return;
    }
    if (activeEvent.members.some((member) => member.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      setMessage(copy.memberExists);
      return;
    }
    const member = { id: makeId(), name };
    updateActive((item) => ({
      ...item,
      members: [...item.members, member],
      expenses:
        item.members.length === 0
          ? item.expenses.map((expense) => (expense.payerId ? expense : { ...expense, payerId: member.id }))
          : item.expenses,
    }));
    if (!payerId) setPayerId(member.id);
    setMemberName("");
    setMessage("");
  };
  const addExpense = (event) => {
    event.preventDefault();
    const value = Math.round(Number(amount));
    const description = expenseName.trim();
    if (!description || !Number.isFinite(value) || value <= 0 || !payerId) {
      setMessage(copy.fillExpense);
      return;
    }
    updateActive((item) => ({
      ...item,
      expenses: [
        ...item.expenses,
        { id: makeId(), description, amount: value, payerId, createdAt: new Date().toISOString() },
      ],
    }));
    setExpenseName("");
    setAmount("");
    setMessage("");
  };
  const deleteMember = (member) => {
    const replacement = activeEvent.members.find((entry) => entry.id !== member.id);
    const hasPaidExpenses = activeEvent.expenses.some((expense) => expense.payerId === member.id);
    if (hasPaidExpenses && !replacement) {
      setMessage(copy.cannotRemoveLastPayer);
      return;
    }
    if (hasPaidExpenses && replacement && !window.confirm(`${copy.reassignConfirm} ${replacement.name}?`))
      return;
    updateActive((item) => ({
      ...item,
      members: item.members.filter((entry) => entry.id !== member.id),
      expenses: item.expenses.map((expense) =>
        expense.payerId === member.id && replacement ? { ...expense, payerId: replacement.id } : expense,
      ),
    }));
    if (payerId === member.id) setPayerId(replacement?.id ?? "");
  };
  const deleteEvent = (id) => {
    if (!window.confirm(copy.confirmDelete)) return;
    const remaining = events.filter((event) => event.id !== id);
    setEvents(remaining);
    if (activeId === id) {
      setActiveId(remaining[0]?.id ?? null);
      setPayerId("");
    }
  };

  function selectEvent(event) {
    setActiveId(event.id);
    setPayerId(event.members[0]?.id ?? "");
    setMessage("");
  }

  function deleteExpense(id) {
    updateActive((item) => ({
      ...item,
      expenses: item.expenses.filter((entry) => entry.id !== id),
    }));
  }

  return {
    eventList: { events, activeId, selectEvent, deleteEvent },
    members: { memberName, setMemberName, addMember, deleteMember },
    expenses: { expenseName, setExpenseName, amount, setAmount, payerId, setPayerId, addExpense, deleteExpense },
    setMessage,
    deleteEvent,
    activeEvent,
    totals,
    money,
    total,
    fairShare,
    creating,
    setCreating,
    eventName,
    setEventName,
    createEvent,
    message,
  };
}
