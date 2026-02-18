"use client";

import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function LoginPage() {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/polls");
    }
  }, [status, router]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card max-w-md w-full text-center">
        <h1 className="text-2xl font-semibold mb-2">
          <span className="text-sun">Slambana</span>
          <span className="text-violet">Market</span>
        </h1>
        <p className="text-fog mb-6">Log in with Discord to start betting with coins.</p>
        <button
          className="w-full py-3 rounded-xl bg-cyan text-ink font-semibold"
          onClick={() => signIn("discord")}
        >
          Authenticate with Discord
        </button>
        <p className="text-xs text-fog mt-4">
          Virtual coins only. For entertainment purposes.
        </p>
      </div>
    </div>
  );
}
