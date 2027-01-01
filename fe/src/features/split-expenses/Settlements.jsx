import { ui } from "./labels";
import { ArrowRight } from "lucide-react";
export default function Settlements({ activeEvent, totals, money }) {
  return (
    activeEvent.members.length > 0 && (
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <ArrowRight size={18} className="text-primary" />
          <h2 className="font-semibold">{ui.settlements}</h2>
        </div>
        {totals.transfers.length ? (
          <ul className="divide-y">
            {totals.transfers.map((transfer, index) => {
              const from = activeEvent.members.find((member) => member.id === transfer.from);
              const to = activeEvent.members.find((member) => member.id === transfer.to);
              return (
                <li
                  key={`${transfer.from}-${transfer.to}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <span>
                    <strong>{from?.name}</strong> {ui.debtorPays}{" "}
                    <strong className="money-value">{money(transfer.amount)}</strong> {ui.creditor}{" "}
                    <strong>{to?.name}</strong>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{ui.noSettlements}</p>
        )}
      </section>
    )
  );
}
