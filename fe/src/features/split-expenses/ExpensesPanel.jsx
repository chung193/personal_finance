import { ui } from "./labels";
import { Receipt, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export default function ExpensesPanel({
  activeEvent,
  money,
  expenseName,
  setExpenseName,
  amount,
  setAmount,
  payerId,
  setPayerId,
  addExpense,
  deleteExpense,
}) {
  return (
    <section className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <Receipt size={18} className="text-primary" />
        <h2 className="font-semibold">{ui.expenses}</h2>
      </div>
      <form onSubmit={addExpense} className="mb-4 grid gap-2 sm:grid-cols-2">
        <Input
          value={expenseName}
          onChange={(event) => setExpenseName(event.target.value)}
          placeholder={ui.expenseName}
          aria-label={ui.expenseName}
        />
        <Input
          type="number"
          min="1"
          step="1"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder={ui.amount}
          aria-label={ui.amount}
        />
        <select
          value={payerId}
          onChange={(event) => setPayerId(event.target.value)}
          disabled={!activeEvent.members.length}
          required
          aria-label={ui.payer}
          className="h-8 min-w-0 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">{ui.choosePayer}</option>
          {activeEvent.members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
        <Button type="submit" disabled={!activeEvent.members.length}>
          <Plus />
          {ui.addExpense}
        </Button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[400px] text-sm">
          <thead className="border-b text-left text-xs text-muted-foreground">
            <tr>
              <th className="py-2 pr-3 font-medium">{ui.expenseName}</th>
              <th className="py-2 pr-3 font-medium">{ui.payer}</th>
              <th className="py-2 pr-3 text-right font-medium">{ui.amount}</th>
              <th className="w-8 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {activeEvent.expenses.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-4 text-center text-muted-foreground">
                  {ui.noExpenses}
                </td>
              </tr>
            ) : (
              activeEvent.expenses.map((expense) => {
                const payer = activeEvent.members.find((member) => member.id === expense.payerId);
                return (
                  <tr key={expense.id}>
                    <td className="py-2.5 pr-3">{expense.description}</td>
                    <td className="py-2.5 pr-3">{payer?.name ?? ui.emptyPayer}</td>
                    <td className="money-expense py-2.5 pr-3 text-right">{money(expense.amount)}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        aria-label={`${ui.remove} ${expense.description}`}
                        onClick={() => deleteExpense(expense.id)}
                        className="rounded p-1 text-muted-foreground hover:bg-muted"
                      >
                        <X size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
