import { motion } from "framer-motion";
import { useSettings } from "../context/SettingsContext.jsx";

function LoadingStatus({ theme, message }) {
  const { settings } = useSettings();
  const animate = settings.animationsEnabled;

  return (
    <div className="loading-screen">
      <div className="loading-backdrop" aria-hidden="true">
        <img
          src={`${import.meta.env.BASE_URL}image/scene-chronicle.jpg`}
          alt=""
          className="loading-bg-image"
        />
        <div className="loading-scrim" />
      </div>

      <motion.div
        className="loading-panel"
        initial={animate ? { opacity: 0, y: 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="loading-logo-wrap">
          <motion.img
            src={`${import.meta.env.BASE_URL}Round-icon.svg`}
            alt="StoryVerse"
            className="loading-logo"
            animate={animate ? { rotate: 360 } : undefined}
            transition={
              animate
                ? { duration: 10, repeat: Infinity, ease: "linear" }
                : undefined
            }
          />
        </div>

        <h2>{theme ? `Weaving "${theme}"` : "Opening Your Chronicle"}</h2>
        <p className="loading-info">
          {message || "Crafting your branching scenes and choices..."}
        </p>

        <div className="loading-progress-track" aria-label="Loading progress">
          <motion.div
            className="loading-progress-bar"
            animate={
              animate
                ? { x: ["-60%", "140%"] }
                : { x: "0%", width: "60%" }
            }
            transition={
              animate
                ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
                : undefined
            }
          />
        </div>
      </motion.div>
    </div>
  );
}

export default LoadingStatus;
