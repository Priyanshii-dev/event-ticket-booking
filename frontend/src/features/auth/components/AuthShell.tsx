import type { ReactNode } from "react";
import { Ticket } from "lucide-react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <p className="flex items-center gap-2 font-display text-2xl font-extrabold">
          <Ticket className="size-7 text-marquee" aria-hidden="true" /> Admit
        </p>
        <div className="max-w-md">
          <h2 className="text-6xl font-extrabold leading-[0.95]">Be there. Skip the queue.</h2>
          <p className="mt-5 text-lg text-white/70">
            Browse what's on, pick how many tickets you need and keep every booking in one place.
          </p>
        </div>
        <div className="ticket-shell max-w-sm rotate-[-3deg]">
          <div className="ticket" style={{ "--stub-color": "#ffd23f" } as React.CSSProperties}>
            <div className="p-5 text-ink">
              <p className="text-sm font-semibold text-muted">Admit one</p>
              <p className="font-display text-3xl font-extrabold">Tonight, 7:30 pm</p>
            </div>
            <div className="ticket-stub p-4">
              <div className="barcode" aria-hidden="true" />
            </div>
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <p className="mb-8 flex items-center gap-2 font-display text-2xl font-extrabold lg:hidden">
            <Ticket className="size-7 text-ultraviolet" aria-hidden="true" /> Admit
          </p>
          <h1 className="text-4xl font-extrabold">{title}</h1>
          <p className="mb-8 mt-2 text-muted">{subtitle}</p>
          {children}
          <p className="mt-8 text-center text-sm text-muted">{footer}</p>
        </div>
      </main>
    </div>
  );
}
