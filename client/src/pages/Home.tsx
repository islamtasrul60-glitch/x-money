import { Link } from "wouter";
import { ArrowDownToLine, ArrowUpFromLine, PlusCircle, Activity, Headphones, TrendingUp, Wallet, Snowflake } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { useAuth } from "@/_core/useAuth";
import { Shell, StatusPill } from "@/components/Shell";
import { inr, usdt, shortDate } from "@/lib/money";

export default function Home() {
  const { user } = useAuth();
  const overview = trpc.wallet.overview.useQuery();
  const data = overview.data;
  const p = data?.profile;
  const last = [...(data?.buys ?? []), ...(data?.sells ?? [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  if (overview.isLoading) {
    return (
      <Shell hideNav>
        <div className="space-y-3 p-4">
          <div className="h-36 animate-pulse rounded-3xl bg-muted" />
          <div className="h-20 animate-pulse rounded-2xl bg-muted" />
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        </div>
      </Shell>
    );
  }
  if (overview.isError) {
    return (
      <Shell hideNav>
        <div className="p-6 text-center">
          <p className="text-[15px] font-bold">Could not load your wallet</p>
          <p className="mt-1 text-[13px] text-muted-foreground">{overview.error.message}</p>
          <button onClick={() => overview.refetch()} className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-[13px] font-bold text-primary-foreground">Try again</button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="space-y-4 px-4 pt-1">
        {/* Header */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2.5">
            <div className="brand-gradient grid h-10 w-10 place-items-center rounded-full text-[15px] font-black text-white">
              {(user?.name || user?.email || "K").charAt(0).toUpperCase()}
            </div>
            <div className="leading-tight">
              <p className="text-[15px] font-extrabold">Hello, {(user?.name || "Trader").split(" ")[0]}</p>
              <p className="num text-[12px] text-muted-foreground">UID: {p?.uid}</p>
            </div>
          </div>
          <span className="pill bg-primary/10 text-primary">
            <TrendingUp className="h-3.5 w-3.5" /> Rate ₹{data?.settings.rate ?? 109}
          </span>
        </div>

        {/* Balance card */}
        <section className="brand-gradient brand-glow relative overflow-hidden rounded-3xl p-5 text-white">
          <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-36 w-36 rounded-full bg-white/5" />
          <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-white/70">
            <Wallet className="h-3.5 w-3.5" /> My Balance
          </p>
          <p className="num mt-1.5 text-[36px] font-black leading-none">{inr(p?.balanceCents ?? 0)}</p>
          <div className="mt-4 flex items-center gap-2">
            <span className="pill bg-white/15 text-white">
              <Snowflake className="h-3 w-3" /> Frozen: {inr(p?.frozenCents ?? 0)}
            </span>
            <span className="pill bg-white/15 text-white">
              Sell: {p?.sellOn ? "ON" : "OFF"}
            </span>
          </div>
        </section>

        {/* Quick actions */}
        <section className="grid grid-cols-4 gap-2.5">
          <Link to="/buy" className="card-soft flex flex-col items-center gap-1.5 py-3 text-[12px] font-bold">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/12 text-primary"><ArrowDownToLine className="h-5 w-5" /></span>
            Buy
          </Link>
          <Link to="/sell" className="card-soft flex flex-col items-center gap-1.5 py-3 text-[12px] font-bold">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-500/12 text-emerald-700"><ArrowUpFromLine className="h-5 w-5" /></span>
            Sell
          </Link>
          <Link to="/sell#upi" className="card-soft flex flex-col items-center gap-1.5 py-3 text-[12px] font-bold">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-amber-500/15 text-amber-700"><PlusCircle className="h-5 w-5" /></span>
            +UPI
          </Link>
          <Link to="/orders" className="card-soft flex flex-col items-center gap-1.5 py-3 text-[12px] font-bold">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-sky-500/12 text-sky-700"><Activity className="h-5 w-5" /></span>
            Orders
          </Link>
        </section>

        {/* Buy orders banner */}
        <section className="rounded-3xl bg-[#171238] p-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-semibold text-white/60">Buy orders with USDT</p>
              <p className="num mt-1 text-[26px] font-black leading-none">1 USDT = ₹{data?.settings.rate ?? 109}</p>
              <p className="mt-1.5 text-[12px] text-white/50">Minimum buy 50 USDT · BEP20 / BNB Chain</p>
            </div>
            <Link to="/buy" className="brand-gradient rounded-xl px-4 py-2.5 text-[13px] font-bold text-white">Buy now</Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white/8 p-3">
              <p className="text-[11px] text-white/50">Today's Buy</p>
              <p className="num mt-0.5 text-[19px] font-extrabold">{data?.todayBuyCount ?? 0}</p>
            </div>
            <div className="rounded-2xl bg-white/8 p-3">
              <p className="text-[11px] text-white/50">Success Orders (month)</p>
              <p className="num mt-0.5 text-[19px] font-extrabold">{data?.monthSuccessCount ?? 0}</p>
            </div>
          </div>
        </section>

        {/* Recent activity */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-extrabold">Recent activity</h2>
            <Link to="/orders" className="text-[12px] font-bold text-primary">See all</Link>
          </div>
          {last.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card/60 px-5 py-7 text-center">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary"><Activity className="h-5 w-5" /></div>
              <p className="text-[14px] font-bold">No orders yet</p>
              <p className="text-[12px] text-muted-foreground">Your USDT buy and sell requests will appear here.</p>
              <Link to="/buy" className="mt-1 rounded-xl bg-primary px-4 py-2 text-[12px] font-bold text-primary-foreground">Start with a Buy</Link>
            </div>
          ) : (
            last.map((o) => (
              <div key={o.id} className="card-soft flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-[13px] font-bold">{"txHash" in o ? "Buy" : "Sell"} · {usdt(o.usdtCents)} USDT</p>
                  <p className="text-[11px] text-muted-foreground">{shortDate(o.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className={`num text-[13px] font-extrabold ${"txHash" in o ? "text-foreground" : "text-orange-600"}`}>{inr(o.inrPaise)}</p>
                  <StatusPill status={o.status} />
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      {/* floating support */}
      <a
        href="https://t.me/kkmoneysupport"
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-24 right-[max(16px,calc((100vw-440px)/2+16px))] z-30 flex items-center gap-2 rounded-full bg-[#171238] px-4 py-3 text-[12px] font-bold text-white shadow-lg"
      >
        <Headphones className="h-4 w-4" /> Service
      </a>
    </Shell>
  );
}
