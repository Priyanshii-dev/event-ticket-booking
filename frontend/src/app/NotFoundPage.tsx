import { Link } from "@tanstack/react-router";

export function NotFoundPage() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <p className="font-display text-8xl font-extrabold text-ultraviolet">
          404
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">
          This page isn't on the programme
        </h1>
        <Link to="/" className="btn btn-primary mt-6">
          Back to events
        </Link>
      </div>
    </div>
  );
}
