import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ThemeInput from "./ThemeInput.jsx";
import LoadingStatus from "./LoadingStatus.jsx";
import ErrorRecovery from "./ErrorRecovery.jsx";
import { classifyApiError, storyApi } from "../util.js";

function StoryGenerator() {
  const navigate = useNavigate();
  const [lastConfig, setLastConfig] = useState(null);
  const [theme, setTheme] = useState("");
  const [jobId, setJobId] = useState(null);
  const [jobStatus, setJobStatus] = useState(null);
  const [progressMessage, setProgressMessage] = useState("");
  const [errorInfo, setErrorInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const inFlightRef = useRef(false);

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
          setRetrying(false);
          inFlightRef.current = false;
          navigate(`/story/${story_id}`);
        } else if (status === "failed" || jobError) {
          setErrorInfo({
            code: "JOB_FAILED",
            label: "Generation Failed",
            message: jobError || "The story generation job failed.",
          });
          setLoading(false);
          setRetrying(false);
          inFlightRef.current = false;
        }
      } catch (e) {
        if (e.response?.status !== 404) {
          setErrorInfo(
            classifyApiError(e, "Failed to check story generation status.")
          );
          setLoading(false);
          setRetrying(false);
          inFlightRef.current = false;
        }
      }
    },
    [navigate]
  );

  useEffect(() => {
    if (!jobId || errorInfo) return;
    if (jobStatus !== "pending" && jobStatus !== "processing") return;

    const pollInterval = setInterval(() => {
      pollJobStatus(jobId);
    }, 2500);

    return () => clearInterval(pollInterval);
  }, [jobId, jobStatus, errorInfo, pollJobStatus]);

  const generateStory = async (configOrTheme) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    const payload =
      typeof configOrTheme === "string"
        ? { theme: configOrTheme }
        : configOrTheme;

    setLastConfig(payload);
    setLoading(true);
    setErrorInfo(null);
    setJobId(null);
    setJobStatus(null);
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
      setRetrying(false);

      pollJobStatus(job_id);
    } catch (e) {
      inFlightRef.current = false;
      setLoading(false);
      setRetrying(false);
      setErrorInfo(classifyApiError(e, "Failed to start story generation."));
    }
  };

  const handleRetry = async () => {
    if (retrying || inFlightRef.current) return;
    setRetrying(true);

    if (jobId && jobStatus && jobStatus !== "failed") {
      setErrorInfo(null);
      setLoading(true);
      setProgressMessage("Reconnecting to your story generation job...");
      await pollJobStatus(jobId);
      setRetrying(false);
      return;
    }

    if (lastConfig) {
      await generateStory(lastConfig);
    } else {
      setRetrying(false);
      setErrorInfo(null);
    }
  };

  const returnToAdventure = () => {
    inFlightRef.current = false;
    setJobId(null);
    setJobStatus(null);
    setProgressMessage("");
    setErrorInfo(null);
    setLoading(false);
    setRetrying(false);
  };

  return (
    <div className="story-generator">
      {errorInfo && (
        <ErrorRecovery
          errorInfo={errorInfo}
          onRetry={handleRetry}
          onReturnToAdventure={returnToAdventure}
          retrying={retrying}
        />
      )}

      {!jobId && !errorInfo && !loading && (
        <ThemeInput
          onSubmit={generateStory}
          disabled={loading}
          initialValues={lastConfig}
        />
      )}

      {loading && !errorInfo && (
        <LoadingStatus theme={theme} message={progressMessage} />
      )}
    </div>
  );
}

export default StoryGenerator;
