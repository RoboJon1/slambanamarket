"use client";

import { useEffect, useMemo, useState, MouseEventHandler, MouseEvent } from "react";
import Image from "next/image";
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

interface BetUser {
  id: string;
  discord_user_id: string;
  discord_username: string;
  discord_avatar_url?: string | null;
}

interface EventBet {
  id: string;
  event_id: string;
  side: "yes" | "no";
  amount: number;
  created_at: string;
  user: BetUser;
}

export default function PollsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [betAmounts, setBetAmounts] = useState<Record<string, string>>({});
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [betsByEventId, setBetsByEventId] = useState<Record<string, EventBet[]>>({});
  const [betsLoading, setBetsLoading] = useState<Record<string, boolean>>({});
  const [betsError, setBetsError] = useState<Record<string, string>>({});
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

  const loadBets = async (eventId: string) => {
    if (betsByEventId[eventId] || betsLoading[eventId]) {
      return;
    }
    setBetsLoading((prev) => ({ ...prev, [eventId]: true }));
    setBetsError((prev) => ({ ...prev, [eventId]: "" }));
    try {
      const bets = await backendFetch<EventBet[]>(`/events/${eventId}/bets`);
      setBetsByEventId((prev) => ({ ...prev, [eventId]: bets }));
    } catch (err: any) {
      setBetsError((prev) => ({ ...prev, [eventId]: err.message || "Failed to load bets" }));
    } finally {
      setBetsLoading((prev) => ({ ...prev, [eventId]: false }));
    }
  };

  const toggleEvent = (eventId: string) => {
    const next = expandedEventId === eventId ? null : eventId;
    setExpandedEventId(next);
    if (next) {
      loadBets(eventId);
    }
  };

  const stopClick: MouseEventHandler = (event) => {
    event.stopPropagation();
  };

  const renderEvent = (event: EventItem) => (
    <div
      key={event.id}
      className="card space-y-3 cursor-pointer"
      onClick={() => toggleEvent(event.id)}
    >
      <div>
        <h3 className="text-lg font-semibold">{event.title}</h3>
        {event.description ? <p className="text-fog text-sm">{event.description}</p> : null}
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-cyan">Yes {event.yes_percent}%</span>
        <span className="text-rose">No {event.no_percent}%</span>
      </div>
      <div className="flex gap-2" onClick={stopClick}>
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
      {expandedEventId === event.id ? (
        <div
          className="space-y-3 rounded-lg border border-stone/40 bg-ink/40 p-3"
          onClick={stopClick}
        >
          <div className="text-xs uppercase tracking-widest text-fog">Bets</div>
          {betsLoading[event.id] ? <div className="text-sm text-fog">Loading bets…</div> : null}
          {betsError[event.id] ? (
            <div className="text-xs text-rose">{betsError[event.id]}</div>
          ) : null}
          {!betsLoading[event.id] && !betsError[event.id] ? (
            <>
              {betsByEventId[event.id]?.length ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {(["yes", "no"] as const).map((side) => {
                    const sideBets = (betsByEventId[event.id] ?? []).filter(
                      (bet) => bet.side === side
                    );
                    return (
                      <div key={side} className="space-y-2">
                        <div
                          className={`text-xs uppercase tracking-widest ${
                            side === "yes" ? "text-cyan" : "text-rose"
                          }`}
                        >
                          {side === "yes" ? "Yes" : "No"}
                        </div>
                        {sideBets.length ? (
                          <div className="space-y-2">
                            {sideBets.map((bet) => (
                              <div
                                key={bet.id}
                                className="flex items-center justify-between rounded-md bg-stone/40 px-3 py-2 text-sm"
                              >
                                <div className="flex items-center gap-2">
                                  {bet.user.discord_avatar_url ? (
                                    <Image
                                      src={bet.user.discord_avatar_url}
                                      alt={bet.user.discord_username}
                                      width={24}
                                      height={24}
                                      className="rounded-full"
                                    />
                                  ) : (
                                    <div className="h-6 w-6 rounded-full bg-stone/60" />
                                  )}
                                  <span>{bet.user.discord_username}</span>
                                </div>
                                <span className="text-fog">{bet.amount} coins</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-fog">No bets on this side yet.</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-sm text-fog">No bets yet.</div>
              )}
            </>
          ) : null}
        </div>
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
