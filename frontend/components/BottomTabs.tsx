"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const baseTabs = [
  { href: "/polls", label: "Polls" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/profile", label: "Profile" }
];

export default function BottomTabs({ isAdmin }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const tabs = isAdmin ? [...baseTabs, { href: "/resolve", label: "Resolve" }] : baseTabs;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-ink/80 backdrop-blur border-t border-stone/60">
      <div className="mx-auto max-w-xl flex items-center justify-around py-3">
        {tabs.map((tab) => {
          const active = pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={clsx("text-sm", active ? "tab-active" : "tab-inactive")}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
