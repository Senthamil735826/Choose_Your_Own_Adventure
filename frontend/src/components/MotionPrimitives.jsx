import { motion } from "framer-motion";
import { useSettings } from "../context/SettingsContext.jsx";
import { EASE_OUT_EXPO } from "../utils/motion.js";

export function PageTransition({ children, className = "" }) {
  const { settings } = useSettings();
  if (!settings.animationsEnabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
    >
      {children}
    </motion.div>
  );
}

export function AmbientBackdrop() {
  const { settings } = useSettings();
  if (!settings.animationsEnabled) {
    return null;
  }

  const particles = [
    { id: 1, left: "12%", top: "18%", size: 4, duration: 9, delay: 0 },
    { id: 2, left: "28%", top: "64%", size: 3, duration: 11, delay: 1.5 },
    { id: 3, left: "48%", top: "24%", size: 5, duration: 13, delay: 0.8 },
    { id: 4, left: "68%", top: "72%", size: 3, duration: 10, delay: 2.2 },
    { id: 5, left: "84%", top: "30%", size: 4, duration: 12, delay: 1.1 },
    { id: 6, left: "92%", top: "58%", size: 3, duration: 8, delay: 0.4 },
  ];

  return (
    <div className="ambient-backdrop" aria-hidden="true">
      {particles.map((p) => (
        <motion.span
          key={p.id}
          className="ambient-particle"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
          }}
          animate={{
            y: [-10, 10, -10],
            opacity: [0.18, 0.45, 0.18],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            ease: "easeInOut",
            delay: p.delay,
          }}
        />
      ))}
    </div>
  );
}
