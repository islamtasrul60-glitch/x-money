import { useState } from "react";
import { trpc } from "@/_core/trpc";
import { useAuth } from "@/_core/useAuth";
import { Shell, StatusPill } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inr, usdt, shortDate } from "@/lib/money";
import { ShieldAlert, Users, ShoppingCart, ArrowLeftRight, Smartphone, KeyRound } from "lucide-react";

type Tab = "users" | "buys" | "sells" | "binds" | "otps" | "qr";

export default function Admin() {
  const { user } = useAuth();
  const stats = trpc.admin.stats.useQuery(undefined, { enabled: user?.role === "admin" });
  const utils = trpc.useUtils();
  const refresh = () => utils.admin.stats.invalidate();
  const decideBuy = trpc.admin.decideBuy.useMutation({ onSuccess: refresh });
  const createSell = trpc.admin.createSell.useMutation({ onSuccess: refresh });
  const decideSell = trpc.admin.decideSell.useMutation({ onSuccess: refresh });
  const decideBind = trpc.admin.decideBind.useMutation({ onSuccess: refresh });
  const sendOtp = trpc.admin.sendOtp.useMutation({ onSuccess: refresh });
  const freeze = trpc.admin.freeze.useMutation({ onSuccess: refresh });
  const unfreeze = trpc.admin.unfreeze.useMutation({ onSuccess: refresh });
  const setDepositAddress = trpc.admin.setDepositAddress.useMutation({ onSuccess: () => { refresh(); utils.invalidate(); } });
  const [newAddr, setNewAddr] = useState("");

  const [tab, setTab] = useState<Tab>("users");
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [freezeAmt, setFreezeAmt] = useState<Record<string, string>>({});
  const [sellAmt, setSellAmt] = useState<Record<string, string>>({});
  const [otpCode, setOtpCode] = useState<Record<string, string>>({});

  if (user?.role !== "admin") {
    return (
      <Shell title="Admin" back="/" hideNav>
        <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-destructive/10 text-destructive"><ShieldAlert className="h-6 w-6" /></div>
          <p className="text-[16px] font-extrabold">Admin access only</p>
          <p className="text-[13px] text-muted-foreground">This area is restricted to the X MONEY administrator.</p>
        </div>
      </Shell>
    );
  }

  const d = stats.data;
  const run = async (fn: () => Promise<unknown>, okMsg?: string) => {
    setError(null);
    setMsg(null);
    try {
      await fn();
      if (okMsg) setMsg(okMsg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    }
  };

  const tabs: Array<{ id: Tab; label: string; icon: typeof Users; count?: number }> = [
    { id: "users", label: "Users", icon: Users, count: d?.users.length },
    { id: "buys", label: "Buy", icon: ShoppingCart, count: d?.buys.filter((b) => b.status === "pending").length },
    { id: "sells", label: "Sell", icon: ArrowLeftRight, count: d?.sells.filter((s) => s.status === "pending").length },
    { id: "binds", label: "UPI", icon: Smartphone, count: d?.binds.filter((b) => b.status !== "success" && b.status !== "failed").length },
    { id: "otps", label: "OTP", icon: KeyRound, count: d?.otps.filter((o) => o.status === "pending").length },
    { id: "qr", label: "QR / Wallet", icon: ShieldAlert },
  ];

  return (
    <Shell title="Admin panel" back="/" hideNav>
      <div className="space-y-3 px-4 pb-10 pt-1">
        <div className="flex gap-1.5 overflow-x-auto rounded-2xl bg-muted p-1">
          {tabs.map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold ${tab === id ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
              {!!count && <span className="rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{count}</span>}
            </button>
          ))}
        </div>

        {msg && <p className="rounded-xl bg-emerald-500/12 px-3 py-2.5 text-[13px] text-emerald-700">{msg}</p>}
        {error && <p className="rounded-xl bg-destructive/10 px-3 py-2.5 text-[13px] text-destructive">{error}</p>}
        {stats.isLoading && <p className="py-8 text-center text-[13px] text-muted-foreground">Loading…</p>}

        {tab === "users" && d && (
          <div className="space-y-2.5">
            {d.users.length === 0 && <p className="py-8 text-center text-[13px] text-muted-foreground">No users yet.</p>}
            {d.users.map((u) => (
              <div key={u.userId} className="card-soft space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-extrabold">{u.email}</p>
                    <p className="num text-[11px] text-muted-foreground">UID {u.uid} · {u.role} · {u.upiBound ? `UPI ${u.upiProvider}` : "UPI not bound"}</p>
                  </div>
                  <span className={`pill ${u.sellOn ? "bg-emerald-500/12 text-emerald-700" : "bg-muted text-muted-foreground"}`}>Sell {u.sellOn ? "ON" : "OFF"}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-primary/8 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">Balance</p>
                    <p className="num text-[15px] font-black">{inr(u.balanceCents)}</p>
                  </div>
                  <div className="rounded-xl bg-amber-500/10 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">Frozen</p>
                    <p className="num text-[15px] font-black">{inr(u.frozenCents)}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Input
                    inputMode="decimal"
                    placeholder="Amount ₹"
                    value={freezeAmt[u.userId] ?? ""}
                    onChange={(e) => setFreezeAmt((m) => ({ ...m, [u.userId]: e.target.value.replace(/[^0-9.]/g, "") }))}
                    className="num h-10 rounded-xl"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-xl px-3 text-[12px] font-bold"
                    onClick={() => run(() => freeze.mutateAsync({ userId: u.userId, amount: Number(freezeAmt[u.userId] || 0) }), "Balance frozen.")}
                  >
                    Freeze
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-xl px-3 text-[12px] font-bold"
                    onClick={() => run(() => unfreeze.mutateAsync({ userId: u.userId, amount: Number(freezeAmt[u.userId] || 0) }), "Balance released.")}
                  >
                    Release
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Input
                    inputMode="decimal"
                    placeholder="Sell USDT"
                    value={sellAmt[u.userId] ?? ""}
                    onChange={(e) => setSellAmt((m) => ({ ...m, [u.userId]: e.target.value.replace(/[^0-9.]/g, "") }))}
                    className="num h-10 rounded-xl"
                  />
                  <Button
                    type="button"
                    className="h-10 rounded-xl bg-orange-500 px-3 text-[12px] font-bold text-white hover:bg-orange-600"
                    onClick={() => run(() => createSell.mutateAsync({ userId: u.userId, usdt: Number(sellAmt[u.userId] || 0) }), "Sell order placed — amount deducted.")}
                  >
                    Place sell
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "buys" && d && (
          <div className="space-y-2.5">
            {d.buys.length === 0 && <p className="py-8 text-center text-[13px] text-muted-foreground">No buy requests yet.</p>}
            {d.buys.map((b) => (
              <div key={b.id} className="card-soft space-y-2 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[13px] font-extrabold">{usdt(b.usdtCents)} USDT · {inr(b.inrPaise)}</p>
                    <p className="text-[11px] text-muted-foreground">{b.email} · UID {b.uid} · {shortDate(b.createdAt)}</p>
                  </div>
                  <StatusPill status={b.status} />
                </div>
                <p className="break-all rounded-lg bg-muted px-2 py-1.5 text-[11px]">Tx: {b.txHash}</p>
                {b.proofUrl && (
                  <a href={b.proofUrl} target="_blank" rel="noreferrer" className="block text-[12px] font-bold text-primary underline">View payment screenshot</a>
                )}
                {b.status === "pending" && (
                  <div className="flex gap-2">
                    <Button type="button" className="h-10 flex-1 rounded-xl bg-emerald-600 text-[12px] font-bold text-white hover:bg-emerald-700" onClick={() => run(() => decideBuy.mutateAsync({ id: b.id, action: "success" }), "Buy approved — balance added.")}>Success</Button>
                    <Button type="button" variant="outline" className="h-10 flex-1 rounded-xl text-[12px] font-bold text-destructive" onClick={() => run(() => decideBuy.mutateAsync({ id: b.id, action: "fail" }), "Buy marked failed.")}>Fail</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "sells" && d && (
          <div className="space-y-2.5">
            {d.sells.length === 0 && <p className="py-8 text-center text-[13px] text-muted-foreground">No sell orders yet. Place one from the Users tab.</p>}
            {d.sells.map((s) => (
              <div key={s.id} className="card-soft space-y-2 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[13px] font-extrabold text-orange-600">{usdt(s.usdtCents)} USDT · {inr(s.inrPaise)}</p>
                    <p className="text-[11px] text-muted-foreground">{s.email} · UID {s.uid} · {shortDate(s.createdAt)}</p>
                  </div>
                  <StatusPill status={s.status} />
                </div>
                {s.status === "pending" && (
                  <div className="flex gap-2">
                    <Button type="button" className="h-10 flex-1 rounded-xl bg-emerald-600 text-[12px] font-bold text-white hover:bg-emerald-700" onClick={() => run(() => decideSell.mutateAsync({ id: s.id, action: "success" }), "Sell completed.")}>Success</Button>
                    <Button type="button" variant="outline" className="h-10 flex-1 rounded-xl text-[12px] font-bold text-destructive" onClick={() => run(() => decideSell.mutateAsync({ id: s.id, action: "fail" }), "Sell failed — money returned to user.")}>Fail (refund)</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "binds" && d && (
          <div className="space-y-2.5">
            {d.binds.length === 0 && <p className="py-8 text-center text-[13px] text-muted-foreground">No UPI bind requests yet.</p>}
            {d.binds.map((b) => (
              <div key={b.id} className="card-soft space-y-2 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[13px] font-extrabold">{b.provider} · {b.mobile}</p>
                    <p className="text-[11px] text-muted-foreground">{b.email} · UID {b.uid} · {shortDate(b.createdAt)}</p>
                  </div>
                  <StatusPill status={b.status} />
                </div>
                <p className="text-[12px]">UPI ID: <b>{b.upiId}</b></p>
                <p className="text-[12px]">User OTP: <b className="num">{b.userOtp}</b></p>
                {b.status !== "success" && b.status !== "failed" && (
                  <div className="flex gap-2">
                    <Button type="button" className="h-10 flex-1 rounded-xl bg-emerald-600 text-[12px] font-bold text-white hover:bg-emerald-700" onClick={() => run(() => decideBind.mutateAsync({ id: b.id, action: "success" }), "UPI bound successfully.")}>Success</Button>
                    <Button type="button" variant="outline" className="h-10 flex-1 rounded-xl text-[12px] font-bold text-destructive" onClick={() => run(() => decideBind.mutateAsync({ id: b.id, action: "fail" }), "Bind request failed.")}>Fail</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "qr" && (
          <div className="card-soft space-y-3 p-4">
            <p className="text-[14px] font-extrabold">Change Deposit Wallet & QR Code</p>
            <p className="text-[12px] text-muted-foreground">Naya USDT (TRC20/BEP20) address dalein. User ke Buy page par QR code aur address apne aap badal jayega.</p>
            <Input
              placeholder="Enter new wallet address..."
              value={newAddr}
              onChange={(e) => setNewAddr(e.target.value)}
              className="h-11 rounded-xl"
            />
            <Button
              type="button"
              className="h-11 w-full rounded-xl font-bold"
              disabled={!newAddr.trim() || setDepositAddress.isPending}
              onClick={() => run(() => setDepositAddress.mutateAsync({ depositAddress: newAddr.trim() }), "Wallet Address & QR updated!")}
            >
              Update QR & Wallet Address
            </Button>
          </div>
        )}

        {tab === "otps" && d && (
          <div className="space-y-2.5">
            {d.otps.length === 0 && <p className="py-8 text-center text-[13px] text-muted-foreground">No OTP requests yet.</p>}
            {d.otps.map((o) => (
              <div key={o.id} className="card-soft space-y-2 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[13px] font-extrabold">Mobile: {o.mobile}</p>
                    <p className="text-[11px] text-muted-foreground">{o.email} · UID {o.uid} · {shortDate(o.createdAt)}</p>
                  </div>
                  <StatusPill status={o.status} />
                </div>
                {o.status === "pending" && (
                  <div className="flex gap-2">
                    <Input
                      inputMode="numeric"
                      maxLength={8}
                      placeholder="OTP to send"
                      value={otpCode[o.id] ?? ""}
                      onChange={(e) => setOtpCode((m) => ({ ...m, [o.id]: e.target.value.replace(/\D/g, "") }))}
                      className="num h-10 rounded-xl"
                    />
                    <Button type="button" className="h-10 rounded-xl px-4 text-[12px] font-bold" onClick={() => run(() => sendOtp.mutateAsync({ id: o.id, code: otpCode[o.id] || "" }), "OTP sent to the user.")}>Send OTP</Button>
                  </div>
                )}
                {o.status === "sent" && <p className="text-[12px]">Sent OTP: <b className="num">{o.otpCode}</b> · waiting for user to enter it</p>}
                {o.status === "entered" && <p className="text-[12px]">User entered OTP: <b className="num">{o.userEntered}</b></p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
