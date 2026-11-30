import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  RefreshCw,
  User,
  BookOpen,
  Columns,
  Rows,
  ImageOff,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext.jsx";
import { EASE_OUT_EXPO } from "../utils/motion.js";
import { resolveBackendAssetUrl, storyApi } from "../util.js";
import { playUiSound } from "../utils/sound.js";

function buildFallbackPanels(node) {
  if (!node?.content) return [];
  const sentences = node.content
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks = sentences.length > 0 ? sentences.slice(0, 4) : [node.content];
  const angles = [
    "Wide cinematic shot",
    "Medium shot",
    "Dramatic close-up",
    "Over-the-shoulder shot",
  ];
  return chunks.map((text, idx) => ({
    panel_number: idx + 1,
    camera_angle: angles[idx % angles.length],
    visual_description: text,
    narration: text,
    dialogue_speaker: null,
    dialogue: null,
    dialogue_type: "speech",
    sfx: null,
    effect: idx === 0 ? "screentone" : "none",
    image_url: null,
  }));
}

function MangaReader({ story, node, chapterNumber }) {
  const { settings, updateSettings } = useSettings();
  const animate = settings.animationsEnabled;
  const readingMode = settings.readingMode;
  const layoutMode = settings.layoutMode;

  const [pageIndex, setPageIndex] = useState(0);
  const [zoomPanel, setZoomPanel] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [panelImages, setPanelImages] = useState({});
  const requestedKeysRef = useRef(new Set());

  const panels = useMemo(() => {
    if (node?.panels && node.panels.length > 0) {
      return node.panels;
    }
    return buildFallbackPanels(node);
  }, [node]);

  useEffect(() => {
    if (!story?.id || !node?.id || panels.length === 0) return;
    let active = true;

    panels.forEach((panel, idx) => {
      const key = `${node.id}-${idx}-${readingMode}`;
      if (requestedKeysRef.current.has(key)) {
        return;
      }
      requestedKeysRef.current.add(key);

      storyApi
        .generatePanelImage(story.id, node.id, idx, readingMode)
        .then((res) => {
          if (!active) return;
          const data = res.data;
          setPanelImages((prev) => ({
            ...prev,
            [key]: {
              status: data.status === "ready" ? "ready" : "unavailable",
              url: data.image_url || null,
              error: data.error || null,
            },
          }));
        })
        .catch(() => {
          if (!active) return;
          setPanelImages((prev) => ({
            ...prev,
            [key]: {
              status: "unavailable",
              url: null,
              error: "Unable to reach image generation service.",
            },
          }));
        });
    });

    return () => {
      active = false;
    };
  }, [story?.id, node?.id, panels, readingMode]);

  const retryPanelImage = (idx) => {
    if (!story?.id || !node?.id) return;
    const key = `${node.id}-${idx}-${readingMode}`;
    playUiSound("click", settings.soundEnabled);
    setPanelImages((prev) => ({
      ...prev,
      [key]: { status: "loading", url: null, error: null },
    }));
    storyApi
      .generatePanelImage(story.id, node.id, idx, readingMode)
      .then((res) => {
        const data = res.data;
        setPanelImages((prev) => ({
          ...prev,
          [key]: {
            status: data.status === "ready" ? "ready" : "unavailable",
            url: data.image_url || null,
            error: data.error || null,
          },
        }));
      })
      .catch(() => {
        setPanelImages((prev) => ({
          ...prev,
          [key]: {
            status: "unavailable",
            url: null,
            error: "Unable to reach image generation service.",
          },
        }));
      });
  };

  const panelsPerPage = 2;
  const totalPages = Math.max(1, Math.ceil(panels.length / panelsPerPage));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const visiblePanels =
    layoutMode === "paged"
      ? panels.slice(safePageIndex * panelsPerPage, (safePageIndex + 1) * panelsPerPage)
      : panels;

  const charProfile = story?.character_profile;

  return (
    <div className={`manga-reader mode-${readingMode}`}>
      <div className="manga-chapter-bar">
        <div className="manga-chapter-heading">
          <span className="chapter-tag">
            CHAPTER {String(chapterNumber).padStart(2, "0")}
          </span>
          <h3>{node?.chapter_title || story.title}</h3>
        </div>

        <div className="manga-toolbar">
          {charProfile && (
            <button
              type="button"
              className="secondary-btn compact-btn"
              onClick={() => {
                playUiSound("click", settings.soundEnabled);
                setShowProfile((p) => !p);
              }}
            >
              <User size={15} strokeWidth={1.5} />
              Character sheet
            </button>
          )}

          <button
            type="button"
            className="secondary-btn compact-btn"
            onClick={() => {
              playUiSound("click", settings.soundEnabled);
              updateSettings({
                readingMode:
                  readingMode === "classic_manga" ? "color_manhwa" : "classic_manga",
              });
            }}
            title="Switch between Classic Manga and Color Manhwa"
          >
            <BookOpen size={15} strokeWidth={1.5} />
            {readingMode === "classic_manga" ? "Classic Manga" : "Color Manhwa"}
          </button>

          <button
            type="button"
            className="secondary-btn compact-btn"
            onClick={() => {
              playUiSound("click", settings.soundEnabled);
              updateSettings({
                layoutMode: layoutMode === "vertical" ? "paged" : "vertical",
              });
            }}
            title="Switch reading layout"
          >
            {layoutMode === "vertical" ? (
              <>
                <Rows size={15} strokeWidth={1.5} />
                Vertical
              </>
            ) : (
              <>
                <Columns size={15} strokeWidth={1.5} />
                Paged
              </>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showProfile && charProfile && (
          <motion.div
            className="character-sheet-panel"
            initial={animate ? { opacity: 0, y: -6 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={animate ? { opacity: 0, y: -6 } : undefined}
            transition={{ duration: 0.2 }}
          >
            <h4>Character continuity reference</h4>
            <div className="character-sheet-grid">
              {charProfile.name && (
                <div>
                  <span className="sheet-label">Name</span>
                  <span>{charProfile.name}</span>
                </div>
              )}
              {charProfile.appearance && (
                <div>
                  <span className="sheet-label">Appearance</span>
                  <span>{charProfile.appearance}</span>
                </div>
              )}
              {charProfile.hairstyle && (
                <div>
                  <span className="sheet-label">Hairstyle</span>
                  <span>{charProfile.hairstyle}</span>
                </div>
              )}
              {charProfile.clothing && (
                <div>
                  <span className="sheet-label">Clothing</span>
                  <span>{charProfile.clothing}</span>
                </div>
              )}
              {charProfile.accessories && (
                <div>
                  <span className="sheet-label">Accessories</span>
                  <span>{charProfile.accessories}</span>
                </div>
              )}
              {charProfile.relationships && (
                <div>
                  <span className="sheet-label">Relationships</span>
                  <span>{charProfile.relationships}</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`comic-panels-flow layout-${layoutMode}`}>
        {visiblePanels.map((panel, localIdx) => {
          const globalIdx =
            layoutMode === "paged" ? safePageIndex * panelsPerPage + localIdx : localIdx;
          const stateKey = `${node.id}-${globalIdx}-${readingMode}`;
          const imgState = panelImages[stateKey] || {
            status: panel.image_url ? "ready" : "loading",
            url: panel.image_url || null,
            error: null,
          };
          const resolvedUrl = resolveBackendAssetUrl(imgState.url);

          return (
            <motion.article
              key={`${node.id}-panel-${globalIdx}`}
              className={`comic-panel effect-${panel.effect || "none"} ${
                globalIdx === 0 ? "panel-wide" : ""
              }`}
              initial={animate ? { opacity: 0, y: 14 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.32,
                delay: animate ? localIdx * 0.07 : 0,
                ease: EASE_OUT_EXPO,
              }}
            >
              <div className="panel-artwork-stage">
                {imgState.status === "loading" && (
                  <div className="panel-loading-skeleton">
                    <div className="spinner" />
                    <span>Illustrating panel {panel.panel_number || globalIdx + 1}...</span>
                  </div>
                )}

                {imgState.status === "ready" && resolvedUrl && (
                  <>
                    <img
                      src={resolvedUrl}
                      alt={panel.visual_description || `Panel ${globalIdx + 1}`}
                      className="panel-illustration-img"
                      onClick={() => setZoomPanel({ ...panel, resolvedUrl })}
                    />
                    <button
                      type="button"
                      className="panel-zoom-btn"
                      onClick={() => setZoomPanel({ ...panel, resolvedUrl })}
                      aria-label="Zoom panel artwork"
                      title="Zoom illustration"
                    >
                      <Maximize2 size={15} strokeWidth={1.5} />
                    </button>
                  </>
                )}

                {imgState.status === "unavailable" && (
                  <div className="panel-storyboard-frame">
                    <div className="panel-storyboard-top">
                      <span className="camera-badge">
                        Panel {String(panel.panel_number || globalIdx + 1).padStart(2, "0")} —{" "}
                        {panel.camera_angle}
                      </span>
                      <button
                        type="button"
                        className="panel-retry-btn"
                        onClick={() => retryPanelImage(globalIdx)}
                        title="Retry AI panel illustration"
                      >
                        <RefreshCw size={13} strokeWidth={1.5} />
                        Retry art
                      </button>
                    </div>
                    <p className="panel-visual-desc">{panel.visual_description}</p>
                    {imgState.error && (
                      <p className="panel-art-note">
                        <ImageOff size={13} strokeWidth={1.5} />
                        {imgState.error}
                      </p>
                    )}
                  </div>
                )}

                {panel.sfx && (
                  <div className="comic-sfx" aria-label={`Sound effect: ${panel.sfx}`}>
                    {panel.sfx}
                  </div>
                )}
              </div>

              {panel.narration && (
                <div className="comic-narration-box">
                  <p>{panel.narration}</p>
                </div>
              )}

              {panel.dialogue && (
                <div
                  className={`comic-bubble ${
                    panel.dialogue_type === "thought" ? "thought-bubble" : "speech-bubble"
                  }`}
                >
                  {panel.dialogue_speaker && (
                    <span className="bubble-speaker">{panel.dialogue_speaker}</span>
                  )}
                  <p>{panel.dialogue}</p>
                </div>
              )}
            </motion.article>
          );
        })}
      </div>

      {layoutMode === "paged" && totalPages > 1 && (
        <div className="comic-page-nav">
          <button
            type="button"
            className="secondary-btn"
            disabled={safePageIndex === 0}
            onClick={() => {
              playUiSound("click", settings.soundEnabled);
              setPageIndex((p) => Math.max(0, p - 1));
            }}
          >
            <ChevronLeft size={16} strokeWidth={1.5} />
            Previous page
          </button>

          <span className="page-counter">
            Page {safePageIndex + 1} / {totalPages}
          </span>

          <button
            type="button"
            className="secondary-btn"
            disabled={safePageIndex >= totalPages - 1}
            onClick={() => {
              playUiSound("click", settings.soundEnabled);
              setPageIndex((p) => Math.min(totalPages - 1, p + 1));
            }}
          >
            Next page
            <ChevronRight size={16} strokeWidth={1.5} />
          </button>
        </div>
      )}

      <AnimatePresence>
        {zoomPanel && (
          <motion.div
            className="modal-backdrop"
            initial={animate ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={animate ? { opacity: 0 } : undefined}
            onClick={() => setZoomPanel(null)}
          >
            <motion.div
              className="zoom-modal-card"
              initial={animate ? { scale: 0.96, opacity: 0 } : false}
              animate={{ scale: 1, opacity: 1 }}
              exit={animate ? { scale: 0.96, opacity: 0 } : undefined}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="icon-btn zoom-close-btn"
                onClick={() => setZoomPanel(null)}
                aria-label="Close zoom view"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
              <img
                src={zoomPanel.resolvedUrl}
                alt={zoomPanel.visual_description}
                className={`zoom-modal-img mode-${readingMode}`}
              />
              {(zoomPanel.narration || zoomPanel.dialogue) && (
                <div className="zoom-modal-caption">
                  {zoomPanel.narration && <p>{zoomPanel.narration}</p>}
                  {zoomPanel.dialogue && (
                    <p className="zoom-dialogue">
                      <strong>{zoomPanel.dialogue_speaker || "Character"}:</strong>{" "}
                      {zoomPanel.dialogue}
                    </p>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default MangaReader;
