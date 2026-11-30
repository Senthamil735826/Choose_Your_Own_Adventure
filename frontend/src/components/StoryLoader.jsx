import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import LoadingStatus from "./LoadingStatus.jsx";
import StoryGame from "./StoryGame.jsx";
import { getErrorMessage, storyApi } from "../util.js";

function StoryLoader() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    storyApi
      .getCompleteStory(id)
      .then((response) => {
        if (active) {
          setStory(response.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          if (err.response?.status === 404) {
            setError("Story was not found.");
          } else {
            setError(getErrorMessage(err, "Failed to load story."));
          }
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  const createNewStory = () => {
    navigate("/create");
  };

  if (loading) {
    return <LoadingStatus theme="" message="Loading your adventure..." />;
  }

  if (error) {
    return (
      <div className="story-loader">
        <div className="error-message" role="alert">
          <h2>Story Not Found</h2>
          <p>{error}</p>
          <div className="error-actions">
            <button onClick={createNewStory}>Create New Story</button>
            <button className="secondary-cta-btn" onClick={() => navigate("/stories")}>
              Browse Library
            </button>
          </div>
        </div>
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
