import axios from "axios";

const ACCESS_KEY = "lr_access";
const REFRESH_KEY = "lr_refresh";
const USER_KEY = "lr_user";
const SESSION_EXPIRED_EVENT = "loyalty:session-expired";
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
const apiBaseUrl = configuredApiUrl
  ? /\/api$/i.test(configuredApiUrl)
    ? configuredApiUrl
    : `${configuredApiUrl}/api`
  : "/api";

export const api = axios.create({
  baseURL: apiBaseUrl,
});

const REQUESTS_CHANGE_EVENT = "loyalty:requests-change";
let pendingRequests = 0;

function publishRequestCount() {
  window.dispatchEvent(
    new CustomEvent(REQUESTS_CHANGE_EVENT, { detail: pendingRequests }),
  );
}

export function getAccessToken() {
  return sessionStorage.getItem(ACCESS_KEY);
}

export function getStoredUser() {
  const raw = sessionStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setSession(data: { accessToken: string; refreshToken: string; user: unknown }) {
  sessionStorage.setItem(ACCESS_KEY, data.accessToken);
  sessionStorage.setItem(REFRESH_KEY, data.refreshToken);
  sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
}

export function clearSession() {
  sessionStorage.removeItem(ACCESS_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
  sessionStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

api.interceptors.request.use((config) => {
  pendingRequests += 1;
  publishRequestCount();
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => {
    pendingRequests = Math.max(0, pendingRequests - 1);
    publishRequestCount();
    return response;
  },
  async (error) => {
    pendingRequests = Math.max(0, pendingRequests - 1);
    publishRequestCount();
    const original = error.config;
    if (error.response?.status !== 401 || original._retry) throw error;
    if (original.url?.includes("/auth/refresh-token")) {
      clearSession();
      throw error;
    }
    const refreshToken = sessionStorage.getItem(REFRESH_KEY);
    if (!refreshToken) {
      clearSession();
      throw error;
    }
    original._retry = true;
    refreshing ??= api
      .post("/auth/refresh-token", { refreshToken })
      .then((res) => {
        const data = res.data.data;
        sessionStorage.setItem(ACCESS_KEY, data.accessToken);
        sessionStorage.setItem(REFRESH_KEY, data.refreshToken);
        return data.accessToken as string;
      })
      .catch(() => {
        clearSession();
        return null;
      })
      .finally(() => {
        refreshing = null;
      });
    const token = await refreshing;
    if (!token) throw error;
    original.headers.Authorization = `Bearer ${token}`;
    return api(original);
  }
);

export function apiError(error: unknown) {
  const err = error as { response?: { data?: { error?: { message?: string } } }; message?: string };
  return err.response?.data?.error?.message || err.message || "Something went wrong";
}

async function downloadErrorMessage(error: unknown) {
  const data = (error as { response?: { data?: unknown } }).response?.data;
  if (data instanceof Blob) {
    try {
      const payload = JSON.parse(await data.text()) as { error?: { message?: string } };
      if (payload.error?.message) return payload.error.message;
    } catch {
      return apiError(error);
    }
  }
  return apiError(error);
}

export async function downloadExport(path: string, filename?: string) {
  let response;
  try {
    response = await api.get(path, { responseType: "blob" });
  } catch (error) {
    throw new Error(await downloadErrorMessage(error));
  }
  const blob = response.data as Blob;
  if (!blob.size) throw new Error("The report export is empty.");

  const disposition = response.headers["content-disposition"] as string | undefined;
  const serverFilename = disposition?.match(/filename="?([^";]+)"?/i)?.[1];
  const downloadName = filename ?? serverFilename ?? "report-export";
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = downloadName;
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 1000);
}
