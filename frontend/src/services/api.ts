import axios, { AxiosError, type AxiosRequestConfig } from "axios";

export const ACCESS_TOKEN_KEY = "@magiaDasVelas:accessToken";
export const REFRESH_TOKEN_KEY = "@magiaDasVelas:refreshToken";
export const USER_KEY = "@magiaDasVelas:user";

interface RefreshTokenResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
  };
}

interface RetryRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

const PRODUCTION_API_URL = "https://magia-das-velas-api.onrender.com/api/v1";
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
export const API_BASE_URL = import.meta.env.PROD
  ? configuredApiUrl && !/^https?:\/\/localhost(?::\d+)?(?:\/|$)/i.test(configuredApiUrl)
    ? configuredApiUrl
    : PRODUCTION_API_URL
  : configuredApiUrl || "http://localhost:3000/api/v1";

export const api = axios.create({
  timeout: 15000,
  baseURL: API_BASE_URL,
});

for (const key of [ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY])
  localStorage.removeItem(key);

let refreshPromise: Promise<RefreshTokenResponse["data"]> | null = null;

function clearStoredSession() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem("checkout-attempt");
}

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryRequestConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      !originalRequest.headers?.Authorization
    ) {
      return Promise.reject(error);
    }

    const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);

    if (!refreshToken || originalRequest._retry) {
      clearStoredSession();
      window.location.replace("/login");

      return Promise.reject(error);
    }

    try {
      originalRequest._retry = true;

      refreshPromise ??= axios
        .post<RefreshTokenResponse>(
          `${API_BASE_URL}/auth/refresh`,
          {
            refreshToken,
          },
          { timeout: 15000 },
        )
        .then((response) => response.data.data)
        .finally(() => {
          refreshPromise = null;
        });

      const { accessToken, refreshToken: newRefreshToken } =
        await refreshPromise;

      if (
        sessionStorage.getItem(REFRESH_TOKEN_KEY) !== refreshToken &&
        sessionStorage.getItem(REFRESH_TOKEN_KEY) !== newRefreshToken
      )
        return Promise.reject(error);
      sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      sessionStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken);

      originalRequest.headers = {
        ...originalRequest.headers,
        Authorization: `Bearer ${accessToken}`,
      };

      return api(originalRequest);
    } catch (refreshError) {
      if (sessionStorage.getItem(REFRESH_TOKEN_KEY) === refreshToken) {
        clearStoredSession();
        window.location.replace("/login");
      }

      return Promise.reject(refreshError);
    }
  },
);
