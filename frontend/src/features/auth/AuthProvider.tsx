import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { setUnauthorizedHandler, tokenStorage } from "@/shared/api/client";
import { fetchMe, login as loginRequest, register as registerRequest } from "./api";
import { AuthContext, type AuthContextValue } from "./auth-context";
import type { authResponseSchema } from "./schemas";
import type { z } from "zod";

const ME_KEY = ["auth", "me"] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(tokenStorage.get);

  const me = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, enabled: token !== null, retry: false, staleTime: Infinity });

  const logout = useCallback(() => {
    tokenStorage.clear();
    setToken(null);
    queryClient.clear();
  }, [queryClient]);

  // A 401 from any request means the saved session is no longer valid.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const startSession = useCallback(
    (response: z.output<typeof authResponseSchema>) => {
      tokenStorage.set(response.access_token);
      queryClient.setQueryData(ME_KEY, response.user);
      setToken(response.access_token);
    },
    [queryClient],
  );

  const value = useMemo<AuthContextValue>(() => {
    const user = token ? (me.data ?? null) : null;
    return {
      user,
      isAdmin: user?.role === "admin",
      isLoading: token !== null && me.isPending,
      login: async (data) => startSession(await loginRequest(data)),
      register: async (data) => startSession(await registerRequest(data)),
      logout,
    };
  }, [token, me.data, me.isPending, startSession, logout]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
