import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Home, ReceiptText, ArrowLeftRight, User, ShieldCheck } from "lucide-react";
import { useAuth } from "@/_core/useAuth";

export function TopBar({ title, back, right }: { title?: string; back?: string; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-background/90 px-4 py-3 backdrop-blur">
      {back ? (
        <Link to={back} className="grid h-9 w-9 place-items-center rounded-full bg-card text-foreground shadow-sm">
          <span aria-hidden className="text-xl leading-none">‹</span>
        </Link>
      ) : (
        <span className="h-9 w-9" />
      )}
      {title && <h1 className="text-[17px] font-bold tracking-tight">{title}</h1>}
      <div className="flex min-w-9 items-center justify-end">{right ?? <span className="h-9 w-9" />}</div>
    </header>
  );
}

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/orders", label: "Orders", icon: ReceiptText },
  { to: "/sell", label: "Sell", icon: ArrowLeftRight },
  { to: "/my", label: "My", icon: User },
];

export function BottomNav() {
  const [loc] = useLocation();
  const { user } = useAuth();
  const isAdmin = (user as { role?: string } | null)?.role === "admin";
  const items = isAdmin ? [...NAV, { to: "/admin", label: "Admin", icon: ShieldCheck }] : NAV;
  return (
    <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-[440px] -translate-x-1/2 border-t bg-card/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur">
      <ul className="flex items-stretch justify-around" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map(({ to, label, icon: Icon }) => {
          const active = to === "/" ? loc === "/" : loc === to || loc.startsWith(to + "/");
          return (
            <li key={to} className="flex-1">
              <Link to={to} className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}>
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Shell({ children, title, back, right, hideNav }: { children: ReactNode; title?: string; back?: string; right?: ReactNode; hideNav?: boolean }) {
  return (
    <div className="app-shell relative">
      {(title || back || right) && <TopBar title={title} back={back} right={right} />}
      {children}
      {!hideNav && <BottomNav />}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const cls =
    status === "success"
      ? "bg-emerald-500/12 text-emerald-700"
      : status === "failed"
        ? "bg-red-500/12 text-red-600"
        : status === "pending_otp" || status === "pending"
          ? "bg-amber-500/15 text-amber-700"
          : "bg-primary/12 text-primary";
  const label = status === "pending_otp" ? "OTP pending" : status === "pending" ? "Pending" : status === "success" ? "Success" : status === "failed" ? "Failed" : status;
  return <span className={`pill ${cls}`}>{label}</span>;
}

export function EmptyState({ icon, title, hint, action }: { icon?: ReactNode; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card/60 px-5 py-8 text-center">
      {icon && <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">{icon}</div>}
      <p className="text-[15px] font-bold">{title}</p>
      {hint && <p className="max-w-[280px] text-[13px] text-muted-foreground">{hint}</p>}
      {action}
    </div>
  );
}
