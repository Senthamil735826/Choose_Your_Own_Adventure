import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Compass,
  GitBranch,
  Flame,
  Rocket,
  Search,
  Shield,
  Sword,
  Cpu,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext.jsx";
import { EASE_OUT_EXPO } from "../utils/motion.js";
import { PageTransition } from "./MotionPrimitives.jsx";
import { playUiSound } from "../utils/sound.js";

const FEATURE_HIGHLIGHTS = [
  {
    icon: GitBranch,
    title: "Endless Paths",
    description:
      "Every story branches into distinct scenes shaped by your character, setting, and stakes.",
  },
  {
    icon: Compass,
    title: "Your Choices",
    description:
      "Make meaningful decisions that carry forward through the narrative without losing continuity.",
  },
  {
    icon: BookOpen,
    title: "Unique Endings",
    description:
      "Discover triumphant victories or dramatic conclusions, and replay to explore alternate fates.",
  },
];

const FEATURED_CATEGORIES = [
  {
    genre: "Fantasy",
    icon: Sword,
    description: "Ancient prophecies, enchanted realms, and mythical quests.",
  },
  {
    genre: "Science Fiction",
    icon: Rocket,
    description: "Deep space expeditions, orbital stations, and distant worlds.",
  },
  {
    genre: "Mystery",
    icon: Search,
    description: "Hidden clues, locked-room puzzles, and gripping twists.",
  },
  {
    genre: "Horror",
    icon: Flame,
    description: "Haunted manors, eerie whispers, and survival choices.",
  },
  {
    genre: "Adventure",
    icon: Compass,
    description: "Lost temples, uncharted islands, and daring escapes.",
  },
  {
    genre: "Cyberpunk",
    icon: Cpu,
    description: "Neon megacities, rogue hackers, and corporate intrigue.",
  },
];

function LandingPage() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const animate = settings.animationsEnabled;

  const handleStartAdventure = (genre) => {
    playUiSound("click", settings.soundEnabled);
    if (genre) {
      navigate(`/create?genre=${encodeURIComponent(genre)}`);
    } else {
      navigate("/create");
    }
  };

  return (
    <PageTransition className="landing-page">
      <section className="hero-scene">
        <div className="hero-media" aria-hidden="true">
          <img
            src={`${import.meta.env.BASE_URL}image/hero-fantasy.jpg`}
            alt=""
            className="hero-bg-image"
          />
          <div className="hero-scrim" />
        </div>

        <motion.div
          className="hero-content"
          initial={animate ? { opacity: 0, y: 16 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
        >
          <span className="hero-eyebrow">StoryVerse Interactive Fiction</span>
          <h1>Choose Your Own Adventure</h1>
          <p className="hero-subtitle">
            Craft a world, step into your hero&apos;s shoes, and shape an evolving
            story where every decision carves a different path.
          </p>

          <div className="hero-actions">
            <motion.button
              type="button"
              className="primary-btn hero-primary-btn"
              whileHover={animate ? { y: -1 } : undefined}
              whileTap={animate ? { scale: 0.98 } : undefined}
              onClick={() => handleStartAdventure()}
            >
              Start New Story
              <ArrowRight size={17} strokeWidth={1.75} />
            </motion.button>
            <motion.button
              type="button"
              className="secondary-btn hero-secondary-btn"
              whileHover={animate ? { y: -1 } : undefined}
              whileTap={animate ? { scale: 0.98 } : undefined}
              onClick={() => {
                playUiSound("click", settings.soundEnabled);
                navigate("/stories");
              }}
            >
              Browse Stories
            </motion.button>
          </div>
        </motion.div>
      </section>

      <section className="highlights-section">
        <div className="highlights-grid">
          {FEATURE_HIGHLIGHTS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                className="highlight-card"
                initial={animate ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: animate ? 0.08 * idx : 0,
                  ease: EASE_OUT_EXPO,
                }}
              >
                <div className="highlight-icon">
                  <Icon size={18} strokeWidth={1.5} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="categories-section">
        <div className="section-header">
          <h2>Explore story worlds</h2>
          <p>Select a genre to pre-configure your next adventure</p>
        </div>
        <div className="categories-grid">
          {FEATURED_CATEGORIES.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <motion.button
                key={cat.genre}
                type="button"
                className="category-card"
                initial={animate ? { opacity: 0, y: 10 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: animate ? 0.04 * idx : 0,
                  ease: EASE_OUT_EXPO,
                }}
                whileTap={animate ? { scale: 0.99 } : undefined}
                onClick={() => handleStartAdventure(cat.genre)}
              >
                <div className="category-card-top">
                  <span className="category-icon">
                    <Icon size={18} strokeWidth={1.5} />
                  </span>
                  <Shield size={14} strokeWidth={1.5} className="category-arrow" />
                </div>
                <h3>{cat.genre}</h3>
                <p>{cat.description}</p>
              </motion.button>
            );
          })}
        </div>
      </section>
    </PageTransition>
  );
}

export default LandingPage;
