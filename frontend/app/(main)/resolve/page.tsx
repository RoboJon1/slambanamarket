"use client";

import { useEffect, useMemo, useState } from "react";
import { backendFetch } from "@/lib/api";

interface EventItem {
  id: string;
  title: string;
  status: string;
}

export default function ResolvePage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [resultByEvent, setResultByEvent] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = () =>
    backendFetch<EventItem[]>("/events")
      .then(setEvents)
      .catch((err) => setError(err.message));

  useEffect(() => {
    fetchEvents();
  }, []);

  const ordered = useMemo(() => {
    const active = events.filter((e) => e.status !== "resolved");
    const closed = active.filter((e) => e.status === "closed");
    const others = active.filter((e) => e.status !== "closed");
    return [...closed, ...others];
  }, [events]);

  const resolveEvent = async (eventId: string) => {
    const result = resultByEvent[eventId];
    if (!result) {
      setError("Select a result");
      return;
    }
    setError(null);
    try {
      await backendFetch(`/events/${eventId}/resolve`, {
        method: "POST",
        body: JSON.stringify({ result })
      });
      fetchEvents();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const closeEvent = async (eventId: string) => {
    setError(null);
    try {
      await backendFetch(`/events/${eventId}/close`, { method: "POST" });
      setEvents((prev) =>
        prev.map((event) =>
          event.id === eventId ? { ...event, status: "closed" } : event
        )
      );
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Resolve Events</h2>
      {error ? <div className="text-xs text-rose">{error}</div> : null}
      {ordered.map((event) => (
        <div key={event.id} className="card space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">{event.title}</div>
              <div className="text-xs text-fog">Status: {event.status}</div>
            </div>
            {event.status === "open" ? (
              <button
                className="px-3 py-1 rounded-lg border border-stone/60 text-fog text-xs"
                onClick={() => closeEvent(event.id)}
              >
                Close
              </button>
            ) : null}
          </div>
          <div className="flex gap-2">
            {["yes", "no", "invalid"].map((opt) => (
              <button
                key={opt}
                className={`px-3 py-1 rounded-lg text-sm border ${
                  resultByEvent[event.id] === opt
                    ? "border-cyan text-white"
                    : "border-stone/60 text-fog"
                }`}
                onClick={() =>
                  setResultByEvent((prev) => ({ ...prev, [event.id]: opt }))
                }
              >
                {opt.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            className="w-full py-2 rounded-lg bg-lime text-ink font-semibold"
            onClick={() => resolveEvent(event.id)}
            disabled={event.status !== "closed"}
          >
            Resolve + Payout
          </button>
        </div>
      ))}
    </div>
  );
}
