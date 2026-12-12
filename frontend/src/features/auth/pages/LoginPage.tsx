import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { Button, Input } from "@/shared/components/ui";
import { useZodForm } from "@/shared/hooks/useZodForm";
import { AuthShell } from "../components/AuthShell";
import { useAuth } from "../hooks/useAuth";
import { loginSchema } from "../schemas";
import { getErrorMessage } from "@/shared/lib/errors";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitError, setSubmitError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const { values, errors, setValue, handleSubmit } = useZodForm(loginSchema, { email: "", password: "" });

  const destination = (location.state as { from?: string } | null)?.from ?? "/";
  if (user) return <Navigate to={destination} replace />;

  const onValid = handleSubmit(async (data) => {
    setSubmitting(true);
    setSubmitError(undefined);
    try {
      await login(data);
      navigate(destination, { replace: true });
    } catch (failure) {
      setSubmitError(getErrorMessage(failure, "Couldn't log you in."));
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to book tickets and see your bookings."
      footer={
        <>
          New here?{" "}
          <Link to="/register" className="font-semibold text-ultraviolet underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onValid} noValidate className="space-y-5">
        <Input label="Email" type="email" autoComplete="email" value={values.email} error={errors.email} onChange={(e) => setValue("email", e.target.value)} />
        <Input label="Password" type="password" autoComplete="current-password" value={values.password} error={errors.password} onChange={(e) => setValue("password", e.target.value)} />
        {submitError && (
          <p role="alert" className="field-error">
            {submitError}
          </p>
        )}
        <Button type="submit" block loading={submitting}>
          Log in
        </Button>
      </form>
    </AuthShell>
  );
}
