import { useQueryClient } from "@tanstack/react-query";
import { usePostData } from "@/api/hooks";
import { useAuthStore } from "@/stores/auth-store";
import { API_ENDPOINTS } from "@/api/endpoints";
import { request } from "@/api/instance";
import { authResponseSchema } from "../auth.schema";
import type { LoginData, RegisterData } from "../auth.types";

const authKeys = { me: ["auth", "me"] as const };

export const login = (data: LoginData) =>
  request(API_ENDPOINTS.AUTH.LOGIN, authResponseSchema, { method: "POST", body: data });

export const register = ({ name, email, password }: RegisterData) =>
  request(API_ENDPOINTS.AUTH.REGISTER, authResponseSchema, {
    method: "POST",
    body: { name, email, password },
  });

function useStartSession<TVariables>(
  mutationFn: (variables: TVariables) => ReturnType<typeof login>,
) {
  const queryClient = useQueryClient();

  return usePostData({
    mutationFn,
    invalidateQueries: [],
    onSuccess: (response) => {
      queryClient.removeQueries();
      useAuthStore.getState().setSession(response.access_token, response.user);
      queryClient.setQueryData(authKeys.me, response.user);
    },
  });
}

export const useLogin = () => useStartSession(login);
export const useRegister = () => useStartSession(register);
