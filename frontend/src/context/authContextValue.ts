import { createContext } from "react";

import type {
  LoginRequest,
  RegisterRequest,
  User,
} from "../types/auth";

export interface AuthContextData {
  user: User | null;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<User>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextData | null>(null);
