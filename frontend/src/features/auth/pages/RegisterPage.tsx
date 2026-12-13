import { Link } from "@tanstack/react-router";
import { Button, Input } from "@/shared/components/ui";
import { AuthShell } from "../components/AuthShell";
import { useRegisterForm } from "../hooks/useRegisterForm";

export function RegisterPage() {
  const {
    register: registerField,
    formState: { errors, isSubmitting },
    submitError,
    onSubmit,
  } = useRegisterForm();

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a few seconds, then you can book straight away."
      footer={
        <>
          Already registered?{" "}
          <Link
            to="/login"
            className="font-semibold text-ultraviolet underline underline-offset-4"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Input
          label="Full name"
          autoComplete="name"
          error={errors.name?.message}
          {...registerField("name")}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...registerField("email")}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          error={errors.password?.message}
          {...registerField("password")}
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...registerField("confirmPassword")}
        />
        {submitError && (
          <p role="alert" className="field-error">
            {submitError}
          </p>
        )}
        <Button type="submit" block loading={isSubmitting}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
