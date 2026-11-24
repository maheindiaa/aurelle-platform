import { API_BASE_URL } from "./product-api";

export function getMediaUrl(
  path?: string | null
): string {
  if (!path) return "";

  const value = path.trim();

  if (!value) return "";

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `${API_BASE_URL}/${value.replace(/^\/+/, "")}`;
}
