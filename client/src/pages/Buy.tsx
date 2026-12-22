import { useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import qrcode from "qrcode-generator";
import { Check, Copy, Upload, ShieldAlert } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { Shell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inr, usdt } from "@/lib/money";

function QrCode({ value, size = 168 }: { value: string; size?: number }) {
  const d = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
  }, [value]);
  return <div className="rounded-2xl bg-white p-2.5" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: d }} />;
}

export default function Buy() {
  const overview = trpc.wallet.overview.useQuery();
  const utils = trpc.useUtils();
  const create = trpc.wallet.buyCreate.useMutation({ onSuccess: () => utils.wallet.overview.invalidate() });
  const uploadProof = trpc.wallet.uploadProof.useMutation();
  const [amount, setAmount] = useState("");
  const [txHash, setTxHash] = useState("");
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const rate = overview.data?.settings.rate ?? 109;
  const address = overview.data?.settings.depositAddress ?? "0xdE891A7d47c00e2a1830fFe34bB0C443381eb731";
  const n = Number(amount || 0);
  const validAmount = Number.isFinite(n) && n >= 50;
  const inrTotal = validAmount ? Math.round(n * rate * 100) : 0;

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const up = await uploadProof.mutateAsync({ name: file.name, contentType: file.type || "image/png" });
      const put = await fetch(up.uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type || "image/png" } });
      if (!put.ok) throw new Error("upload failed");
      setProofUrl(up.publicPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the screenshot");
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validAmount) {
      setError("Minimum buy amount is 50 USDT.");
      return;
    }
    if (txHash.trim().length < 10) {
      setError("Enter the transaction hash from your wallet.");
      return;
    }
    try {
      await create.mutateAsync({ usdt: n, txHash: txHash.trim(), proofUrl: proofUrl ?? undefined });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit the buy request");
    }
  }

  if (done) {
    return (
      <Shell title="Buy USDT" back="/" hideNav>
        <div className="space-y-4 px-4 pt-6 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
            <Check className="h-8 w-8" strokeWidth={2.6} />
          </div>
          <h2 className="text-[20px] font-black">Buy request submitted</h2>
          <p className="text-[13px] text-muted-foreground">
            Your request for <b>{usdt(Math.round(n * 100))} USDT</b> is pending admin approval. The INR amount is added to your wallet once it is approved.
          </p>
          <div className="flex gap-2">
            <Link to="/orders" className="flex-1"><Button variant="outline" className="h-11 w-full rounded-xl">View orders</Button></Link>
            <Button className="brand-gradient h-11 flex-1 rounded-xl font-bold" onClick={() => { setDone(false); setAmount(""); setTxHash(""); setProofUrl(null); }}>Buy more</Button>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell title="Buy USDT" back="/" hideNav>
      <form onSubmit={onSubmit} className="space-y-4 px-4 pb-10 pt-1">
        {/* Rate card */}
        <div className="card-soft flex items-center justify-between p-4">
          <div>
            <p className="text-[12px] text-muted-foreground">Platform price</p>
            <p className="num text-[22px] font-black">₹{rate} <span className="text-[13px] font-semibold text-muted-foreground">/ USDT</span></p>
          </div>
          <div className="text-right">
            <p className="text-[12px] text-muted-foreground">Network</p>
            <p className="text-[14px] font-extrabold">BEP20 / BNB Chain</p>
          </div>
        </div>

        {/* Address + QR */}
        <div className="card-soft space-y-3 p-4">
          <p className="text-[14px] font-extrabold">Send USDT to this address (BEP20)</p>
          <div className="flex items-center gap-4">
            <QrCode value={address} />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="break-all rounded-xl bg-muted px-2.5 py-2 text-[12px] font-semibold leading-snug">{address}</p>
              <button type="button" onClick={copyAddress} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary/10 py-2 text-[12px] font-bold text-primary">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy address"}
              </button>
              <p className="flex items-start gap-1 text-[11px] text-amber-700"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Only send USDT on BEP20. Other networks are lost.</p>
            </div>
          </div>
        </div>

        {/* Amount */}
        <div className="card-soft space-y-3 p-4">
          <label className="field-label" htmlFor="buy-amount">Buy amount (USDT) — min 50</label>
          <Input id="buy-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="50" className="num h-12 rounded-xl text-[18px] font-bold" />
          <div className="flex items-center justify-between rounded-xl bg-primary/8 px-3 py-2.5">
            <span className="text-[12px] font-semibold text-muted-foreground">You receive in wallet</span>
            <span className="num text-[16px] font-black text-primary">{validAmount ? inr(inrTotal) : "—"}</span>
          </div>
        </div>

        {/* Proof */}
        <div className="card-soft space-y-3 p-4">
          <label className="field-label" htmlFor="buy-tx">Transaction hash</label>
          <Input id="buy-tx" value={txHash} onChange={(e) => setTxHash(e.target.value)} placeholder="0x…" className="h-12 rounded-xl text-[13px] font-medium" />
          <label className="field-label">Payment screenshot</label>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickFile} />
          <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-input bg-muted/40 px-4 py-5 text-[12px] font-semibold text-muted-foreground">
            <Upload className="h-5 w-5" />
            {uploading ? "Uploading…" : proofUrl ? "Screenshot attached ✓" : "Tap to upload screenshot"}
          </button>
          {proofUrl && <p className="text-[11px] text-emerald-700">Screenshot uploaded. It will be sent with the request.</p>}
        </div>

        {error && <p className="rounded-xl bg-destructive/10 px-3 py-2.5 text-[13px] text-destructive">{error}</p>}
        <Button type="submit" className="brand-gradient brand-glow h-13 w-full rounded-xl py-3.5 text-[15px] font-bold" disabled={create.isPending || uploading}>
          {create.isPending ? "Submitting…" : "Confirm buy request"}
        </Button>
        <p className="text-center text-[11px] text-muted-foreground">
          Your request goes to the admin for approval. Money is added at ₹{rate} per USDT after success.
        </p>
      </form>
    </Shell>
  );
}
