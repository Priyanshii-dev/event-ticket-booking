import { Link } from "@tanstack/react-router";
import { Button, Input } from "@/shared/components/ui";
import { AuthShell } from "../components/AuthShell";
import { useLoginForm } from "../hooks/useLoginForm";

export function LoginPage() {
  const {
    register: registerField,
    formState: { errors, isSubmitting },
    submitError,
    onSubmit,
  } = useLoginForm();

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
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...registerField("email")} />
        <Input label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...registerField("password")} />
        {submitError && (
          <p role="alert" className="field-error">
            {submitError}
          </p>
        )}
        <Button type="submit" block loading={isSubmitting}>
          Log in
        </Button>
      </form>
    </AuthShell>
  );
}
