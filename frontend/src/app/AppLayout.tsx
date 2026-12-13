import { useEffect } from "react";
import { LogOut, Shield, Ticket, Ticket as TicketIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useLogout } from "@/api/hooks/useLogout";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Button } from "@/shared/components/ui";
import { cn } from "@/shared/lib/cn";

const navLinkClass = (isActive: boolean) =>
  cn(
    "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
    isActive ? "bg-ink text-white" : "hover:bg-ink/8",
  );

export function AppLayout() {
  const { user, isAdmin, isAuthenticated } = useAuth();
  const logout = useLogout();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  useEffect(() => {
    if (isAuthenticated) return;
    queryClient.clear();
    const from =
      pathname === "/bookings" || pathname === "/admin" ? pathname : "/";
    void navigate({ to: "/login", search: { from }, replace: true });
  }, [isAuthenticated, navigate, pathname, queryClient]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-2xl font-extrabold"
          >
            <Ticket className="size-7 text-ultraviolet" aria-hidden="true" />{" "}
            Admit
          </Link>

          <nav
            aria-label="Main"
            className="order-3 flex w-full gap-1 sm:order-none sm:w-auto"
          >
            <Link
              to="/"
              activeOptions={{ exact: true }}
              className={navLinkClass(pathname === "/")}
            >
              Discover
            </Link>
            <Link
              to="/bookings"
              className={navLinkClass(pathname === "/bookings")}
            >
              <span className="inline-flex items-center gap-1.5">
                <TicketIcon className="size-4" aria-hidden="true" /> My bookings
              </span>
            </Link>
            {isAdmin && (
              <Link to="/admin" className={navLinkClass(pathname === "/admin")}>
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="size-4" aria-hidden="true" /> Admin
                </span>
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium sm:inline">
              {user?.name}
            </span>
            <Button variant="secondary" size="sm" onClick={logout}>
              <LogOut className="size-3.5" aria-hidden="true" /> Log out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
        <Outlet />
      </main>
    </>
  );
}
