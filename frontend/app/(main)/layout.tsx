"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import TopBar from "@/components/TopBar";
import BottomTabs from "@/components/BottomTabs";
import { backendFetch } from "@/lib/api";

interface MeResponse {
  coins: number;
  is_admin: boolean;
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    if (status === "authenticated") {
      backendFetch<MeResponse>("/me")
        .then(setMe)
        .catch(() => setMe(null));
    }
  }, [status, router]);

  return (
    <div className="min-h-screen pb-20">
      <TopBar coins={me?.coins} />
      <main className="mx-auto max-w-xl px-4 pb-10">{children}</main>
      <BottomTabs isAdmin={me?.is_admin} />
    </div>
  );
}
