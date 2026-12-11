import { createContext } from "react";
import type { LoginData, RegisterData, User } from "./schemas";

export interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  /** True while a saved session is being verified with the server. */
  isLoading: boolean;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
