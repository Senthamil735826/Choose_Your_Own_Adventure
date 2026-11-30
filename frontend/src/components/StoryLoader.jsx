import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import LoadingStatus from "./LoadingStatus.jsx";
import StoryGame from "./StoryGame.jsx";
import ErrorRecovery from "./ErrorRecovery.jsx";
import { classifyApiError, storyApi } from "../util.js";

function StoryLoader() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [errorInfo, setErrorInfo] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    storyApi
      .getCompleteStory(id)
      .then((response) => {
        if (active) {
          setStory(response.data);
          setErrorInfo(null);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorInfo(classifyApiError(err, "Failed to load this story."));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRetrying(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const handleRetry = () => {
    setRetrying(true);
    setLoading(true);
    setErrorInfo(null);
    setReloadKey((k) => k + 1);
  };

  const createNewStory = () => {
    navigate("/create");
  };

  if (loading) {
    return <LoadingStatus theme="" message="Loading your adventure..." />;
  }

  if (errorInfo) {
    return (
      <div className="story-loader">
        <ErrorRecovery
          errorInfo={errorInfo}
          onRetry={handleRetry}
          onReturnToAdventure={() => navigate("/stories")}
          retryLabel="Retry Loading"
          returnLabel="My Stories"
          retrying={retrying}
          heading={
            errorInfo.code === "404"
              ? "This Story Could Not Be Found"
              : "The Story Has Lost Its Connection"
          }
          description={
            errorInfo.code === "404"
              ? "The chronicle you requested may have been deleted or moved. Return to your library or start a new adventure."
              : "Your adventure is still waiting. We couldn't connect to the story server. Let's restore the connection and continue your journey."
          }
        />
      </div>
    );
  }

  if (story) {
    return (
      <div className="story-loader">
        <StoryGame
          story={story}
          onStoryUpdated={setStory}
          onNewStory={createNewStory}
        />
      </div>
    );
  }

  return null;
}

export default StoryLoader;
