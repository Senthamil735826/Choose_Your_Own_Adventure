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
  timeout: 45000,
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

export function getErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
  if (error?.response?.status === 405) {
    return `HTTP 405 (Method Not Allowed) from ${API_BASE_URL}. Verify that VITE_API_URL points to your FastAPI backend rather than the static frontend.`;
  }
  if (error?.response?.data?.detail) {
    return error.response.data.detail;
  }
  if (error?.code === "ECONNABORTED") {
    return "The request timed out. Please try again.";
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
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
};

export function resolveBackendAssetUrl(path) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) {
    return path;
  }
  if (API_BASE_URL.startsWith("http://") || API_BASE_URL.startsWith("https://")) {
    const origin = API_BASE_URL.replace(/\/api$/, "");
    return `${origin}${path}`;
  }
  return path;
}
