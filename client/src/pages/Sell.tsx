import { useEffect, useState } from "react";
import { trpc } from "@/_core/trpc";
import { Shell, StatusPill } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inr, usdt, shortDate } from "@/lib/money";
import { Smartphone, Wallet2 } from "lucide-react";

const PROVIDERS = ["PhonePe", "Navi", "Mobikwik", "Paytm Business", "BharatPay Business"];

export default function Sell() {
  const overview = trpc.wallet.overview.useQuery();
  const utils = trpc.useUtils();
  const invalidate = () => utils.wallet.overview.invalidate();
  const toggle = trpc.wallet.toggleSellOn.useMutation({ onSuccess: invalidate });
  const setSellUpi = trpc.wallet.setSellUpi.useMutation({ onSuccess: invalidate });
  const otpRequest = trpc.wallet.otpRequest.useMutation({ onSuccess: invalidate });
  const otpEnter = trpc.wallet.otpEnter.useMutation({ onSuccess: invalidate });
  const bindSubmit = trpc.wallet.bindSubmit.useMutation({ onSuccess: invalidate });

  const p = overview.data?.profile;
  const otps = overview.data?.otps ?? [];
  const binds = overview.data?.binds ?? [];
  const sells = overview.data?.sells ?? [];

  const [provider, setProvider] = useState(PROVIDERS[0]);
  const [mobile, setMobile] = useState("");
  const [upiId, setUpiId] = useState("");
  const [userOtp, setUserOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState<Record<string, string>>({});
  const [sellUpi, setSellUpiInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (p?.sellUpiId) setSellUpiInput(p.sellUpiId);
  }, [p?.sellUpiId]);

  const pendingBind = binds.find((b) => b.status === "pending_otp" || b.status === "otp_sent");
  const latestOtp = otps[0];

  async function onRequestOtp() {
    setError(null);
    setMsg(null);
    if (!/^[0-9]{10}$/.test(mobile)) {
      setError("Enter a 10-digit mobile number.");
      return;
    }
    try {
      await otpRequest.mutateAsync({ mobile });
      setMsg("OTP request sent to admin. Wait for the OTP, then enter it below.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request OTP");
    }
  }

  async function onEnterOtp(id: string) {
    setError(null);
    const code = (enteredOtp[id] ?? "").trim();
    if (code.length < 4) {
      setError("Enter the OTP you received.");
      return;
    }
    try {
      await otpEnter.mutateAsync({ id, otp: code });
      setMsg("OTP saved. Now submit your UPI details to bind.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save OTP");
    }
  }

  async function onSubmitBind() {
    setError(null);
    setMsg(null);
    if (!/^[0-9]{10}$/.test(mobile)) return setError("Enter a 10-digit mobile number.");
    if (upiId.trim().length < 4) return setError("Enter your UPI ID.");
    if (userOtp.trim().length < 4) return setError("Enter the OTP you received.");
    try {
      await bindSubmit.mutateAsync({ provider, mobile, upiId: upiId.trim(), userOtp: userOtp.trim() });
      setMsg("UPI bind request sent to admin for approval.");
      setUpiId("");
      setUserOtp("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit the bind request");
    }
  }

  async function onToggle() {
    setError(null);
    try {
      await toggle.mutateAsync({ on: !p?.sellOn });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change Sell status");
    }
  }

  async function onSaveSellUpi() {
    setError(null);
    if (sellUpi.trim().length < 4) return setError("Enter a valid UPI ID.");
    try {
      await setSellUpi.mutateAsync({ upiId: sellUpi.trim() });
      setMsg("Sell UPI saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the UPI ID");
    }
  }

  return (
    <Shell title="Sell USDT" back="/" hideNav>
      <div className="space-y-4 px-4 pb-10 pt-1">
        {/* Sell On/Off */}
        <section className="card-soft flex items-center justify-between p-4">
          <div>
            <p className="text-[14px] font-extrabold">Sell On</p>
            <p className="text-[12px] text-muted-foreground">
              {p?.upiBound ? "Your UPI is bound. Toggle to accept sell orders." : "Bind your UPI first to enable selling."}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggle}
            disabled={toggle.isPending || (!p?.upiBound && !p?.sellOn)}
            className={`relative h-8 w-14 rounded-full transition-colors ${p?.sellOn ? "bg-emerald-500" : "bg-muted"} disabled:opacity-50`}
            aria-label="Toggle Sell On"
          >
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${p?.sellOn ? "left-7" : "left-1"}`} />
          </button>
        </section>

        {/* UPI bind */}
        <section id="upi" className="card-soft space-y-3 p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/12 text-primary"><Smartphone className="h-4.5 w-4.5" /></span>
            <div>
              <p className="text-[14px] font-extrabold">Bind UPI</p>
              <p className="text-[12px] text-muted-foreground">
                {p?.upiBound ? `Bound: ${p.upiProvider} · ${p.upiId}` : "Choose a provider and verify your mobile."}
              </p>
            </div>
          </div>

          {!p?.upiBound && (
            <>
              <div className="grid grid-cols-2 gap-2">
                {PROVIDERS.map((pr) => (
                  <button
                    key={pr}
                    type="button"
                    onClick={() => setProvider(pr)}
                    className={`rounded-xl border px-3 py-2.5 text-[12px] font-bold ${provider === pr ? "border-primary bg-primary/10 text-primary" : "bg-card text-muted-foreground"}`}
                  >
                    {pr}
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                <label className="field-label" htmlFor="sell-mobile">Mobile number</label>
                <Input id="sell-mobile" inputMode="numeric" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))} placeholder="10-digit mobile" className="num h-12 rounded-xl" />
                <Button type="button" variant="outline" className="h-11 w-full rounded-xl font-bold" onClick={onRequestOtp} disabled={otpRequest.isPending}>
                  {otpRequest.isPending ? "Requesting…" : "Request OTP"}
                </Button>
              </div>

              {latestOtp && (
                <div className="space-y-2 rounded-xl bg-primary/8 p-3">
                  <p className="text-[12px] font-bold text-primary">
                    OTP request for {latestOtp.mobile} · {latestOtp.status === "sent" ? "OTP sent by admin" : "waiting for admin"}
                  </p>
                  {latestOtp.status === "sent" && (
                    <div className="flex gap-2">
                      <Input
                        inputMode="numeric"
                        maxLength={8}
                        value={enteredOtp[latestOtp.id] ?? ""}
                        onChange={(e) => setEnteredOtp((m) => ({ ...m, [latestOtp.id]: e.target.value.replace(/\D/g, "") }))}
                        placeholder="Enter OTP"
                        className="num h-11 rounded-xl"
                      />
                      <Button type="button" className="h-11 rounded-xl px-4 font-bold" onClick={() => onEnterOtp(latestOtp.id)} disabled={otpEnter.isPending}>
                        Save
                      </Button>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="field-label" htmlFor="sell-upi">UPI ID</label>
                <Input id="sell-upi" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@bank" className="h-12 rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <label className="field-label" htmlFor="sell-otp">OTP you received</label>
                <Input id="sell-otp" inputMode="numeric" maxLength={8} value={userOtp} onChange={(e) => setUserOtp(e.target.value.replace(/\D/g, ""))} placeholder="Enter OTP" className="num h-12 rounded-xl" />
              </div>
              <Button type="button" className="brand-gradient h-12 w-full rounded-xl font-bold" onClick={onSubmitBind} disabled={bindSubmit.isPending}>
                {bindSubmit.isPending ? "Submitting…" : "Submit UPI bind request"}
              </Button>
              {pendingBind && (
                <p className="text-[12px] text-amber-700">
                  Bind request pending admin approval ({pendingBind.provider} · {pendingBind.mobile}).
                </p>
              )}
            </>
          )}
        </section>

        {/* Separate sell UPI */}
        <section className="card-soft space-y-3 p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-500/15 text-amber-700"><Wallet2 className="h-4.5 w-4.5" /></span>
            <div>
              <p className="text-[14px] font-extrabold">Sell UPI (separate)</p>
              <p className="text-[12px] text-muted-foreground">A separate UPI ID used for sell payouts.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Input value={sellUpi} onChange={(e) => setSellUpiInput(e.target.value)} placeholder="name@bank" className="h-11 rounded-xl" />
            <Button type="button" variant="outline" className="h-11 rounded-xl px-4 font-bold" onClick={onSaveSellUpi} disabled={setSellUpi.isPending}>
              Save
            </Button>
          </div>
        </section>

        {msg && <p className="rounded-xl bg-emerald-500/12 px-3 py-2.5 text-[13px] text-emerald-700">{msg}</p>}
        {error && <p className="rounded-xl bg-destructive/10 px-3 py-2.5 text-[13px] text-destructive">{error}</p>}

        {/* Sell orders */}
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-extrabold">Sell orders</h2>
          {sells.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-card/60 px-5 py-6 text-center">
              <p className="text-[14px] font-bold">No sell orders yet</p>
              <p className="mt-1 text-[12px] text-muted-foreground">When the admin places a sell order for you, it appears here in orange.</p>
            </div>
          ) : (
            sells.map((s) => (
              <div key={s.id} className="card-soft flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-[13px] font-bold">{usdt(s.usdtCents)} USDT</p>
                  <p className="text-[11px] text-muted-foreground">{shortDate(s.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="num text-[15px] font-black text-orange-600">{inr(s.inrPaise)}</p>
                  <StatusPill status={s.status} />
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </Shell>
  );
}
