import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { getErrorMessage } from "@/shared/lib/errors";
import { useLogin } from "./useAuthMutations";
import { loginSchema } from "../auth.schema";

export function useLoginForm() {
  const login = useLogin();
  const navigate = useNavigate();
  const { from } = useSearch({ from: "/_public/login" });
  const [submitError, setSubmitError] = useState<string>();
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const destination = from ?? "/";
  const onSubmit = form.handleSubmit(async (data) => {
    setSubmitError(undefined);
    try {
      await login.mutateAsync(data);
      await navigate({ to: destination, replace: true });
    } catch (failure) {
      setSubmitError(getErrorMessage(failure, "Couldn't log you in."));
    }
  });

  return { ...form, destination, submitError, onSubmit };
}
