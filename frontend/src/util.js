import axios from "axios";

function resolveApiConfig() {
  const configured = (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    ""
  ).trim();

  if (!configured) {
    if (import.meta.env.DEV) {
      return { baseURL: "/api", misconfiguredReason: null };
    }
    return {
      baseURL: "/api",
      misconfiguredReason:
        "Backend API URL is not configured. Set VITE_API_URL in your deployment environment variables to your FastAPI backend URL.",
    };
  }

  if (
    configured.includes("YOUR-VERCEL-BACKEND") ||
    configured.includes("YOUR-BACKEND-URL")
  ) {
    return {
      baseURL: "/api",
      misconfiguredReason:
        "Backend API URL is still set to a placeholder. Update VITE_API_URL to your deployed FastAPI backend URL.",
    };
  }

  const trimmed = configured.replace(/\/+$/, "");
  const baseURL =
    trimmed === "/api" || trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;

  return { baseURL, misconfiguredReason: null };
}

const { baseURL: resolvedBaseUrl, misconfiguredReason } = resolveApiConfig();

export const API_BASE_URL = resolvedBaseUrl;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 65000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  if (misconfiguredReason) {
    return Promise.reject(new Error(misconfiguredReason));
  }
  return config;
});

export function classifyApiError(
  error,
  fallback = "Something went wrong while contacting the story server."
) {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      code: "OFFLINE",
      label: "Offline",
      message:
        "Your device appears to be offline. Check your internet connection and retry.",
    };
  }

  const status = error?.response?.status;
  const detail = error?.response?.data?.detail;

  if (status === 404) {
    return {
      code: "404",
      label: "Not Found",
      message:
        detail ||
        "The requested story or generation job could not be found on the server.",
    };
  }

  if (status === 405) {
    return {
      code: "405",
      label: "Method Not Allowed",
      message: `The endpoint at ${API_BASE_URL} rejected the request method (HTTP 405). Verify VITE_API_URL points to your FastAPI backend.`,
    };
  }

  if (status >= 500) {
    return {
      code: String(status),
      label: "Server Error",
      message:
        detail ||
        "The story generation server encountered an internal error. Please try again in a moment.",
    };
  }

  if (error?.code === "ECONNABORTED") {
    return {
      code: "TIMEOUT",
      label: "Request Timeout",
      message:
        "The server took too long to respond. It may be waking up or under heavy load.",
    };
  }

  if (error?.code === "ERR_NETWORK" || (!error?.response && error?.request)) {
    return {
      code: "NETWORK",
      label: "Backend Unavailable",
      message:
        "We couldn't reach the FastAPI story server. Ensure the backend service is running and CORS/VITE_API_URL are configured.",
    };
  }

  if (detail) {
    return {
      code: status ? String(status) : "ERROR",
      label: "Generation Error",
      message: detail,
    };
  }

  if (typeof error === "string" && error.trim()) {
    return {
      code: "JOB_FAILED",
      label: "Generation Failed",
      message: error,
    };
  }

  if (error?.message) {
    return {
      code: "ERROR",
      label: "Connection Error",
      message: error.message,
    };
  }

  return {
    code: "UNKNOWN",
    label: "Error",
    message: fallback,
  };
}

export function getErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
  return classifyApiError(error, fallback).message;
}

export const storyApi = {
  createStory: (payload) => apiClient.post("/stories/create", payload),
  getJobStatus: (jobId) => apiClient.get(`/jobs/${jobId}`),
  listStories: (includeAll = false) =>
    apiClient.get("/stories", { params: { include_all: includeAll } }),
  getCompleteStory: (storyId) => apiClient.get(`/stories/${storyId}/complete`),
  chooseOption: (storyId, payload) =>
    apiClient.post(`/stories/${storyId}/choose`, payload),
  restartStory: (storyId) => apiClient.post(`/stories/${storyId}/restart`),
  deleteStory: (storyId) => apiClient.delete(`/stories/${storyId}`),
  generatePanelImage: (storyId, nodeId, panelIndex, styleMode = "classic_manga") =>
    apiClient.post(`/stories/${storyId}/nodes/${nodeId}/panels/${panelIndex}/image`, {
      style_mode: styleMode,
    }),
  checkHealth: () => apiClient.get("/stories", { timeout: 6000 }),
};

export function resolveBackendAssetUrl(path) {
  if (!path) return null;
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:")
  ) {
    return path;
  }
  if (API_BASE_URL.startsWith("http://") || API_BASE_URL.startsWith("https://")) {
    const origin = API_BASE_URL.replace(/\/api$/, "");
    return `${origin}${path}`;
  }
  return path;
}
