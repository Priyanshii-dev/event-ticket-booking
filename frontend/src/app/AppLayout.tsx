import { LogOut, Shield, Ticket, Ticket as TicketIcon } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { useAuth } from "@/features/auth";
import { Button } from "@/shared/components/ui";
import { cn } from "@/shared/lib/cn";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn("rounded-lg px-3 py-2 text-sm font-semibold transition-colors", isActive ? "bg-ink text-white" : "hover:bg-ink/8");

export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <Ticket className="size-7 text-ultraviolet" aria-hidden="true" /> Admit
          </NavLink>

          <nav aria-label="Main" className="order-3 flex w-full gap-1 sm:order-none sm:w-auto">
            <NavLink to="/" end className={navLinkClass}>
              Discover
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <TicketIcon className="size-4" aria-hidden="true" /> My bookings
              </span>
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="size-4" aria-hidden="true" /> Admin
                </span>
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium sm:inline">{user?.name}</span>
            <Button variant="secondary" size="sm" onClick={logout}>
              <LogOut className="size-3.5" aria-hidden="true" /> Log out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>
    </>
  );
}
