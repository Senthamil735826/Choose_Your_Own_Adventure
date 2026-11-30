import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Trash2, ArrowRight, BookOpen, Clock } from "lucide-react";
import { useSettings } from "../context/SettingsContext.jsx";
import { EASE_OUT_EXPO } from "../utils/motion.js";
import { PageTransition } from "./MotionPrimitives.jsx";
import LoadingStatus from "./LoadingStatus.jsx";
import ErrorRecovery from "./ErrorRecovery.jsx";
import { classifyApiError, getErrorMessage, storyApi } from "../util.js";
import { playUiSound } from "../utils/sound.js";

function StoryLibrary() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const animate = settings.animationsEnabled;

  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorInfo, setErrorInfo] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    storyApi
      .listStories(true)
      .then((response) => {
        if (active) {
          setStories(response.data || []);
          setErrorInfo(null);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorInfo(classifyApiError(err, "Failed to load saved stories."));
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
    setErrorInfo(null);
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (storyId) => {
    setDeletingId(storyId);
    playUiSound("click", settings.soundEnabled);
    try {
      await storyApi.deleteStory(storyId);
      setStories((prev) => prev.filter((item) => item.id !== storyId));
    } catch (err) {
      setErrorInfo({
        code: "DELETE_ERROR",
        label: "Delete Failed",
        message: getErrorMessage(err, "Failed to delete story."),
      });
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return <LoadingStatus theme="" message="Loading your saved stories..." />;
  }

  return (
    <PageTransition className="story-library">
      <div className="library-header">
        <div>
          <h2>My Stories</h2>
          <p>Continue an active chronicle, revisit completed tales, or begin anew.</p>
        </div>
        <button
          type="button"
          className="primary-btn"
          onClick={() => {
            playUiSound("click", settings.soundEnabled);
            navigate("/create");
          }}
        >
          <Plus size={16} strokeWidth={1.5} />
          New Story
        </button>
      </div>

      {errorInfo && (
        <ErrorRecovery
          errorInfo={errorInfo}
          onRetry={handleRetry}
          onReturnToAdventure={() => navigate("/create")}
          retryLabel="Retry Connection"
          returnLabel="Create Story"
        />
      )}

      {!errorInfo && stories.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <BookOpen size={22} strokeWidth={1.5} />
          </div>
          <h3>No stories yet</h3>
          <p>Create your first personalized adventure and it will appear here.</p>
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              playUiSound("click", settings.soundEnabled);
              navigate("/create");
            }}
          >
            Start New Story
            <ArrowRight size={16} strokeWidth={1.5} />
          </button>
        </div>
      ) : (
        <div className="stories-grid">
          {stories.map((story, idx) => {
            const coverImg =
              story.id % 2 === 0
                ? `${import.meta.env.BASE_URL}image/hero-fantasy.jpg`
                : `${import.meta.env.BASE_URL}image/scene-chronicle.jpg`;
            const lastPlayed = story.updated_at || story.created_at;

            return (
              <motion.article
                key={story.id}
                className="story-card"
                initial={animate ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: animate ? Math.min(idx * 0.05, 0.3) : 0,
                  ease: EASE_OUT_EXPO,
                }}
              >
                <div className="story-card-cover">
                  <img src={coverImg} alt={story.title} loading="lazy" />
                  <span
                    className={`story-status-pill ${
                      story.is_completed ? "completed" : "in-progress"
                    }`}
                  >
                    {story.is_completed ? "Completed" : "In progress"}
                  </span>
                </div>

                <div className="story-card-body">
                  <div className="story-card-meta-top">
                    <span>{story.genre || "Fantasy"}</span>
                    {story.character_name && <span>{story.character_name}</span>}
                  </div>
                  <h3>{story.title}</h3>
                  {story.theme && (
                    <p className="story-card-theme">{story.theme}</p>
                  )}
                  <p className="story-card-date">
                    <Clock size={13} strokeWidth={1.5} />
                    Last played {new Date(lastPlayed).toLocaleDateString()}
                  </p>
                  <div className="story-card-actions">
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => {
                        playUiSound("click", settings.soundEnabled);
                        navigate(`/story/${story.id}`);
                      }}
                    >
                      {story.is_completed ? "Read story" : "Continue"}
                      <ArrowRight size={15} strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      className="icon-danger-btn"
                      disabled={deletingId === story.id}
                      onClick={() => handleDelete(story.id)}
                      aria-label={`Delete ${story.title}`}
                      title="Delete story"
                    >
                      <Trash2 size={16} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}

export default StoryLibrary;
