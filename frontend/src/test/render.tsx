import { QueryClient } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "@/app/App";
import { Providers } from "@/app/Providers";

/** Mount the whole app at `route`, exactly as main.tsx does, with retries off so failures show at once. */
export function renderApp(route = "/") {
  window.history.pushState({}, "", route);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const user = userEvent.setup();
  render(
    <Providers queryClient={queryClient}>
      <App />
    </Providers>,
  );
  return { user, queryClient };
}
