import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  RefreshCw,
  ArrowLeft,
  Home,
  Wifi,
  WifiOff,
  ServerCrash,
  AlertCircle,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext.jsx";
import { EASE_OUT_EXPO } from "../utils/motion.js";
import { PageTransition } from "./MotionPrimitives.jsx";
import { storyApi } from "../util.js";
import { playUiSound } from "../utils/sound.js";

function ErrorRecovery({
  errorInfo,
  onRetry,
  onReturnToAdventure,
  retryLabel = "Retry Generation",
  returnLabel = "Return to Adventure",
  retrying = false,
  heading = "The Story Has Lost Its Connection",
  description = "Your adventure is still waiting. We couldn't connect to the story generation server. Let's restore the connection and continue your journey.",
}) {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const animate = settings.animationsEnabled;

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [serverStatus, setServerStatus] = useState(() =>
    typeof navigator !== "undefined" && !navigator.onLine
      ? "unreachable"
      : "checking"
  ); // checking | online | unreachable

  const verifyServerHealth = () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setServerStatus("unreachable");
      return;
    }

    setServerStatus("checking");
    storyApi
      .checkHealth()
      .then(() => setServerStatus("online"))
      .catch(() => setServerStatus("unreachable"));
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      verifyServerHealth();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setServerStatus("unreachable");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    let active = true;
    if (typeof navigator === "undefined" || navigator.onLine) {
      storyApi
        .checkHealth()
        .then(() => {
          if (active) setServerStatus("online");
        })
        .catch(() => {
          if (active) setServerStatus("unreachable");
        });
    }

    return () => {
      active = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleRetryClick = () => {
    if (retrying || !onRetry) return;
    playUiSound("click", settings.soundEnabled);
    verifyServerHealth();
    onRetry();
  };

  const statusText = !isOnline
    ? "Browser offline"
    : serverStatus === "checking"
    ? "Checking story server..."
    : serverStatus === "online"
    ? "Story server reachable"
    : "Story server unreachable";

  const statusTone = !isOnline || serverStatus === "unreachable"
    ? "offline"
    : serverStatus === "online"
    ? "online"
    : "checking";

  const detailsMessage =
    typeof errorInfo === "string"
      ? errorInfo
      : errorInfo?.message || "Unable to complete the request.";

  const errorCode =
    typeof errorInfo === "object" && errorInfo?.code ? errorInfo.code : null;
  const errorLabel =
    typeof errorInfo === "object" && errorInfo?.label
      ? errorInfo.label
      : "Connection Interrupted";

  return (
    <PageTransition className="error-recovery-shell">
      <div className="error-recovery-card" role="alert" aria-live="polite">
        <div className="error-recovery-visual">
          <div className="portal-glow-ring" aria-hidden="true" />
          <motion.div
            className="portal-frame"
            animate={animate ? { y: [-4, 4, -4] } : undefined}
            transition={
              animate
                ? { duration: 6, repeat: Infinity, ease: "easeInOut" }
                : undefined
            }
          >
            <img
              src={`${import.meta.env.BASE_URL}image/portal-error.jpg`}
              alt="Traveler standing beside a fractured magical portal"
              className="portal-illustration-img"
            />
          </motion.div>
        </div>

        <motion.div
          className="error-recovery-body"
          initial={animate ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
        >
          <div className="connection-status-row">
            <span className={`connection-pill status-${statusTone}`}>
              <span className="status-dot" aria-hidden="true" />
              {!isOnline ? (
                <WifiOff size={14} strokeWidth={1.5} />
              ) : serverStatus === "online" ? (
                <Wifi size={14} strokeWidth={1.5} />
              ) : (
                <ServerCrash size={14} strokeWidth={1.5} />
              )}
              <span>{statusText}</span>
            </span>

            {errorCode && (
              <span className="error-code-tag">
                {errorLabel} ({errorCode})
              </span>
            )}
          </div>

          <h2>{heading}</h2>
          <p className="recovery-description">{description}</p>

          <div className="recovery-detail-box">
            <AlertCircle size={16} strokeWidth={1.5} className="detail-icon" />
            <p>{detailsMessage}</p>
          </div>

          <div className="recovery-actions">
            {onRetry && (
              <motion.button
                type="button"
                className="primary-btn recovery-retry-btn"
                onClick={handleRetryClick}
                disabled={retrying}
                whileHover={animate && !retrying ? { y: -1 } : undefined}
                whileTap={animate && !retrying ? { scale: 0.98 } : undefined}
              >
                <RefreshCw
                  size={16}
                  strokeWidth={1.5}
                  className={retrying ? "spin-icon" : ""}
                />
                {retrying ? "Retrying..." : retryLabel}
              </motion.button>
            )}

            {onReturnToAdventure && (
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  playUiSound("click", settings.soundEnabled);
                  onReturnToAdventure();
                }}
                disabled={retrying}
              >
                <ArrowLeft size={16} strokeWidth={1.5} />
                {returnLabel}
              </button>
            )}

            <button
              type="button"
              className="ghost-btn"
              onClick={() => {
                playUiSound("click", settings.soundEnabled);
                navigate("/");
              }}
              disabled={retrying}
            >
              <Home size={16} strokeWidth={1.5} />
              Back to Home
            </button>
          </div>
        </motion.div>
      </div>
    </PageTransition>
  );
}

export default ErrorRecovery;
