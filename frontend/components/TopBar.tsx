import Link from "next/link";

export default function TopBar({ coins }: { coins?: number }) {
  return (
    <div className="flex items-center justify-between px-4 py-4">
      <Link href="/polls" className="text-lg font-semibold tracking-tight">
        <span className="text-sun">Slambana</span>
        <span className="text-violet">Market</span>
      </Link>
      {typeof coins === "number" ? (
        <div className="text-sm text-fog">
          Coins: <span className="text-white font-semibold">{coins.toLocaleString()}</span>
        </div>
      ) : null}
    </div>
  );
}
