import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getErrorMessage, storyApi } from "../util.js";

function StoryLibrary() {
  const navigate = useNavigate();
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    storyApi
      .listStories(true)
      .then((response) => {
        if (active) {
          setStories(response.data || []);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(getErrorMessage(err, "Failed to load saved stories."));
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
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (storyId) => {
    setDeletingId(storyId);
    try {
      await storyApi.deleteStory(storyId);
      setStories((prev) => prev.filter((item) => item.id !== storyId));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete story."));
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <h2>Loading Your Adventures</h2>
        <div className="loading-animation">
          <div className="spinner"></div>
        </div>
        <p className="loading-info">Fetching your saved stories...</p>
      </div>
    );
  }

  return (
    <div className="story-library">
      <div className="library-header">
        <div>
          <h2>Your Story Library</h2>
          <p>Continue an active adventure, revisit completed tales, or start fresh.</p>
        </div>
        <button className="primary-cta-btn" onClick={() => navigate("/create")}>
          + New Adventure
        </button>
      </div>

      {error && (
        <div className="error-message">
          <p>{error}</p>
          <button onClick={handleRetry}>Retry</button>
        </div>
      )}

      {!error && stories.length === 0 ? (
        <div className="empty-state">
          <h3>No Adventures Yet</h3>
          <p>You haven&apos;t generated any stories yet. Create your first personalized adventure!</p>
          <button className="primary-cta-btn" onClick={() => navigate("/create")}>
            Create Your First Story
          </button>
        </div>
      ) : (
        <div className="stories-grid">
          {stories.map((story) => (
            <article key={story.id} className="story-card">
              <div className="story-card-badges">
                <span className="badge badge-genre">{story.genre || "Fantasy"}</span>
                <span
                  className={`badge ${
                    story.is_completed ? "badge-completed" : "badge-progress"
                  }`}
                >
                  {story.is_completed ? "Completed" : "In Progress"}
                </span>
              </div>
              <h3>{story.title}</h3>
              {story.theme && <p className="story-card-theme">Theme: {story.theme}</p>}
              {story.character_name && (
                <p className="story-card-meta">Hero: {story.character_name}</p>
              )}
              <p className="story-card-date">
                Created {new Date(story.created_at).toLocaleDateString()}
              </p>
              <div className="story-card-actions">
                <button
                  className="primary-cta-btn"
                  onClick={() => navigate(`/story/${story.id}`)}
                >
                  {story.is_completed ? "View Story" : "Continue"}
                </button>
                <button
                  className="danger-btn"
                  disabled={deletingId === story.id}
                  onClick={() => handleDelete(story.id)}
                >
                  {deletingId === story.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default StoryLibrary;
