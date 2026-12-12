import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { Button, Input } from "@/shared/components/ui";
import { useZodForm } from "@/shared/hooks/useZodForm";
import { AuthShell } from "../components/AuthShell";
import { useAuth } from "../hooks/useAuth";
import { registerSchema } from "../schemas";
import { getErrorMessage } from "@/shared/lib/errors";

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const { values, errors, setValue, handleSubmit } = useZodForm(registerSchema, {
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  if (user) return <Navigate to="/" replace />;

  const onValid = handleSubmit(async (data) => {
    setSubmitting(true);
    setSubmitError(undefined);
    try {
      await register(data);
      navigate("/", { replace: true });
    } catch (failure) {
      setSubmitError(getErrorMessage(failure, "Couldn't create your account."));
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a few seconds, then you can book straight away."
      footer={
        <>
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-ultraviolet underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onValid} noValidate className="space-y-5">
        <Input label="Full name" autoComplete="name" value={values.name} error={errors.name} onChange={(e) => setValue("name", e.target.value)} />
        <Input label="Email" type="email" autoComplete="email" value={values.email} error={errors.email} onChange={(e) => setValue("email", e.target.value)} />
        <Input label="Password" type="password" autoComplete="new-password" hint="At least 8 characters." value={values.password} error={errors.password} onChange={(e) => setValue("password", e.target.value)} />
        <Input label="Confirm password" type="password" autoComplete="new-password" value={values.confirmPassword} error={errors.confirmPassword} onChange={(e) => setValue("confirmPassword", e.target.value)} />
        {submitError && (
          <p role="alert" className="field-error">
            {submitError}
          </p>
        )}
        <Button type="submit" block loading={submitting}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
