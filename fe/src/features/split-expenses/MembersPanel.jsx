import { ui } from "./labels";
import { Users, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export default function MembersPanel({
  activeEvent,
  totals,
  money,
  memberName,
  setMemberName,
  addMember,
  deleteMember,
}) {
  return (
    <section className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <Users size={18} className="text-primary" />
        <h2 className="font-semibold">
          {ui.members} ({activeEvent.members.length})
        </h2>
      </div>
      <form onSubmit={addMember} className="mb-4 flex gap-2">
        <Input
          value={memberName}
          onChange={(event) => setMemberName(event.target.value)}
          placeholder={ui.memberName}
          aria-label={ui.memberName}
        />
        <Button type="submit" size="sm" aria-label={ui.addMember}>
          <Plus />
          {ui.addMember}
        </Button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[470px] text-sm">
          <thead className="border-b text-left text-xs text-muted-foreground">
            <tr>
              <th className="py-2 pr-3 font-medium">{ui.name}</th>
              <th className="py-2 pr-3 text-right font-medium">{ui.paid}</th>
              <th className="py-2 pr-3 text-right font-medium">{ui.share}</th>
              <th className="py-2 pr-3 text-right font-medium">{ui.balance}</th>
              <th className="w-8 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {activeEvent.members.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-4 text-center text-muted-foreground">
                  {ui.noMembers}
                </td>
              </tr>
            ) : (
              activeEvent.members.map((member) => {
                const balance = totals.balances[member.id] ?? 0;
                return (
                  <tr key={member.id}>
                    <td className="py-2.5 pr-3 font-medium">{member.name}</td>
                    <td className="money-value py-2.5 pr-3 text-right">
                      {money(totals.paid[member.id] ?? 0)}
                    </td>
                    <td className="money-value py-2.5 pr-3 text-right">
                      {money(totals.shares[member.id] ?? 0)}
                    </td>
                    <td
                      className={`py-2.5 pr-3 text-right ${balance > 0 ? "money-income" : balance < 0 ? "money-expense" : "text-muted-foreground"}`}
                    >
                      {balance > 0
                        ? `${ui.receives} ${money(balance)}`
                        : balance < 0
                          ? `${ui.owes} ${money(-balance)}`
                          : ui.settled}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        aria-label={`${ui.remove} ${member.name}`}
                        onClick={() => deleteMember(member)}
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
