import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "@tanstack/react-router";
import { getErrorMessage } from "@/shared/lib/errors";
import { useRegister } from "./useAuthMutations";
import { registerSchema } from "../auth.schema";

export function useRegisterForm() {
  const createAccount = useRegister();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string>();
  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = form.handleSubmit(async (data) => {
    setSubmitError(undefined);
    try {
      await createAccount.mutateAsync(data);
      await navigate({ to: "/", replace: true });
    } catch (failure) {
      setSubmitError(getErrorMessage(failure, "Couldn't create your account."));
    }
  });

  return { ...form, submitError, onSubmit };
}
