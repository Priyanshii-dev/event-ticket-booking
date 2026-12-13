import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { z } from "zod";
import { ApiError } from "@/api/instance";
import { AppLayout } from "@/app/AppLayout";
import { NotFoundPage } from "@/app/NotFoundPage";
import { useAuthStore } from "@/stores/auth-store";
import { AdminPage } from "@/features/admin/pages/AdminPage";
import { API_ENDPOINTS } from "@/api/endpoints";
import { request } from "@/api/instance";
import { userSchema } from "@/features/auth/auth.schema";
import type { User } from "@/features/auth/auth.types";
import { ADMIN_ROLE } from "@/shared/constant/constants";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import { EventsPage } from "@/features/events/pages/EventsPage";
import { MyBookingsPage } from "@/features/bookings/pages/MyBookingsPage";
import { getErrorMessage } from "@/shared/lib/errors";

interface RouterContext {
  queryClient: QueryClient;
}

const returnPathSchema = z.enum(["/", "/bookings", "/admin"]);
const loginSearchSchema = z.object({ from: returnPathSchema.optional() });
const authKeys = { me: ["auth", "me"] as const };
const fetchMe = (): Promise<User> => request(API_ENDPOINTS.AUTH.ME, userSchema);

async function getCurrentUser(queryClient: QueryClient) {
  if (!useAuthStore.getState().accessToken) return null;

  try {
    const user = await queryClient.ensureQueryData({
      queryKey: authKeys.me,
      queryFn: fetchMe,
      staleTime: Infinity,
      retry: false,
    });
    useAuthStore.getState().setUser(user);
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      useAuthStore.getState().clearAuth();
      queryClient.removeQueries({ queryKey: authKeys.me });
      return null;
    }
    throw error;
  }
}

function getReturnPath(pathname: string): z.infer<typeof returnPathSchema> {
  return pathname === "/admin" ? "/admin" : "/bookings";
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: () => <Outlet />,
  notFoundComponent: NotFoundPage,
  errorComponent: ({ error, reset }) => (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-lg text-center">
        <h1 className="text-3xl font-extrabold">Couldn't open this page</h1>
        <p className="mt-3 text-muted">
          {getErrorMessage(error, "An unexpected error occurred.")}
        </p>
        <button className="btn btn-primary mt-6" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  ),
});

const publicRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_public",
  beforeLoad: async ({ context }) => {
    if (await getCurrentUser(context.queryClient)) throw redirect({ to: "/" });
  },
  component: () => <Outlet />,
});

const loginRoute = createRoute({
  getParentRoute: () => publicRoute,
  path: "/login",
  validateSearch: loginSearchSchema,
  component: LoginPage,
});

const registerRoute = createRoute({
  getParentRoute: () => publicRoute,
  path: "/register",
  component: RegisterPage,
});

const protectedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_protected",
  beforeLoad: async ({ context, location }) => {
    const user = await getCurrentUser(context.queryClient);
    if (!user) {
      if (location.pathname === "/") {
        throw redirect({ to: "/login" });
      }
      throw redirect({
        to: "/login",
        search: { from: getReturnPath(location.pathname) },
      });
    }
    return { user };
  },
  component: AppLayout,
});

const eventsRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/",
  component: EventsPage,
});

const bookingsRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/bookings",
  component: MyBookingsPage,
});

const adminRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/admin",
  beforeLoad: ({ context }) => {
    if (context.user.role !== ADMIN_ROLE) throw redirect({ to: "/" });
  },
  component: AdminPage,
});

const routeTree = rootRoute.addChildren([
  publicRoute.addChildren([loginRoute, registerRoute]),
  protectedRoute.addChildren([eventsRoute, bookingsRoute, adminRoute]),
]);

export function createAppRouter(queryClient: QueryClient) {
  return createRouter({ routeTree, context: { queryClient } });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
