import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight,
  RotateCcw,
  History,
  Plus,
  Library,
  Award,
  Flag,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext.jsx";
import { EASE_OUT_EXPO } from "../utils/motion.js";
import { PageTransition } from "./MotionPrimitives.jsx";
import MangaReader from "./MangaReader.jsx";
import { getErrorMessage, storyApi } from "../util.js";
import { playUiSound } from "../utils/sound.js";

const DECISION_LETTERS = ["A", "B", "C", "D"];

function StoryGame({ story, onStoryUpdated, onNewStory }) {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const animate = settings.animationsEnabled;

  const [currentNodeId, setCurrentNodeId] = useState(
    () => story?.current_node_id || story?.root_node?.id || null
  );
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [showHistory, setShowHistory] = useState(false);

  const activeNodeId = currentNodeId || story?.current_node_id || story?.root_node?.id;
  const currentNode = activeNodeId && story?.all_nodes ? story.all_nodes[activeNodeId] : null;
  const isEnding = Boolean(currentNode?.is_ending);
  const isWinningEnding = Boolean(currentNode?.is_winning_ending);
  const options =
    !isEnding && currentNode?.options && currentNode.options.length > 0
      ? currentNode.options
      : [];

  const historyList = story.history || [];
  const currentChapter = Math.max(historyList.length, 1);
  const totalNodes = story?.all_nodes ? Object.keys(story.all_nodes).length : 4;
  const progressPercent = isEnding
    ? 100
    : Math.min(92, Math.round((currentChapter / Math.max(totalNodes * 0.45, 4)) * 100));

  const chooseOption = async (option, index) => {
    if (submitting || !activeNodeId) return;
    setSubmitting(true);
    setSelectedChoiceIdx(index);
    setActionError(null);
    playUiSound("choice", settings.soundEnabled);

    try {
      const response = await storyApi.chooseOption(story.id, {
        node_id: activeNodeId,
        option_index: index,
        option_text: option.text,
        target_node_id: option.node_id ?? null,
      });

      const updatedStory = response.data;
      if (onStoryUpdated) {
        onStoryUpdated(updatedStory);
      }
      setCurrentNodeId(updatedStory.current_node_id);

      const nextNode = updatedStory.all_nodes?.[updatedStory.current_node_id];
      if (nextNode?.is_winning_ending) {
        playUiSound("victory", settings.soundEnabled);
      }
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not process your choice. Please try again."));
    } finally {
      setSubmitting(false);
      setSelectedChoiceIdx(null);
    }
  };

  const restartStory = async () => {
    if (submitting) return;
    setSubmitting(true);
    setActionError(null);
    playUiSound("click", settings.soundEnabled);

    try {
      const response = await storyApi.restartStory(story.id);
      const updatedStory = response.data;
      if (onStoryUpdated) {
        onStoryUpdated(updatedStory);
      }
      setCurrentNodeId(updatedStory.root_node.id);
    } catch (err) {
      setActionError(getErrorMessage(err, "Failed to restart story."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="story-game">
      <div className="story-illustration-banner">
        <img
          src={`${import.meta.env.BASE_URL}image/scene-chronicle.jpg`}
          alt={story.title}
          className="story-banner-img"
        />
        <div className="story-banner-scrim" />
        <div className="story-banner-overlay">
          <div className="story-meta-row">
            <span className="meta-pill">{story.genre || "Fantasy"}</span>
            {story.difficulty && <span className="meta-pill">{story.difficulty}</span>}
            {story.character_name && (
              <span className="meta-pill">{story.character_name}</span>
            )}
          </div>
          <h2>{story.title}</h2>
          {story.environment && (
            <p className="story-setting">{story.environment}</p>
          )}
        </div>
      </div>

      <div className="chapter-progress-bar-wrap">
        <div className="chapter-progress-meta">
          <span className="chapter-label">
            Chapter {String(currentChapter).padStart(2, "0")}
          </span>
          <span className="chapter-percent">{progressPercent}%</span>
        </div>
        <div className="chapter-progress-track">
          <motion.div
            className="chapter-progress-fill"
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: animate ? 0.35 : 0, ease: EASE_OUT_EXPO }}
          />
        </div>
      </div>

      {actionError && (
        <div className="error-message" role="alert">
          <p>{actionError}</p>
        </div>
      )}

      <div className="story-content">
        <AnimatePresence mode="wait">
          {currentNode && (
            <motion.div
              key={activeNodeId}
              className="story-node"
              initial={animate ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={animate ? { opacity: 0, y: -6 } : undefined}
              transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            >
              <MangaReader
                key={activeNodeId}
                story={story}
                node={currentNode}
                chapterNumber={currentChapter}
              />

              {isEnding ? (
                <div
                  className={`story-ending ${
                    isWinningEnding ? "winning-ending" : "neutral-ending"
                  }`}
                >
                  <div className="ending-icon">
                    {isWinningEnding ? (
                      <Award size={20} strokeWidth={1.5} />
                    ) : (
                      <Flag size={20} strokeWidth={1.5} />
                    )}
                  </div>
                  <h3>{isWinningEnding ? "Triumphant Ending" : "The End"}</h3>
                  <p>
                    {isWinningEnding
                      ? "You navigated the perils and reached a winning conclusion."
                      : "Your journey has reached its conclusion. Restart to explore another path."}
                  </p>
                </div>
              ) : (
                <div className="story-options">
                  <h3>Choose your next move</h3>
                  <div className="decision-cards-grid">
                    {options.map((option, index) => {
                      const letter = DECISION_LETTERS[index] || String(index + 1);
                      const isSelected = selectedChoiceIdx === index;

                      return (
                        <motion.button
                          key={`${activeNodeId}-${index}`}
                          type="button"
                          onClick={() => chooseOption(option, index)}
                          className={`decision-card ${isSelected ? "selected" : ""}`}
                          disabled={submitting}
                          whileHover={animate && !submitting ? { y: -2 } : undefined}
                          whileTap={animate && !submitting ? { scale: 0.98 } : undefined}
                        >
                          <div className="decision-card-top">
                            <span className="decision-letter">{letter}</span>
                            <ChevronRight
                              size={16}
                              strokeWidth={1.5}
                              className="option-chevron"
                            />
                          </div>
                          <span className="decision-text">{option.text}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                  {submitting && (
                    <p className="submitting-note">Generating next manga chapter...</p>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="story-controls">
          <button
            type="button"
            onClick={restartStory}
            className="secondary-btn"
            disabled={submitting}
          >
            <RotateCcw size={16} strokeWidth={1.5} />
            Restart
          </button>

          <button
            type="button"
            onClick={() => {
              playUiSound("click", settings.soundEnabled);
              setShowHistory((prev) => !prev);
            }}
            className="secondary-btn"
          >
            <History size={16} strokeWidth={1.5} />
            {showHistory ? "Hide history" : `History (${historyList.length})`}
          </button>

          {onNewStory && (
            <button type="button" onClick={onNewStory} className="primary-btn">
              <Plus size={16} strokeWidth={1.5} />
              New story
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playUiSound("click", settings.soundEnabled);
              navigate("/stories");
            }}
            className="ghost-btn"
          >
            <Library size={16} strokeWidth={1.5} />
            My Stories
          </button>
        </div>

        <AnimatePresence>
          {showHistory && historyList.length > 0 && (
            <motion.aside
              className="story-history-panel"
              initial={animate ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={animate ? { opacity: 0, y: 4 } : undefined}
              transition={{ duration: 0.2 }}
            >
              <h3>Chronicle log</h3>
              <ol className="history-timeline">
                {historyList.map((entry) => (
                  <li key={entry.id} className="history-item">
                    <span className="history-step">
                      Ch. {String(entry.step_number).padStart(2, "0")}
                    </span>
                    <span className="history-choice">{entry.choice_text}</span>
                  </li>
                ))}
              </ol>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}

export default StoryGame;
