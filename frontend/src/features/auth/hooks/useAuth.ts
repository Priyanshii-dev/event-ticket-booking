import { useAuthStore } from "@/stores/auth-store";
import { ADMIN_ROLE } from "../../../shared/constant/constants";

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);

  return {
    user,
    isAdmin: user?.role === ADMIN_ROLE,
    isAuthenticated: accessToken !== null,
  };
}
