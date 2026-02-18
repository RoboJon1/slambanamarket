"use client";

import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { backendFetch } from "@/lib/api";

interface Bet {
  id: string;
  event_id: string;
  side: string;
  amount: number;
  created_at: string;
}

interface ProfileResponse {
  user: {
    discord_username: string;
    discord_avatar_url?: string | null;
    coins: number;
  };
  bets: Bet[];
}

export default function ProfilePage() {
  const { data: session } = useSession();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);

  useEffect(() => {
    backendFetch<ProfileResponse>("/profile/bets")
      .then(setProfile)
      .catch(() => setProfile(null));
  }, []);

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="text-sm text-fog">Logged in as</div>
        <div className="text-lg font-semibold">{session?.user?.name ?? ""}</div>
        <div className="text-sm text-fog mt-2">
          Coins: <span className="text-white font-semibold">{profile?.user.coins ?? 0}</span>
        </div>
        <button
          className="mt-4 w-full py-2 rounded-lg border border-stone/60 text-fog"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          Logout
        </button>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm uppercase tracking-widest text-fog">Bet History</h2>
        {profile?.bets.length ? (
          profile.bets.map((bet) => (
            <div key={bet.id} className="card text-sm">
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
    </div>
  );
}
