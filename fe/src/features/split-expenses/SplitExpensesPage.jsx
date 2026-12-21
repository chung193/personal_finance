import { useEffect, useMemo, useState } from "react";
import { ArrowRight, HandCoins, Plus, Receipt, Trash2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/providers/languageContext";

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
    title: "Chia tiá»n", intro: "Táº¡o nhÃ³m, thÃªm thÃ nh viÃªn vÃ  ghi láº¡i khoáº£n chi chung. Chá»n ngÆ°á»i Ä‘Ã£ tráº£ Ä‘á»ƒ biáº¿t ai cáº§n tráº£ thÃªm vÃ  ai sáº½ Ä‘Æ°á»£c hoÃ n tiá»n.", newEvent: "Sá»± kiá»‡n má»›i", eventName: "TÃªn sá»± kiá»‡n", create: "Táº¡o sá»± kiá»‡n", cancel: "Há»§y", events: "Sá»± kiá»‡n cá»§a báº¡n", noEvents: "ChÆ°a cÃ³ sá»± kiá»‡n. Táº¡o sá»± kiá»‡n Ä‘áº§u tiÃªn Ä‘á»ƒ báº¯t Ä‘áº§u.", members: "ThÃ nh viÃªn", addMember: "ThÃªm thÃ nh viÃªn", memberName: "TÃªn thÃ nh viÃªn", expenses: "Khoáº£n chi", expenseName: "Ná»™i dung khoáº£n chi", amount: "Sá»‘ tiá»n (VND)", addExpense: "ThÃªm khoáº£n chi", total: "Tá»•ng Ä‘Ã£ chi", perPerson: "Pháº§n chia má»—i ngÆ°á»i", noMembers: "ThÃªm Ã­t nháº¥t má»™t thÃ nh viÃªn trÆ°á»›c khi nháº­p khoáº£n chi.", noExpenses: "ChÆ°a cÃ³ khoáº£n chi nÃ o.", remove: "XÃ³a", deleteEvent: "XÃ³a sá»± kiá»‡n", saved: "ÄÃ£ lÆ°u trÃªn trÃ¬nh duyá»‡t nÃ y", memberExists: "ThÃ nh viÃªn nÃ y Ä‘Ã£ cÃ³ trong sá»± kiá»‡n.", fillEvent: "Vui lÃ²ng nháº­p tÃªn sá»± kiá»‡n.", fillMember: "Vui lÃ²ng nháº­p tÃªn thÃ nh viÃªn.", fillExpense: "Vui lÃ²ng nháº­p ná»™i dung, ngÆ°á»i tráº£ vÃ  sá»‘ tiá»n há»£p lá»‡.", expensesCount: "khoáº£n chi", membersCount: "thÃ nh viÃªn", confirmDelete: "XÃ³a sá»± kiá»‡n vÃ  toÃ n bá»™ khoáº£n chi?", payer: "NgÆ°á»i tráº£", choosePayer: "Chá»n ngÆ°á»i Ä‘Ã£ tráº£", name: "ThÃ nh viÃªn", paid: "ÄÃ£ tráº£", share: "Pháº§n chia", balance: "Sá»‘ dÆ°", owes: "Cáº§n tráº£", receives: "ÄÆ°á»£c nháº­n", settled: "ÄÃ£ cÃ¢n báº±ng", settlements: "Äá» xuáº¥t hoÃ n tiá»n", noSettlements: "Má»i ngÆ°á»i Ä‘Ã£ cÃ¢n báº±ng, khÃ´ng cáº§n hoÃ n tiá»n.", debtorPays: "tráº£", creditor: "cho", emptyPayer: "ChÆ°a xÃ¡c Ä‘á»‹nh", reassignConfirm: "ThÃ nh viÃªn nÃ y Ä‘Ã£ tráº£ má»™t sá»‘ khoáº£n. Chuyá»ƒn cÃ¡c khoáº£n Ä‘Ã³ sang cho", cannotRemoveLastPayer: "HÃ£y xÃ³a cÃ¡c khoáº£n chi cá»§a thÃ nh viÃªn nÃ y trÆ°á»›c khi xÃ³a thÃ nh viÃªn cuá»‘i cÃ¹ng.", each: "má»—i ngÆ°á»i"
  };
  const ui = {
    title: both("Chia tiá»n", "Split expenses"),
    intro: both("Táº¡o nhÃ³m, thÃªm thÃ nh viÃªn vÃ  ghi láº¡i khoáº£n chi chung. Chá»n ngÆ°á»i Ä‘Ã£ tráº£ Ä‘á»ƒ biáº¿t ai cáº§n tráº£ thÃªm vÃ  ai sáº½ Ä‘Æ°á»£c hoÃ n tiá»n.", "Create a group, add members and track shared expenses. Add who paid each expense to see who owes money and who should be reimbursed."),
    newEvent: both("Sá»± kiá»‡n má»›i", "New event"), eventName: both("TÃªn sá»± kiá»‡n", "Event name"), create: both("Táº¡o sá»± kiá»‡n", "Create event"), cancel: both("Há»§y", "Cancel"), events: both("Sá»± kiá»‡n cá»§a báº¡n", "Your events"), noEvents: both("ChÆ°a cÃ³ sá»± kiá»‡n. Táº¡o sá»± kiá»‡n Ä‘áº§u tiÃªn Ä‘á»ƒ báº¯t Ä‘áº§u.", "No events yet. Create one to get started."),
    members: both("ThÃ nh viÃªn", "Members"), addMember: both("ThÃªm thÃ nh viÃªn", "Add member"), memberName: both("TÃªn thÃ nh viÃªn", "Member name"), expenses: both("Khoáº£n chi", "Expenses"), expenseName: both("Ná»™i dung khoáº£n chi", "Expense description"), amount: both("Sá»‘ tiá»n (VND)", "Amount (VND)"), addExpense: both("ThÃªm khoáº£n chi", "Add expense"), total: both("Tá»•ng Ä‘Ã£ chi", "Total spent"), perPerson: both("Pháº§n chia má»—i ngÆ°á»i", "Fair share per person"), noMembers: both("ThÃªm Ã­t nháº¥t má»™t thÃ nh viÃªn trÆ°á»›c khi nháº­p khoáº£n chi.", "Add at least one member before entering expenses."), noExpenses: both("ChÆ°a cÃ³ khoáº£n chi nÃ o.", "No expenses yet."), remove: both("XÃ³a", "Remove"), deleteEvent: both("XÃ³a sá»± kiá»‡n", "Delete event"), saved: both("ÄÃ£ lÆ°u trÃªn trÃ¬nh duyá»‡t nÃ y", "Saved in this browser"),
    expensesCount: both("khoáº£n chi", "expenses"), membersCount: both("thÃ nh viÃªn", "members"), payer: both("NgÆ°á»i tráº£", "Paid by"), choosePayer: both("Chá»n ngÆ°á»i Ä‘Ã£ tráº£", "Choose who paid"), name: both("ThÃ nh viÃªn", "Member"), paid: both("ÄÃ£ tráº£", "Paid"), share: both("Pháº§n chia", "Share"), balance: both("Sá»‘ dÆ°", "Balance"), owes: both("Cáº§n tráº£", "Owes"), receives: both("ÄÆ°á»£c nháº­n", "Gets back"), settled: both("ÄÃ£ cÃ¢n báº±ng", "Settled"), settlements: both("Äá» xuáº¥t hoÃ n tiá»n", "Suggested repayments"), noSettlements: both("Má»i ngÆ°á»i Ä‘Ã£ cÃ¢n báº±ng, khÃ´ng cáº§n hoÃ n tiá»n.", "Everyone is settled up."), debtorPays: both("tráº£", "pays"), creditor: both("cho", "to"), emptyPayer: both("ChÆ°a xÃ¡c Ä‘á»‹nh", "Unknown"), each: both("má»—i ngÆ°á»i", "each")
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
          {events.length === 0 ? <p className="text-sm text-muted-foreground">{ui.noEvents}</p> : <div className="space-y-2">{events.map((event) => <div key={event.id} className={`flex items-center gap-1 rounded-lg border ${event.id === activeId ? "border-primary bg-primary/5" : "border-transparent"}`}><button type="button" onClick={() => { setActiveId(event.id); setPayerId(event.members[0]?.id ?? ""); setMessage(""); }} className="min-w-0 flex-1 p-3 text-left"><span className="block truncate text-sm font-medium">{event.name}</span><span className="text-xs text-muted-foreground">{event.members.length} {ui.membersCount} Â· {event.expenses.length} {ui.expensesCount}</span></button><Button type="button" variant="ghost" size="icon" aria-label={ui.deleteEvent} onClick={() => deleteEvent(event.id)}><Trash2 className="text-muted-foreground" /></Button></div>)}</div>}
        </section>

        {!activeEvent ? <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{ui.noEvents}</div> : <div className="space-y-6">
          <section className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-semibold">{activeEvent.name}</h2><p className="mt-1 text-sm text-muted-foreground">{activeEvent.members.length} {ui.membersCount} Â· {activeEvent.expenses.length} {ui.expensesCount}</p></div><Button type="button" variant="ghost" size="sm" onClick={() => deleteEvent(activeEvent.id)}><Trash2 />{ui.deleteEvent}</Button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-muted/60 p-4"><p className="text-sm text-muted-foreground">{ui.total}</p><p className="money-value mt-1 text-xl">{money(total)}</p></div><div className="rounded-lg bg-primary/10 p-4"><p className="text-sm text-muted-foreground">{ui.perPerson}</p><p className="money-value mt-1 text-xl">{money(fairShare)} <span className="text-sm font-normal text-foreground">{ui.each}</span></p></div></div>
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-xl border bg-card p-4 sm:p-5"><div className="mb-4 flex items-center gap-2"><Users size={18} className="text-primary" /><h2 className="font-semibold">{ui.members} ({activeEvent.members.length})</h2></div>
              <form onSubmit={addMember} className="mb-4 flex gap-2"><Input value={memberName} onChange={(event) => setMemberName(event.target.value)} placeholder={ui.memberName} aria-label={ui.memberName} /><Button type="submit" size="sm" aria-label={ui.addMember}><Plus />{ui.addMember}</Button></form>
              <div className="overflow-x-auto"><table className="w-full min-w-[470px] text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="py-2 pr-3 font-medium">{ui.name}</th><th className="py-2 pr-3 text-right font-medium">{ui.paid}</th><th className="py-2 pr-3 text-right font-medium">{ui.share}</th><th className="py-2 pr-3 text-right font-medium">{ui.balance}</th><th className="w-8 py-2" /></tr></thead><tbody className="divide-y">{activeEvent.members.length === 0 ? <tr><td colSpan={5} className="py-4 text-center text-muted-foreground">{ui.noMembers}</td></tr> : activeEvent.members.map((member) => { const balance = totals.balances[member.id] ?? 0; return <tr key={member.id}><td className="py-2.5 pr-3 font-medium">{member.name}</td><td className="money-value py-2.5 pr-3 text-right">{money(totals.paid[member.id] ?? 0)}</td><td className="money-value py-2.5 pr-3 text-right">{money(totals.shares[member.id] ?? 0)}</td><td className={`py-2.5 pr-3 text-right ${balance > 0 ? "money-income" : balance < 0 ? "money-expense" : "text-muted-foreground"}`}>{balance > 0 ? `${ui.receives} ${money(balance)}` : balance < 0 ? `${ui.owes} ${money(-balance)}` : ui.settled}</td><td className="py-2.5 text-right"><button type="button" aria-label={`${ui.remove} ${member.name}`} onClick={() => deleteMember(member)} className="rounded p-1 text-muted-foreground hover:bg-muted"><X size={15} /></button></td></tr>; })}</tbody></table></div>
            </section>

            <section className="rounded-xl border bg-card p-4 sm:p-5"><div className="mb-4 flex items-center gap-2"><Receipt size={18} className="text-primary" /><h2 className="font-semibold">{ui.expenses}</h2></div>
              <form onSubmit={addExpense} className="mb-4 grid gap-2 sm:grid-cols-2"><Input value={expenseName} onChange={(event) => setExpenseName(event.target.value)} placeholder={ui.expenseName} aria-label={ui.expenseName} /><Input type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={ui.amount} aria-label={ui.amount} /><select value={payerId} onChange={(event) => setPayerId(event.target.value)} disabled={!activeEvent.members.length} required aria-label={ui.payer} className="h-8 min-w-0 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><option value="">{ui.choosePayer}</option>{activeEvent.members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select><Button type="submit" disabled={!activeEvent.members.length}><Plus />{ui.addExpense}</Button></form>
              <div className="overflow-x-auto"><table className="w-full min-w-[400px] text-sm"><thead className="border-b text-left text-xs text-muted-foreground"><tr><th className="py-2 pr-3 font-medium">{ui.expenseName}</th><th className="py-2 pr-3 font-medium">{ui.payer}</th><th className="py-2 pr-3 text-right font-medium">{ui.amount}</th><th className="w-8 py-2" /></tr></thead><tbody className="divide-y">{activeEvent.expenses.length === 0 ? <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">{ui.noExpenses}</td></tr> : activeEvent.expenses.map((expense) => { const payer = activeEvent.members.find((member) => member.id === expense.payerId); return <tr key={expense.id}><td className="py-2.5 pr-3">{expense.description}</td><td className="py-2.5 pr-3">{payer?.name ?? ui.emptyPayer}</td><td className="money-expense py-2.5 pr-3 text-right">{money(expense.amount)}</td><td className="py-2.5 text-right"><button type="button" aria-label={`${ui.remove} ${expense.description}`} onClick={() => updateActive((item) => ({ ...item, expenses: item.expenses.filter((entry) => entry.id !== expense.id) }))} className="rounded p-1 text-muted-foreground hover:bg-muted"><X size={15} /></button></td></tr>; })}</tbody></table></div>
            </section>
          </div>

          {activeEvent.members.length > 0 && <section className="rounded-xl border bg-card p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><ArrowRight size={18} className="text-primary" /><h2 className="font-semibold">{ui.settlements}</h2></div>{totals.transfers.length ? <ul className="divide-y">{totals.transfers.map((transfer, index) => { const from = activeEvent.members.find((member) => member.id === transfer.from); const to = activeEvent.members.find((member) => member.id === transfer.to); return <li key={`${transfer.from}-${transfer.to}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span><strong>{from?.name}</strong> {ui.debtorPays} <strong className="money-value">{money(transfer.amount)}</strong> {ui.creditor} <strong>{to?.name}</strong></span></li>; })}</ul> : <p className="text-sm text-muted-foreground">{ui.noSettlements}</p>}</section>}
        </div>}
      </div>
    </div>
  );
}
