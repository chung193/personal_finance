import { useEffect, useMemo, useState } from "react";
import { ArrowRight, HandCoins, Plus, Receipt, Trash2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/providers/LanguageProvider";

const STORAGE_KEY = "finance-split-expenses-v1";
const makeId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

function readEvents() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.map((event) => {
      const members = event.members ?? [];
      return { ...event, members, expenses: (event.expenses ?? []).map((expense) => expense.payerId || !members[0] ? expense : { ...expense, payerId: members[0].id }) };
    }) : [];
  } catch { return []; }
}

function calculateBalances(event) {
  const { members, expenses } = event;
  if (!members.length) return { shares: {}, paid: {}, balances: {}, transfers: [] };
  const total = Math.round(expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0));
  const baseShare = Math.floor(total / members.length);
  let remaining = total - baseShare * members.length;
  const shares = {};
  const paid = Object.fromEntries(members.map((member) => [member.id, 0]));
  members.forEach((member) => {
    shares[member.id] = baseShare + (remaining > 0 ? 1 : 0);
    remaining -= remaining > 0 ? 1 : 0;
  });
  expenses.forEach((expense) => {
    if (members.some((member) => member.id === expense.payerId)) paid[expense.payerId] += Number(expense.amount || 0);
  });
  const balances = Object.fromEntries(members.map((member) => [member.id, Math.round(paid[member.id] - shares[member.id])]));
  const creditors = members.filter((member) => balances[member.id] > 0).map((member) => ({ id: member.id, remaining: balances[member.id] }));
  const debtors = members.filter((member) => balances[member.id] < 0).map((member) => ({ id: member.id, remaining: -balances[member.id] }));
  const transfers = [];
  let creditorIndex = 0;
  let debtorIndex = 0;
  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const amount = Math.min(creditors[creditorIndex].remaining, debtors[debtorIndex].remaining);
    transfers.push({ from: debtors[debtorIndex].id, to: creditors[creditorIndex].id, amount });
    creditors[creditorIndex].remaining -= amount;
    debtors[debtorIndex].remaining -= amount;
    if (!creditors[creditorIndex].remaining) creditorIndex += 1;
    if (!debtors[debtorIndex].remaining) debtorIndex += 1;
  }
  return { shares, paid, balances, transfers };
}

export default function SplitExpensesPage() {
  const { language } = useLanguage();
  const en = language === "en";
  const both = (vi, english) => `${vi} / ${english}`;
  const copy = en ? {
    title: "Split expenses", intro: "Create a group, add members and track shared expenses. Add who paid each expense to see who owes money and who should be reimbursed.", newEvent: "New event", eventName: "Event name", create: "Create event", cancel: "Cancel", events: "Your events", noEvents: "No events yet. Create one to get started.", members: "Members", addMember: "Add member", memberName: "Member name", expenses: "Expenses", expenseName: "Expense description", amount: "Amount (VND)", addExpense: "Add expense", total: "Total spent", perPerson: "Fair share per person", noMembers: "Add at least one member before entering expenses.", noExpenses: "No expenses yet.", remove: "Remove", deleteEvent: "Delete event", saved: "Saved in this browser", memberExists: "This member is already in the event.", fillEvent: "Enter an event name.", fillMember: "Enter a member name.", fillExpense: "Enter a description, payer and valid amount.", expensesCount: "expenses", membersCount: "members", confirmDelete: "Delete this event and its expenses?", payer: "Paid by", choosePayer: "Choose who paid", name: "Member", paid: "Paid", share: "Share", balance: "Balance", owes: "Owes", receives: "Gets back", settled: "Settled", settlements: "Suggested repayments", noSettlements: "Everyone is settled up.", debtorPays: "pays", creditor: "to", emptyPayer: "Unknown", reassignConfirm: "This member paid some expenses. Reassign those expenses to", cannotRemoveLastPayer: "Remove this member's expenses before removing the last member.", each: "each"
  } : {
    title: "Chia tiền", intro: "Tạo nhóm, thêm thành viên và ghi lại khoản chi chung. Chọn người đã trả để biết ai cần trả thêm và ai sẽ được hoàn tiền.", newEvent: "Sự kiện mới", eventName: "Tên sự kiện", create: "Tạo sự kiện", cancel: "Hủy", events: "Sự kiện của bạn", noEvents: "Chưa có sự kiện. Tạo sự kiện đầu tiên để bắt đầu.", members: "Thành viên", addMember: "Thêm thành viên", memberName: "Tên thành viên", expenses: "Khoản chi", expenseName: "Nội dung khoản chi", amount: "Số tiền (VND)", addExpense: "Thêm khoản chi", total: "Tổng đã chi", perPerson: "Phần chia mỗi người", noMembers: "Thêm ít nhất một thành viên trước khi nhập khoản chi.", noExpenses: "Chưa có khoản chi nào.", remove: "Xóa", deleteEvent: "Xóa sự kiện", saved: "Đã lưu trên trình duyệt này", memberExists: "Thành viên này đã có trong sự kiện.", fillEvent: "Vui lòng nhập tên sự kiện.", fillMember: "Vui lòng nhập tên thành viên.", fillExpense: "Vui lòng nhập nội dung, người trả và số tiền hợp lệ.", expensesCount: "khoản chi", membersCount: "thành viên", confirmDelete: "Xóa sự kiện và toàn bộ khoản chi?", payer: "Người trả", choosePayer: "Chọn người đã trả", name: "Thành viên", paid: "Đã trả", share: "Phần chia", balance: "Số dư", owes: "Cần trả", receives: "Được nhận", settled: "Đã cân bằng", settlements: "Đề xuất hoàn tiền", noSettlements: "Mọi người đã cân bằng, không cần hoàn tiền.", debtorPays: "trả", creditor: "cho", emptyPayer: "Chưa xác định", reassignConfirm: "Thành viên này đã trả một số khoản. Chuyển các khoản đó sang cho", cannotRemoveLastPayer: "Hãy xóa các khoản chi của thành viên này trước khi xóa thành viên cuối cùng.", each: "mỗi người"
  };
  const ui = {
    title: both("Chia tiền", "Split expenses"),
    intro: both("Tạo nhóm, thêm thành viên và ghi lại khoản chi chung. Chọn người đã trả để biết ai cần trả thêm và ai sẽ được hoàn tiền.", "Create a group, add members and track shared expenses. Add who paid each expense to see who owes money and who should be reimbursed."),
    newEvent: both("Sự kiện mới", "New event"), eventName: both("Tên sự kiện", "Event name"), create: both("Tạo sự kiện", "Create event"), cancel: both("Hủy", "Cancel"), events: both("Sự kiện của bạn", "Your events"), noEvents: both("Chưa có sự kiện. Tạo sự kiện đầu tiên để bắt đầu.", "No events yet. Create one to get started."),
    members: both("Thành viên", "Members"), addMember: both("Thêm thành viên", "Add member"), memberName: both("Tên thành viên", "Member name"), expenses: both("Khoản chi", "Expenses"), expenseName: both("Nội dung khoản chi", "Expense description"), amount: both("Số tiền (VND)", "Amount (VND)"), addExpense: both("Thêm khoản chi", "Add expense"), total: both("Tổng đã chi", "Total spent"), perPerson: both("Phần chia mỗi người", "Fair share per person"), noMembers: both("Thêm ít nhất một thành viên trước khi nhập khoản chi.", "Add at least one member before entering expenses."), noExpenses: both("Chưa có khoản chi nào.", "No expenses yet."), remove: both("Xóa", "Remove"), deleteEvent: both("Xóa sự kiện", "Delete event"), saved: both("Đã lưu trên trình duyệt này", "Saved in this browser"),
    expensesCount: both("khoản chi", "expenses"), membersCount: both("thành viên", "members"), payer: both("Người trả", "Paid by"), choosePayer: both("Chọn người đã trả", "Choose who paid"), name: both("Thành viên", "Member"), paid: both("Đã trả", "Paid"), share: both("Phần chia", "Share"), balance: both("Số dư", "Balance"), owes: both("Cần trả", "Owes"), receives: both("Được nhận", "Gets back"), settled: both("Đã cân bằng", "Settled"), settlements: both("Đề xuất hoàn tiền", "Suggested repayments"), noSettlements: both("Mọi người đã cân bằng, không cần hoàn tiền.", "Everyone is settled up."), debtorPays: both("trả", "pays"), creditor: both("cho", "to"), emptyPayer: both("Chưa xác định", "Unknown"), each: both("mỗi người", "each")
  };
  const [events, setEvents] = useState(readEvents);
  const [activeId, setActiveId] = useState(() => readEvents()[0]?.id ?? null);
  const [eventName, setEventName] = useState("");
  const [creating, setCreating] = useState(false);
  const [memberName, setMemberName] = useState("");
  const [expenseName, setExpenseName] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(events)); }, [events]);
  const activeEvent = events.find((event) => event.id === activeId) ?? null;
  const totals = useMemo(() => activeEvent ? calculateBalances(activeEvent) : { shares: {}, paid: {}, balances: {}, transfers: [] }, [activeEvent]);
  const total = activeEvent?.expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0) ?? 0;
  const fairShare = activeEvent?.members.length ? Math.round(total / activeEvent.members.length) : 0;
  const money = (value) => new Intl.NumberFormat(en ? "en-US" : "vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value);
  const updateActive = (updater) => setEvents((previous) => previous.map((event) => event.id === activeId ? updater(event) : event));

  const createEvent = (event) => {
    event.preventDefault();
    const name = eventName.trim();
    if (!name) { setMessage(copy.fillEvent); return; }
    const next = { id: makeId(), name, createdAt: new Date().toISOString(), members: [], expenses: [] };
    setEvents((previous) => [next, ...previous]); setActiveId(next.id); setEventName(""); setCreating(false); setMessage(""); setPayerId("");
  };
  const addMember = (event) => {
    event.preventDefault();
    const name = memberName.trim();
    if (!name) { setMessage(copy.fillMember); return; }
    if (activeEvent.members.some((member) => member.name.toLocaleLowerCase() === name.toLocaleLowerCase())) { setMessage(copy.memberExists); return; }
    const member = { id: makeId(), name };
    updateActive((item) => ({
      ...item,
      members: [...item.members, member],
      expenses: item.members.length === 0 ? item.expenses.map((expense) => expense.payerId ? expense : { ...expense, payerId: member.id }) : item.expenses,
    }));
    if (!payerId) setPayerId(member.id);
    setMemberName(""); setMessage("");
  };
  const addExpense = (event) => {
    event.preventDefault();
    const value = Math.round(Number(amount));
    const description = expenseName.trim();
    if (!description || !Number.isFinite(value) || value <= 0 || !payerId) { setMessage(copy.fillExpense); return; }
    updateActive((item) => ({ ...item, expenses: [...item.expenses, { id: makeId(), description, amount: value, payerId, createdAt: new Date().toISOString() }] }));
    setExpenseName(""); setAmount(""); setMessage("");
  };
  const deleteMember = (member) => {
    const replacement = activeEvent.members.find((entry) => entry.id !== member.id);
    const hasPaidExpenses = activeEvent.expenses.some((expense) => expense.payerId === member.id);
    if (hasPaidExpenses && !replacement) { setMessage(copy.cannotRemoveLastPayer); return; }
    if (hasPaidExpenses && replacement && !window.confirm(`${copy.reassignConfirm} ${replacement.name}?`)) return;
    updateActive((item) => ({
      ...item,
      members: item.members.filter((entry) => entry.id !== member.id),
      expenses: item.expenses.map((expense) => expense.payerId === member.id && replacement ? { ...expense, payerId: replacement.id } : expense),
    }));
    if (payerId === member.id) setPayerId(replacement?.id ?? "");
  };
  const deleteEvent = (id) => {
    if (!window.confirm(copy.confirmDelete)) return;
    const remaining = events.filter((event) => event.id !== id);
    setEvents(remaining);
    if (activeId === id) { setActiveId(remaining[0]?.id ?? null); setPayerId(""); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div><div className="mb-2 flex items-center gap-2 text-primary"><HandCoins size={20} /><span className="text-sm font-semibold">{ui.saved}</span></div><h1 className="text-2xl font-bold tracking-tight">{ui.title}</h1><p className="mt-1 max-w-2xl text-sm text-muted-foreground">{ui.intro}</p></div>
        <Button onClick={() => { setCreating((value) => !value); setMessage(""); }}><Plus />{ui.newEvent}</Button>
      </div>

      {creating && <form onSubmit={createEvent} className="flex flex-col gap-2 rounded-xl border bg-card p-4 sm:flex-row"><Input autoFocus value={eventName} onChange={(event) => setEventName(event.target.value)} placeholder={ui.eventName} aria-label={ui.eventName} /><Button type="submit">{ui.create}</Button><Button type="button" variant="ghost" onClick={() => setCreating(false)}><X />{ui.cancel}</Button></form>}
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <section className="rounded-xl border bg-card p-4">
          <h2 className="mb-3 font-semibold">{ui.events}</h2>
          {events.length === 0 ? <p className="text-sm text-muted-foreground">{ui.noEvents}</p> : <div className="space-y-2">{events.map((event) => <div key={event.id} className={`flex items-center gap-1 rounded-lg border ${event.id === activeId ? "border-primary bg-primary/5" : "border-transparent"}`}><button type="button" onClick={() => { setActiveId(event.id); setPayerId(event.members[0]?.id ?? ""); setMessage(""); }} className="min-w-0 flex-1 p-3 text-left"><span className="block truncate text-sm font-medium">{event.name}</span><span className="text-xs text-muted-foreground">{event.members.length} {ui.membersCount} · {event.expenses.length} {ui.expensesCount}</span></button><Button type="button" variant="ghost" size="icon" aria-label={ui.deleteEvent} onClick={() => deleteEvent(event.id)}><Trash2 className="text-muted-foreground" /></Button></div>)}</div>}
        </section>

        {!activeEvent ? <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{ui.noEvents}</div> : <div className="space-y-6">
          <section className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-semibold">{activeEvent.name}</h2><p className="mt-1 text-sm text-muted-foreground">{activeEvent.members.length} {ui.membersCount} · {activeEvent.expenses.length} {ui.expensesCount}</p></div><Button type="button" variant="ghost" size="sm" onClick={() => deleteEvent(activeEvent.id)}><Trash2 />{ui.deleteEvent}</Button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-muted/60 p-4"><p className="text-sm text-muted-foreground">{ui.total}</p><p className="mt-1 text-xl font-bold">{money(total)}</p></div><div className="rounded-lg bg-primary/10 p-4"><p className="text-sm text-muted-foreground">{ui.perPerson}</p><p className="mt-1 text-xl font-bold text-primary">{money(fairShare)} <span className="text-sm font-normal">{ui.each}</span></p></div></div>
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-xl border bg-card p-4 sm:p-5"><div className="mb-4 flex items-center gap-2"><Users size={18} className="text-primary" /><h2 className="font-semibold">{ui.members} ({activeEvent.members.length})</h2></div>
              <form onSubmit={addMember} className="mb-4 flex gap-2"><Input value={memberName} onChange={(event) => setMemberName(event.target.value)} placeholder={ui.memberName} aria-label={ui.memberName} /><Button type="submit" size="sm" aria-label={ui.addMember}><Plus />{ui.addMember}</Button></form>
              <div className="overflow-x-auto"><table className="w-full min-w-[470px] text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="py-2 pr-3 font-medium">{ui.name}</th><th className="py-2 pr-3 text-right font-medium">{ui.paid}</th><th className="py-2 pr-3 text-right font-medium">{ui.share}</th><th className="py-2 pr-3 text-right font-medium">{ui.balance}</th><th className="w-8 py-2" /></tr></thead><tbody className="divide-y">{activeEvent.members.length === 0 ? <tr><td colSpan={5} className="py-4 text-center text-muted-foreground">{ui.noMembers}</td></tr> : activeEvent.members.map((member) => { const balance = totals.balances[member.id] ?? 0; return <tr key={member.id}><td className="py-2.5 pr-3 font-medium">{member.name}</td><td className="py-2.5 pr-3 text-right tabular-nums">{money(totals.paid[member.id] ?? 0)}</td><td className="py-2.5 pr-3 text-right tabular-nums">{money(totals.shares[member.id] ?? 0)}</td><td className={`py-2.5 pr-3 text-right font-medium tabular-nums ${balance > 0 ? "text-emerald-600 dark:text-emerald-400" : balance < 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"}`}>{balance > 0 ? `${ui.receives} ${money(balance)}` : balance < 0 ? `${ui.owes} ${money(-balance)}` : ui.settled}</td><td className="py-2.5 text-right"><button type="button" aria-label={`${ui.remove} ${member.name}`} onClick={() => deleteMember(member)} className="rounded p-1 text-muted-foreground hover:bg-muted"><X size={15} /></button></td></tr>; })}</tbody></table></div>
            </section>

            <section className="rounded-xl border bg-card p-4 sm:p-5"><div className="mb-4 flex items-center gap-2"><Receipt size={18} className="text-primary" /><h2 className="font-semibold">{ui.expenses}</h2></div>
              <form onSubmit={addExpense} className="mb-4 grid gap-2 sm:grid-cols-2"><Input value={expenseName} onChange={(event) => setExpenseName(event.target.value)} placeholder={ui.expenseName} aria-label={ui.expenseName} /><Input type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={ui.amount} aria-label={ui.amount} /><select value={payerId} onChange={(event) => setPayerId(event.target.value)} disabled={!activeEvent.members.length} required aria-label={ui.payer} className="h-8 min-w-0 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><option value="">{ui.choosePayer}</option>{activeEvent.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select><Button type="submit" disabled={!activeEvent.members.length}><Plus />{ui.addExpense}</Button></form>
              <div className="overflow-x-auto"><table className="w-full min-w-[400px] text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="py-2 pr-3 font-medium">{ui.expenseName}</th><th className="py-2 pr-3 font-medium">{ui.payer}</th><th className="py-2 pr-3 text-right font-medium">{ui.amount}</th><th className="w-8 py-2" /></tr></thead><tbody className="divide-y">{activeEvent.expenses.length === 0 ? <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">{ui.noExpenses}</td></tr> : activeEvent.expenses.map((expense) => { const payer = activeEvent.members.find((member) => member.id === expense.payerId); return <tr key={expense.id}><td className="py-2.5 pr-3">{expense.description}</td><td className="py-2.5 pr-3">{payer?.name ?? ui.emptyPayer}</td><td className="py-2.5 pr-3 text-right font-medium tabular-nums">{money(expense.amount)}</td><td className="py-2.5 text-right"><button type="button" aria-label={`${ui.remove} ${expense.description}`} onClick={() => updateActive((item) => ({ ...item, expenses: item.expenses.filter((entry) => entry.id !== expense.id) }))} className="rounded p-1 text-muted-foreground hover:bg-muted"><X size={15} /></button></td></tr>; })}</tbody></table></div>
            </section>
          </div>

          {activeEvent.members.length > 0 && <section className="rounded-xl border bg-card p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><ArrowRight size={18} className="text-primary" /><h2 className="font-semibold">{ui.settlements}</h2></div>{totals.transfers.length ? <ul className="divide-y">{totals.transfers.map((transfer, index) => { const from = activeEvent.members.find((member) => member.id === transfer.from); const to = activeEvent.members.find((member) => member.id === transfer.to); return <li key={`${transfer.from}-${transfer.to}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span><strong>{from?.name}</strong> {ui.debtorPays} <strong>{money(transfer.amount)}</strong> {ui.creditor} <strong>{to?.name}</strong></span></li>; })}</ul> : <p className="text-sm text-muted-foreground">{ui.noSettlements}</p>}</section>}
        </div>}
      </div>
    </div>
  );
}
