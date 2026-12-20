import { API_BASE_URL } from "../services/api";

export function getAssetUrl(path?: string | null) {
  if (!path) {
    return "";
  }

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  if (path.startsWith("/uploads")) {
    const apiBase = new URL(API_BASE_URL || "/", window.location.origin).origin;
    return `${apiBase}${path}`;
  }

  return path;
}
