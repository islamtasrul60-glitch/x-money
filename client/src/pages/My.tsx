import { useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/_core/trpc";
import { useAuth } from "@/_core/useAuth";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { inr } from "@/lib/money";
import { Download, LogOut, ShieldCheck, Smartphone, UserRound } from "lucide-react";

export default function My() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const overview = trpc.wallet.overview.useQuery();
  const p = overview.data?.profile;
  const [installMsg, setInstallMsg] = useState<string | null>(null);

  async function onLogout() {
    await logout();
    navigate("/login");
  }

  function onDownload() {
    // Web download: installable PWA / Add to Home Screen instructions.
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
    if (isStandalone) {
      setInstallMsg("X MONEY is already installed on this device.");
      return;
    }
    setInstallMsg(
      "To install X MONEY: open your browser menu and choose 'Add to Home Screen' (Android Chrome) or Share → 'Add to Home Screen' (iPhone Safari). The app then opens like a native app.",
    );
  }

  return (
    <Shell title="My" back="/" hideNav>
      <div className="space-y-4 px-4 pb-10 pt-1">
        <section className="card-soft flex items-center gap-3 p-4">
          <div className="brand-gradient grid h-12 w-12 place-items-center rounded-full text-[18px] font-black text-white">
            {(user?.name || user?.email || "K").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-extrabold">{user?.name || "X MONEY user"}</p>
            <p className="truncate text-[12px] text-muted-foreground">{user?.email}</p>
            <p className="num text-[12px] text-muted-foreground">UID: {p?.uid}</p>
          </div>
        </section>

        <section className="card-soft divide-y">
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="flex items-center gap-2 text-[13px] font-semibold"><UserRound className="h-4 w-4 text-muted-foreground" /> Balance</span>
            <span className="num text-[14px] font-extrabold">{inr(p?.balanceCents ?? 0)}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="flex items-center gap-2 text-[13px] font-semibold"><Smartphone className="h-4 w-4 text-muted-foreground" /> UPI status</span>
            <span className={`pill ${p?.upiBound ? "bg-emerald-500/12 text-emerald-700" : "bg-amber-500/15 text-amber-700"}`}>
              {p?.upiBound ? `Bound · ${p.upiProvider}` : "Not bound"}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="flex items-center gap-2 text-[13px] font-semibold"><ShieldCheck className="h-4 w-4 text-muted-foreground" /> Email</span>
            <span className="pill bg-emerald-500/12 text-emerald-700">Verified</span>
          </div>
        </section>

        <section className="card-soft space-y-2 p-4">
          <p className="text-[14px] font-extrabold">Download app</p>
          <p className="text-[12px] text-muted-foreground">Install X MONEY on your phone from the browser — no store needed.</p>
          <Button type="button" variant="outline" className="h-11 w-full rounded-xl font-bold" onClick={onDownload}>
            <Download className="h-4 w-4" /> Download / Install app
          </Button>
          {installMsg && <p className="rounded-xl bg-primary/8 px-3 py-2.5 text-[12px] text-primary">{installMsg}</p>}
        </section>

        <section className="card-soft p-4">
          <p className="text-[14px] font-extrabold">Customer service</p>
          <p className="mt-1 text-[12px] text-muted-foreground">Questions about a buy, sell or UPI bind? Message us on Telegram.</p>
          <a href="https://t.me/kkmoneysupport" target="_blank" rel="noreferrer" className="mt-2 inline-block rounded-xl bg-primary/10 px-4 py-2 text-[13px] font-bold text-primary">
            @kkmoneysupport
          </a>
        </section>

        {user?.role === "admin" && (
          <Link to="/admin" className="card-soft flex items-center justify-between px-4 py-3.5">
            <span className="flex items-center gap-2 text-[13px] font-bold"><ShieldCheck className="h-4 w-4 text-primary" /> Admin panel</span>
            <span className="text-muted-foreground">›</span>
          </Link>
        )}

        <Button type="button" variant="outline" className="h-12 w-full rounded-xl font-bold text-destructive" onClick={onLogout}>
          <LogOut className="h-4 w-4" /> Log out
        </Button>
      </div>
    </Shell>
  );
}
