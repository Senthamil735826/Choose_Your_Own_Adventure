import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import ThemeInput from "./ThemeInput.jsx";
import LoadingStatus from "./LoadingStatus.jsx";
import { getErrorMessage, storyApi } from "../util.js";

function StoryGenerator() {
  const navigate = useNavigate();
  const [theme, setTheme] = useState("");
  const [jobId, setJobId] = useState(null);
  const [jobStatus, setJobStatus] = useState(null);
  const [progressMessage, setProgressMessage] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const pollJobStatus = useCallback(
    async (id) => {
      try {
        const response = await storyApi.getJobStatus(id);
        const {
          status,
          story_id,
          error: jobError,
          progress_message,
        } = response.data;

        setJobStatus(status);
        if (progress_message) {
          setProgressMessage(progress_message);
        }

        if (status === "completed" && story_id) {
          setLoading(false);
          navigate(`/story/${story_id}`);
        } else if (status === "failed" || jobError) {
          setError(jobError || "Failed to generate story.");
          setLoading(false);
        }
      } catch (e) {
        if (e.response?.status !== 404) {
          setError(getErrorMessage(e, "Failed to check story generation status."));
          setLoading(false);
        }
      }
    },
    [navigate]
  );

  useEffect(() => {
    if (!jobId) return;
    if (jobStatus !== "pending" && jobStatus !== "processing") return;

    const pollInterval = setInterval(() => {
      pollJobStatus(jobId);
    }, 2500);

    return () => clearInterval(pollInterval);
  }, [jobId, jobStatus, pollJobStatus]);

  const generateStory = async (configOrTheme) => {
    const payload =
      typeof configOrTheme === "string"
        ? { theme: configOrTheme }
        : configOrTheme;

    setLoading(true);
    setError(null);
    setTheme(payload.theme);
    setProgressMessage("Submitting your story configuration...");

    try {
      const response = await storyApi.createStory(payload);
      const { job_id, status, progress_message } = response.data;
      setJobId(job_id);
      setJobStatus(status);
      if (progress_message) {
        setProgressMessage(progress_message);
      }

      pollJobStatus(job_id);
    } catch (e) {
      setLoading(false);
      setError(getErrorMessage(e, "Failed to start story generation."));
    }
  };

  const reset = () => {
    setJobId(null);
    setJobStatus(null);
    setProgressMessage("");
    setError(null);
    setTheme("");
    setLoading(false);
  };

  return (
    <div className="story-generator">
      {error && (
        <div className="error-message" role="alert">
          <h3>Generation Failed</h3>
          <p>{error}</p>
          <button onClick={reset}>Try Again</button>
        </div>
      )}

      {!jobId && !error && !loading && (
        <ThemeInput onSubmit={generateStory} disabled={loading} />
      )}

      {loading && <LoadingStatus theme={theme} message={progressMessage} />}
    </div>
  );
}

export default StoryGenerator;
