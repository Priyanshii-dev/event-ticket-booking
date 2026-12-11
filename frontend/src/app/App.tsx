import { Route, Routes } from "react-router";
import { AdminPage } from "@/features/admin";
import { LoginPage, ProtectedRoute, RegisterPage } from "@/features/auth";
import { MyBookingsPage } from "@/features/bookings";
import { EventsPage } from "@/features/events";
import { AppLayout } from "./AppLayout";
import { NotFoundPage } from "./NotFoundPage";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<EventsPage />} />
          <Route path="bookings" element={<MyBookingsPage />} />
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="admin" element={<AdminPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
