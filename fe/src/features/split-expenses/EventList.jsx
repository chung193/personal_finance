import { ui } from "./labels";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function EventList({ events, activeId, selectEvent, deleteEvent }) {
  return (
    <section className="rounded-xl border bg-card p-4">
      <h2 className="mb-3 font-semibold">{ui.events}</h2>
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">{ui.noEvents}</p>
      ) : (
        <div className="space-y-2">
          {events.map((event) => (
            <div
              key={event.id}
              className={`flex items-center gap-1 rounded-lg border ${event.id === activeId ? "border-primary bg-primary/5" : "border-transparent"}`}
            >
              <button
                type="button"
                onClick={() => selectEvent(event)}
                className="min-w-0 flex-1 p-3 text-left"
              >
                <span className="block truncate text-sm font-medium">{event.name}</span>
                <span className="text-xs text-muted-foreground">
                  {event.members.length} {ui.membersCount} · {event.expenses.length} {ui.expensesCount}
                </span>
              </button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={ui.deleteEvent}
                onClick={() => deleteEvent(event.id)}
              >
                <Trash2 className="text-muted-foreground" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
