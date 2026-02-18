"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { backendFetch } from "@/lib/api";

interface LeaderboardEntry {
  discord_user_id: string;
  discord_username: string;
  discord_avatar_url?: string | null;
  coins: number;
}

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    backendFetch<LeaderboardEntry[]>("/leaderboard").then(setEntries).catch(() => setEntries([]));
  }, []);

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Leaderboard</h2>
      <div className="space-y-2">
        {entries.map((entry, index) => (
          <div key={entry.discord_user_id} className="card flex items-center justify-between">
            <div className="flex items-center gap-3">
              {entry.discord_avatar_url ? (
                <Image
                  src={entry.discord_avatar_url}
                  alt={entry.discord_username}
                  width={36}
                  height={36}
                  className="rounded-full"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-stone/60" />
              )}
              <div>
                <div className="text-sm text-fog">#{index + 1}</div>
                <div className="font-semibold">{entry.discord_username}</div>
              </div>
            </div>
            <div className="text-sm text-fog">{entry.coins.toLocaleString()} coins</div>
          </div>
        ))}
      </div>
    </div>
  );
}
