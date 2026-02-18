"use client";

import { useEffect, useMemo, useState } from "react";
import { backendFetch } from "@/lib/api";
import CreateEventModal from "@/components/CreateEventModal";

interface EventItem {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  yes_percent: number;
  no_percent: number;
  yes_total: number;
  no_total: number;
  user_has_bet: boolean;
}

export default function PollsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [betAmounts, setBetAmounts] = useState<Record<string, string>>({});
  const fetchEvents = () =>
    backendFetch<EventItem[]>("/events")
      .then(setEvents)
      .catch((err) => setError(err.message));

  useEffect(() => {
    fetchEvents();
  }, []);

  const visibleEvents = useMemo(() => events.filter((e) => e.status !== "resolved"), [events]);
  const myBets = useMemo(() => visibleEvents.filter((e) => e.user_has_bet), [visibleEvents]);
  const others = useMemo(() => visibleEvents.filter((e) => !e.user_has_bet), [visibleEvents]);

  const placeBet = async (eventId: string, side: "yes" | "no") => {
    const amountStr = betAmounts[eventId];
    const amount = Number(amountStr);
    if (!amountStr || Number.isNaN(amount) || amount <= 0) {
      setError("Enter a bet amount");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await backendFetch(`/events/${eventId}/bets`, {
        method: "POST",
        body: JSON.stringify({ side, amount })
      });
      fetchEvents();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderEvent = (event: EventItem) => (
    <div key={event.id} className="card space-y-3">
      <div>
        <h3 className="text-lg font-semibold">{event.title}</h3>
        {event.description ? <p className="text-fog text-sm">{event.description}</p> : null}
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-cyan">Yes {event.yes_percent}%</span>
        <span className="text-rose">No {event.no_percent}%</span>
      </div>
      <div className="flex gap-2">
        <input
          type="number"
          min={1}
          value={betAmounts[event.id] ?? ""}
          onChange={(e) =>
            setBetAmounts((prev) => ({ ...prev, [event.id]: e.target.value }))
          }
          placeholder="Amount"
          className="flex-1 rounded-lg bg-stone/60 px-3 py-2 text-sm"
        />
        <button
          className="px-4 py-2 rounded-lg bg-cyan text-ink text-sm font-semibold"
          onClick={() => placeBet(event.id, "yes")}
          disabled={loading || event.status !== "open"}
        >
          Yes
        </button>
        <button
          className="px-4 py-2 rounded-lg bg-rose text-white text-sm font-semibold"
          onClick={() => placeBet(event.id, "no")}
          disabled={loading || event.status !== "open"}
        >
          No
        </button>
      </div>
      {event.status !== "open" ? (
        <div className="text-xs text-fog">Betting closed</div>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-end">
        <CreateEventModal onCreated={fetchEvents} />
      </div>
      {error ? <div className="text-xs text-rose">{error}</div> : null}

      {myBets.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm uppercase tracking-widest text-fog">My Bets</h2>
          {myBets.map(renderEvent)}
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-sm uppercase tracking-widest text-fog">All Polls</h2>
        {others.length === 0 ? <div className="text-fog text-sm">No polls yet.</div> : null}
        {others.map(renderEvent)}
      </section>
    </div>
  );
}
