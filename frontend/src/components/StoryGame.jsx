import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getErrorMessage, storyApi } from "../util.js";

function StoryGame({ story, onStoryUpdated, onNewStory }) {
  const navigate = useNavigate();
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [showHistory, setShowHistory] = useState(false);

  const currentNodeId =
    selectedNodeId ?? story?.current_node_id ?? story?.root_node?.id ?? null;
  const currentNode =
    currentNodeId && story?.all_nodes ? story.all_nodes[currentNodeId] : null;

  const isEnding = Boolean(currentNode?.is_ending);
  const isWinningEnding = Boolean(currentNode?.is_winning_ending);
  const options =
    !isEnding && currentNode?.options?.length > 0 ? currentNode.options : [];

  const chooseOption = async (option, index) => {
    if (submitting || !currentNodeId) return;
    setSubmitting(true);
    setActionError(null);

    try {
      const response = await storyApi.chooseOption(story.id, {
        node_id: currentNodeId,
        option_index: index,
        option_text: option.text,
        target_node_id: option.node_id ?? null,
      });

      const updatedStory = response.data;
      if (onStoryUpdated) {
        onStoryUpdated(updatedStory);
      }
      setSelectedNodeId(updatedStory.current_node_id);
    } catch (err) {
      setActionError(
        getErrorMessage(err, "Could not process your choice. Please try again.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const restartStory = async () => {
    if (submitting) return;
    setSubmitting(true);
    setActionError(null);

    try {
      const response = await storyApi.restartStory(story.id);
      const updatedStory = response.data;
      if (onStoryUpdated) {
        onStoryUpdated(updatedStory);
      }
      setSelectedNodeId(updatedStory.root_node.id);
    } catch (err) {
      setActionError(getErrorMessage(err, "Failed to restart story."));
    } finally {
      setSubmitting(false);
    }
  };

  const historyList = story.history || [];
  const currentChapter = Math.max(historyList.length, 1);

  return (
    <div className="story-game">
      <header className="story-header">
        <div className="story-meta-badges">
          <span className="badge badge-genre">{story.genre || "Fantasy"}</span>
          {story.difficulty && <span className="badge">{story.difficulty}</span>}
          <span className="badge badge-chapter">Chapter {currentChapter}</span>
          {story.character_name && (
            <span className="badge">Hero: {story.character_name}</span>
          )}
        </div>
        <h2>{story.title}</h2>
        {story.environment && (
          <p className="story-setting">Setting: {story.environment}</p>
        )}
      </header>

      {actionError && (
        <div className="error-message" role="alert">
          <p>{actionError}</p>
        </div>
      )}

      <div className="story-content">
        {currentNode && (
          <div className="story-node">
            <p className="scene-text">{currentNode.content}</p>

            {isEnding ? (
              <div
                className={`story-ending ${
                  isWinningEnding ? "winning-ending" : "neutral-ending"
                }`}
              >
                <h3>{isWinningEnding ? "Victory! Congratulations" : "The End"}</h3>
                <p>
                  {isWinningEnding
                    ? "You reached a triumphant winning ending!"
                    : "Your adventure has reached its conclusion. Try another path to discover different endings!"}
                </p>
              </div>
            ) : (
              <div className="story-options">
                <h3>What will you do?</h3>
                <div className="options-list">
                  {options.map((option, index) => (
                    <button
                      key={`${currentNodeId}-${index}`}
                      onClick={() => chooseOption(option, index)}
                      className="option-btn"
                      disabled={submitting}
                    >
                      <span className="option-index">{index + 1}.</span>{" "}
                      {option.text}
                    </button>
                  ))}
                </div>
                {submitting && (
                  <p className="submitting-note">Advancing your adventure...</p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="story-controls">
          <button
            onClick={restartStory}
            className="reset-btn"
            disabled={submitting}
          >
            Restart Story
          </button>

          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            className="secondary-cta-btn"
          >
            {showHistory ? "Hide History" : `Story History (${historyList.length})`}
          </button>

          {onNewStory && (
            <button onClick={onNewStory} className="new-story-btn">
              New Story
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate("/stories")}
            className="secondary-cta-btn"
          >
            My Stories
          </button>
        </div>

        {showHistory && historyList.length > 0 && (
          <aside className="story-history-panel">
            <h3>Your Journey So Far</h3>
            <ol className="history-timeline">
              {historyList.map((entry) => (
                <li key={entry.id} className="history-item">
                  <span className="history-step">Chapter {entry.step_number}</span>
                  <span className="history-choice">{entry.choice_text}</span>
                </li>
              ))}
            </ol>
          </aside>
        )}
      </div>
    </div>
  );
}

export default StoryGame;
