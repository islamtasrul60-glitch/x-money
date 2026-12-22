import { useState } from "react";
import { trpc } from "@/_core/trpc";
import { Shell, StatusPill } from "@/components/Shell";
import { inr, usdt, shortDate } from "@/lib/money";
import { ReceiptText } from "lucide-react";

export default function Orders() {
  const overview = trpc.wallet.overview.useQuery();
  const [tab, setTab] = useState<"all" | "buy" | "sell">("all");
  const buys = overview.data?.buys ?? [];
  const sells = overview.data?.sells ?? [];
  const rows = [
    ...buys.map((b) => ({ ...b, kind: "buy" as const })),
    ...sells.map((s) => ({ ...s, kind: "sell" as const })),
  ]
    .filter((r) => tab === "all" || r.kind === tab)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <Shell title="Orders" back="/" hideNav>
      <div className="space-y-3 px-4 pb-10 pt-1">
        <div className="flex gap-2 rounded-2xl bg-muted p-1">
          {(["all", "buy", "sell"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 rounded-xl py-2 text-[13px] font-bold capitalize ${tab === t ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
            >
              {t === "all" ? "All" : t === "buy" ? "Buy" : "Sell"}
            </button>
          ))}
        </div>

        {overview.isLoading && <p className="py-8 text-center text-[13px] text-muted-foreground">Loading…</p>}
        {!overview.isLoading && rows.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card/60 px-5 py-10 text-center">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary"><ReceiptText className="h-5 w-5" /></div>
            <p className="text-[15px] font-bold">No {tab === "all" ? "orders" : tab + " orders"} yet</p>
            <p className="text-[12px] text-muted-foreground">Your buy and sell requests will show up here with their status.</p>
          </div>
        )}
        {rows.map((r) => (
          <div key={r.id} className="card-soft space-y-1.5 px-4 py-3">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-extrabold">
                {r.kind === "buy" ? "Buy" : "Sell"} · {usdt(r.usdtCents)} USDT
              </p>
              <StatusPill status={r.status} />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">{shortDate(r.createdAt)}</p>
              <p className={`num text-[14px] font-black ${r.kind === "sell" ? "text-orange-600" : ""}`}>{inr(r.inrPaise)}</p>
            </div>
            {r.kind === "buy" && (
              <p className="truncate text-[11px] text-muted-foreground">Tx: {r.txHash}</p>
            )}
          </div>
        ))}
      </div>
    </Shell>
  );
}
