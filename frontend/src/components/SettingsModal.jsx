import { motion, AnimatePresence } from "framer-motion";
import { Moon, Sun, Sparkles, Volume2, VolumeX, X, RotateCcw, BookOpen, Columns } from "lucide-react";
import { useSettings } from "../context/SettingsContext.jsx";
import { playUiSound } from "../utils/sound.js";

function SettingsModal({ isOpen, onClose }) {
  const { settings, updateSettings, resetSettings } = useSettings();
  const animate = settings.animationsEnabled;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-backdrop"
          initial={animate ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          exit={animate ? { opacity: 0 } : undefined}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
        >
          <motion.div
            className="modal-card"
            initial={animate ? { opacity: 0, y: 12, scale: 0.98 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={animate ? { opacity: 0, y: 8, scale: 0.98 } : undefined}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2 id="settings-modal-title">Preferences</h2>
                <p className="modal-subtitle">Customize appearance, motion, and audio</p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label="Close settings"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <div className="settings-list">
              <div className="setting-row">
                <div className="setting-info">
                  <span className="setting-icon">
                    {settings.theme === "dark" ? (
                      <Moon size={18} strokeWidth={1.5} />
                    ) : (
                      <Sun size={18} strokeWidth={1.5} />
                    )}
                  </span>
                  <div>
                    <div className="setting-label">Appearance</div>
                    <div className="setting-desc">
                      Switch between midnight dark and warm parchment light
                    </div>
                  </div>
                </div>
                <div className="segmented-control" role="group" aria-label="Theme">
                  <button
                    type="button"
                    className={`segment-btn ${settings.theme === "dark" ? "active" : ""}`}
                    onClick={() => {
                      updateSettings({ theme: "dark" });
                      playUiSound("click", settings.soundEnabled);
                    }}
                  >
                    Dark
                  </button>
                  <button
                    type="button"
                    className={`segment-btn ${settings.theme === "light" ? "active" : ""}`}
                    onClick={() => {
                      updateSettings({ theme: "light" });
                      playUiSound("click", settings.soundEnabled);
                    }}
                  >
                    Light
                  </button>
                </div>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <span className="setting-icon">
                    <Sparkles size={18} strokeWidth={1.5} />
                  </span>
                  <div>
                    <div className="setting-label">Motion and transitions</div>
                    <div className="setting-desc">
                      Page transitions, staggered cards, and ambient particles
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.animationsEnabled}
                  className={`toggle-switch ${settings.animationsEnabled ? "on" : ""}`}
                  onClick={() => {
                    const next = !settings.animationsEnabled;
                    updateSettings({ animationsEnabled: next });
                    playUiSound("click", settings.soundEnabled);
                  }}
                >
                  <span className="toggle-thumb" />
                </button>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <span className="setting-icon">
                    {settings.soundEnabled ? (
                      <Volume2 size={18} strokeWidth={1.5} />
                    ) : (
                      <VolumeX size={18} strokeWidth={1.5} />
                    )}
                  </span>
                  <div>
                    <div className="setting-label">Sound effects</div>
                    <div className="setting-desc">
                      Subtle chimes when selecting choices or reaching endings
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.soundEnabled}
                  className={`toggle-switch ${settings.soundEnabled ? "on" : ""}`}
                  onClick={() => {
                    const next = !settings.soundEnabled;
                    updateSettings({ soundEnabled: next });
                    if (next) playUiSound("choice", true);
                  }}
                >
                  <span className="toggle-thumb" />
                </button>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <span className="setting-icon">
                    <BookOpen size={18} strokeWidth={1.5} />
                  </span>
                  <div>
                    <div className="setting-label">Comic visual style</div>
                    <div className="setting-desc">
                      Classic B&amp;W Japanese manga ink or full-color fantasy manhwa
                    </div>
                  </div>
                </div>
                <div className="segmented-control" role="group" aria-label="Comic style">
                  <button
                    type="button"
                    className={`segment-btn ${settings.readingMode === "classic_manga" ? "active" : ""}`}
                    onClick={() => {
                      updateSettings({ readingMode: "classic_manga" });
                      playUiSound("click", settings.soundEnabled);
                    }}
                  >
                    Manga
                  </button>
                  <button
                    type="button"
                    className={`segment-btn ${settings.readingMode === "color_manhwa" ? "active" : ""}`}
                    onClick={() => {
                      updateSettings({ readingMode: "color_manhwa" });
                      playUiSound("click", settings.soundEnabled);
                    }}
                  >
                    Manhwa
                  </button>
                </div>
              </div>

              <div className="setting-row">
                <div className="setting-info">
                  <span className="setting-icon">
                    <Columns size={18} strokeWidth={1.5} />
                  </span>
                  <div>
                    <div className="setting-label">Reader layout</div>
                    <div className="setting-desc">
                      Vertical webtoon scroll or page-by-page comic spread
                    </div>
                  </div>
                </div>
                <div className="segmented-control" role="group" aria-label="Reader layout">
                  <button
                    type="button"
                    className={`segment-btn ${settings.layoutMode === "vertical" ? "active" : ""}`}
                    onClick={() => {
                      updateSettings({ layoutMode: "vertical" });
                      playUiSound("click", settings.soundEnabled);
                    }}
                  >
                    Scroll
                  </button>
                  <button
                    type="button"
                    className={`segment-btn ${settings.layoutMode === "paged" ? "active" : ""}`}
                    onClick={() => {
                      updateSettings({ layoutMode: "paged" });
                      playUiSound("click", settings.soundEnabled);
                    }}
                  >
                    Paged
                  </button>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="ghost-btn"
                onClick={() => {
                  resetSettings();
                  playUiSound("click", false);
                }}
              >
                <RotateCcw size={16} strokeWidth={1.5} />
                Reset defaults
              </button>
              <button
                type="button"
                className="primary-btn"
                onClick={onClose}
              >
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default SettingsModal;
