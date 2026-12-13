import { useAuthStore } from "@/stores/auth-store";

export function useLogout() {
  return useAuthStore((state) => state.clearAuth);
}