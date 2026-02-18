"use client";

import { useState } from "react";
import { backendFetch } from "@/lib/api";

export default function CreateEventModal({
  onCreated
}: {
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [closeAt, setCloseAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitEvent = async () => {
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await backendFetch("/events", {
        method: "POST",
        body: JSON.stringify({
          title,
          description: description || null,
          close_at: closeAt ? new Date(closeAt).toISOString() : null
        })
      });
      setTitle("");
      setDescription("");
      setCloseAt("");
      setOpen(false);
      onCreated();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        className="px-3 py-2 rounded-xl bg-lime text-ink text-sm font-semibold"
        onClick={() => setOpen(true)}
      >
        Create Event
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60">
      <div className="card w-full max-w-md space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Create Event</h2>
          <button className="text-fog" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        <input
          className="w-full rounded-lg bg-stone/60 px-3 py-2 text-sm"
          placeholder="Event title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="w-full rounded-lg bg-stone/60 px-3 py-2 text-sm"
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          type="datetime-local"
          className="w-full rounded-lg bg-stone/60 px-3 py-2 text-sm"
          value={closeAt}
          onChange={(e) => setCloseAt(e.target.value)}
        />
        <button
          className="w-full py-2 rounded-lg bg-lime text-ink font-semibold"
          onClick={submitEvent}
          disabled={loading}
        >
          Create
        </button>
        {error ? <div className="text-xs text-rose">{error}</div> : null}
      </div>
    </div>
  );
}
