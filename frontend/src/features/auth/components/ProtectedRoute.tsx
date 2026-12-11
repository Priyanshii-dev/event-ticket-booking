import { Navigate, Outlet, useLocation } from "react-router";
import { Spinner } from "@/shared/components/ui";
import { useAuth } from "../hooks/useAuth";

export function ProtectedRoute({ adminOnly = false }: { adminOnly?: boolean }) {
  const { user, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="grid min-h-dvh place-items-center" role="status" aria-label="Checking your session">
        <Spinner className="size-8 text-ultraviolet" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
