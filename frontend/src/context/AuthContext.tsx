import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  clearAuthStorage,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from "../services/authService";

import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY } from "../services/api";

import { AuthContext } from "./authContextValue";

import type { LoginRequest, RegisterRequest, User } from "../types/auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const storedUser = sessionStorage.getItem(USER_KEY);

    if (!storedUser) {
      return null;
    }

    try {
      return JSON.parse(storedUser) as User;
    } catch {
      clearAuthStorage();
      return null;
    }
  });

  const isAuthenticated = Boolean(user);
  useEffect(() => {
    if (!user || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("magia-session");
    channel.onmessage = ({ data }) => {
      if (data?.logout === user.id) {
        clearAuthStorage();
        setUser(null);
      }
    };
    return () => channel.close();
  }, [user]);

  const persistSession = useCallback(
    (data: { user: User; accessToken: string; refreshToken: string }) => {
      sessionStorage.removeItem("checkout-attempt");
      sessionStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
      sessionStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
      sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));

      setUser(data.user);
    },
    [],
  );

  const updateUser = useCallback((updatedUser: User) => {
    sessionStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, []);

  const login = useCallback(
    async (data: LoginRequest) => {
      const response = await loginRequest(data);

      persistSession(response);
      return response.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (data: RegisterRequest) => {
      const response = await registerRequest(data);

      persistSession(response);
    },
    [persistSession],
  );

  const logout = useCallback(async () => {
    const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);

    try {
      if (refreshToken) {
        await logoutRequest(refreshToken);
      }
    } finally {
      clearAuthStorage();
      setUser(null);
      if (user && typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("magia-session");
        channel.postMessage({ logout: user.id });
        channel.close();
      }
    }
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      login,
      register,
      logout,
      updateUser,
    }),
    [isAuthenticated, login, logout, register, updateUser, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
