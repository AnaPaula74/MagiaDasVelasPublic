import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  USER_KEY,
  api,
} from "./api";

import type {
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  MessageResponse,
  RegisterRequest,
  RegisterResponse,
  ResetPasswordRequest,
} from "../types/auth";

export async function login(data: LoginRequest) {
  const response = await api.post<LoginResponse>("/auth/login", data);

  return response.data.data;
}

export async function register(data: RegisterRequest) {
  const response = await api.post<RegisterResponse>("/auth/register", data);

  return response.data.data;
}

export async function logout(refreshToken: string): Promise<void> {
  await api.post<MessageResponse>("/auth/logout", {
    refreshToken,
  });
}

export async function forgotPassword(
  data: ForgotPasswordRequest
): Promise<string> {
  const response = await api.post<MessageResponse>(
    "/auth/forgot-password",
    data
  );

  return response.data.message;
}

export async function resetPassword(
  data: ResetPasswordRequest
): Promise<string> {
  const response = await api.post<MessageResponse>(
    "/auth/reset-password",
    data
  );

  return response.data.message;
}

export function clearAuthStorage() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem("checkout-attempt");
}