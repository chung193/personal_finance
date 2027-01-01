import { HandCoins, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ui } from "./labels";
import MembersPanel from "./MembersPanel";
import ExpensesPanel from "./ExpensesPanel";
import Settlements from "./Settlements";
import EventList from "./EventList";
import { useSplitExpenses } from "./useSplitExpenses";
export default function SplitExpensesPage() {
  const {
    eventList,
    members,
    expenses,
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
  } = useSplitExpenses();
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="mb-2 flex items-center gap-2 text-primary">
            <HandCoins size={20} />
            <span className="text-sm font-semibold">{ui.saved}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{ui.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{ui.intro}</p>
        </div>
        <Button
          onClick={() => {
            setCreating((value) => !value);
            setMessage("");
          }}
        >
          <Plus />
          {ui.newEvent}
        </Button>
      </div>

      {creating && (
        <form
          onSubmit={createEvent}
          className="flex flex-col gap-2 rounded-xl border bg-card p-4 sm:flex-row"
        >
          <Input
            autoFocus
            value={eventName}
            onChange={(event) => setEventName(event.target.value)}
            placeholder={ui.eventName}
            aria-label={ui.eventName}
          />
          <Button type="submit">{ui.create}</Button>
          <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
            <X />
            {ui.cancel}
          </Button>
        </form>
      )}
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <EventList {...eventList} />

        {!activeEvent ? (
          <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            {ui.noEvents}
          </div>
        ) : (
          <div className="space-y-6">
            <section className="rounded-xl border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">{activeEvent.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {activeEvent.members.length} {ui.membersCount} · {activeEvent.expenses.length}{" "}
                    {ui.expensesCount}
                  </p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => deleteEvent(activeEvent.id)}>
                  <Trash2 />
                  {ui.deleteEvent}
                </Button>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-muted/60 p-4">
                  <p className="text-sm text-muted-foreground">{ui.total}</p>
                  <p className="money-value mt-1 text-xl">{money(total)}</p>
                </div>
                <div className="rounded-lg bg-primary/10 p-4">
                  <p className="text-sm text-muted-foreground">{ui.perPerson}</p>
                  <p className="money-value mt-1 text-xl">
                    {money(fairShare)} <span className="text-sm font-normal text-foreground">{ui.each}</span>
                  </p>
                </div>
              </div>
            </section>

            <div className="grid gap-6 xl:grid-cols-2">
              <MembersPanel activeEvent={activeEvent} totals={totals} money={money} {...members} />
              <ExpensesPanel activeEvent={activeEvent} money={money} {...expenses} />
            </div>

            <Settlements activeEvent={activeEvent} totals={totals} money={money} />
          </div>
        )}
      </div>
    </div>
  );
}
