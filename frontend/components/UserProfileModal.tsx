"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { backendFetch } from "@/lib/api";

interface BetOut {
  id: string;
  event_id: string;
  side: string;
  amount: number;
  created_at: string;
}

interface ProfilePublicResponse {
  user: {
    id: string;
    discord_user_id: string;
    discord_username: string;
    discord_avatar_url?: string | null;
    coins: number;
  };
  bets: BetOut[];
}

export default function UserProfileModal({
  userId,
  open,
  onClose
}: {
  userId: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const [profile, setProfile] = useState<ProfilePublicResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !userId) {
      return;
    }
    setLoading(true);
    setError(null);
    backendFetch<ProfilePublicResponse>(`/users/${userId}/profile`)
      .then(setProfile)
      .catch((err) => setError(err.message || "Failed to load profile"))
      .finally(() => setLoading(false));
  }, [open, userId]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60">
      <div className="card w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Profile</h2>
          <button className="text-fog" onClick={onClose}>
            Close
          </button>
        </div>

        {loading ? <div className="text-sm text-fog">Loading profile…</div> : null}
        {error ? <div className="text-xs text-rose">{error}</div> : null}

        {!loading && !error && profile ? (
          <>
            <div className="flex items-center gap-3">
              {profile.user.discord_avatar_url ? (
                <Image
                  src={profile.user.discord_avatar_url}
                  alt={profile.user.discord_username}
                  width={48}
                  height={48}
                  className="rounded-full"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-stone/60" />
              )}
              <div>
                <div className="text-sm text-fog">User</div>
                <div className="text-lg font-semibold">{profile.user.discord_username}</div>
                <div className="text-sm text-fog mt-1">
                  Coins: <span className="text-white font-semibold">{profile.user.coins}</span>
                </div>
              </div>
            </div>

            <section className="space-y-2">
              <h3 className="text-sm uppercase tracking-widest text-fog">Bet History</h3>
              {profile.bets.length ? (
                profile.bets.map((bet) => (
                  <div key={bet.id} className="rounded-lg border border-stone/40 p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span>Event {bet.event_id}</span>
                      <span className="text-fog">{new Date(bet.created_at).toLocaleString()}</span>
                    </div>
                    <div className="mt-2 text-fog">
                      {bet.side.toUpperCase()} · {bet.amount} coins
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-fog">No bets yet.</div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </div>
  );
}
