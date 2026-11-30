import axios from "axios";

function resolveApiBaseUrl() {
  const raw =
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    "/api";

  const trimmed = raw.replace(/\/+$/, "");
  if (trimmed === "/api" || trimmed.endsWith("/api")) {
    return trimmed;
  }
  return `${trimmed}/api`;
}

export const API_BASE_URL = resolveApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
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
};
