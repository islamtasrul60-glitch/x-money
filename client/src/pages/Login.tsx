import { useState, type FormEvent } from "react";
import { Redirect } from "wouter";
import { trpc } from "@/_core/trpc";
import { useAuth } from "@/_core/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Brand() {
  return (
    <div className="flex flex-col items-center gap-2 pb-6 text-center">
      <div className="brand-gradient brand-glow grid h-14 w-14 place-items-center rounded-2xl text-2xl font-black text-white">K</div>
      <div>
        <p className="text-[22px] font-black tracking-tight">X MONEY</p>
        <p className="text-[13px] text-muted-foreground">Buy &amp; sell USDT at the best rate</p>
      </div>
    </div>
  );
}

export default function Login() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const enter = trpc.auth.enter.useMutation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await enter.mutateAsync({ email, password, name: name.trim() || undefined });
      await utils.auth.me.invalidate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue");
    } finally {
      setBusy(false);
    }
  }

  if (user) return <Redirect to="/" />;

  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col justify-center px-5 py-10">
      <Brand />
      <form onSubmit={onSubmit} className="card-soft space-y-4 p-5">
        <div className="space-y-1">
          <h1 className="text-[18px] font-black tracking-tight">Login or create account</h1>
          <p className="text-[12.5px] text-muted-foreground">New email? We create your account automatically. Existing email? We log you in.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="name" className="field-label">Name <span className="font-normal text-muted-foreground">(new accounts, optional)</span></Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="h-12 rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email" className="field-label">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" className="h-12 rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password" className="field-label">Password</Label>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required placeholder="At least 8 characters" className="h-12 rounded-xl" />
        </div>
        {error && <p className="rounded-xl bg-destructive/10 px-3 py-2.5 text-[13px] text-destructive">{error}</p>}
        <Button type="submit" className="brand-gradient brand-glow h-12 w-full rounded-xl text-[15px] font-bold" disabled={busy}>
          {busy ? "Please wait…" : "Continue"}
        </Button>
      </form>
      <p className="mt-6 text-center text-[12px] text-muted-foreground">
        Support: <a className="font-semibold text-primary" href="https://t.me/kkmoneysupport" target="_blank" rel="noreferrer">@kkmoneysupport</a>
      </p>
    </main>
  );
}

export { Brand };
