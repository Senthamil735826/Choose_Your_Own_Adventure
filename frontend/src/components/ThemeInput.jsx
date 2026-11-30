import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useSettings } from "../context/SettingsContext.jsx";
import { PageTransition } from "./MotionPrimitives.jsx";
import { playUiSound } from "../utils/sound.js";

const GENRES = [
  "Fantasy",
  "Adventure",
  "Mystery",
  "Horror",
  "Science Fiction",
  "Romance",
  "Thriller",
  "Historical",
  "Superhero",
  "Detective",
  "Cyberpunk",
];

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

const QUICK_THEMES = [
  "A lost underwater kingdom",
  "A cursed clockwork mansion",
  "First contact on Europa",
  "A rogue airship heist",
];

function ThemeInput({ onSubmit, disabled = false, initialValues = null }) {
  const [searchParams] = useSearchParams();
  const initialGenre = searchParams.get("genre");
  const { settings } = useSettings();
  const animate = settings.animationsEnabled;

  const [title, setTitle] = useState(initialValues?.title || "");
  const [genre, setGenre] = useState(
    initialValues?.genre ||
      (initialGenre && GENRES.includes(initialGenre) ? initialGenre : "Fantasy")
  );
  const [theme, setTheme] = useState(initialValues?.theme || "");
  const [characterName, setCharacterName] = useState(
    initialValues?.character_name || ""
  );
  const [characterPersonality, setCharacterPersonality] = useState(
    initialValues?.character_personality || ""
  );
  const [environment, setEnvironment] = useState(
    initialValues?.environment || ""
  );
  const [difficulty, setDifficulty] = useState(
    initialValues?.difficulty || "Medium"
  );
  const [customInstructions, setCustomInstructions] = useState(
    initialValues?.custom_instructions || ""
  );
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!theme.trim()) {
      setError("Please enter a story theme or premise to begin.");
      return;
    }

    playUiSound("choice", settings.soundEnabled);
    setError("");
    onSubmit({
      title: title.trim() || null,
      genre,
      theme: theme.trim(),
      character_name: characterName.trim() || null,
      character_personality: characterPersonality.trim() || null,
      environment: environment.trim() || null,
      difficulty,
      custom_instructions: customInstructions.trim() || null,
    });
  };

  return (
    <PageTransition className="theme-input-container">
      <div className="form-header">
        <h2>Configure your adventure</h2>
        <p>Define the world, protagonist, and stakes for your branching narrative.</p>
      </div>

      <form onSubmit={handleSubmit} className="story-config-form">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="story-title">Story title</label>
            <input
              id="story-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Echoes of the Sunken Spire"
              disabled={disabled}
            />
          </div>

          <div className="form-field">
            <label htmlFor="story-genre">Genre</label>
            <select
              id="story-genre"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              disabled={disabled}
            >
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="story-theme">
            Core premise <span className="required-mark">*</span>
          </label>
          <input
            id="story-theme"
            type="text"
            value={theme}
            onChange={(e) => {
              setTheme(e.target.value);
              if (error) setError("");
            }}
            placeholder="A clockmaker discovers a portal hidden inside an antique grandfather clock"
            className={error ? "error" : ""}
            disabled={disabled}
          />
          {error && <p className="error-text">{error}</p>}

          <div className="quick-themes">
            <span className="quick-themes-label">Prompts</span>
            {QUICK_THEMES.map((sample) => (
              <button
                key={sample}
                type="button"
                className="chip-btn"
                onClick={() => {
                  playUiSound("click", settings.soundEnabled);
                  setTheme(sample);
                  setError("");
                }}
                disabled={disabled}
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="character-name">Main character</label>
            <input
              id="character-name"
              type="text"
              value={characterName}
              onChange={(e) => setCharacterName(e.target.value)}
              placeholder="Lyra Vance"
              disabled={disabled}
            />
          </div>

          <div className="form-field">
            <label htmlFor="character-personality">Personality</label>
            <input
              id="character-personality"
              type="text"
              value={characterPersonality}
              onChange={(e) => setCharacterPersonality(e.target.value)}
              placeholder="Clever, cautious, fiercely loyal"
              disabled={disabled}
            />
          </div>
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="story-environment">Setting</label>
            <input
              id="story-environment"
              type="text"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              placeholder="Fog-shrouded Victorian harbor"
              disabled={disabled}
            />
          </div>

          <div className="form-field">
            <label htmlFor="story-difficulty">Complexity</label>
            <select
              id="story-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              disabled={disabled}
            >
              {DIFFICULTIES.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="custom-instructions">Custom instructions</label>
          <textarea
            id="custom-instructions"
            rows={3}
            value={customInstructions}
            onChange={(e) => setCustomInstructions(e.target.value)}
            placeholder="Specific twists, companions, or tone preferences"
            disabled={disabled}
          />
        </div>

        <motion.button
          type="submit"
          className="primary-btn generate-btn"
          disabled={disabled}
          whileHover={animate && !disabled ? { y: -1 } : undefined}
          whileTap={animate && !disabled ? { scale: 0.99 } : undefined}
        >
          <Sparkles size={17} strokeWidth={1.5} />
          {disabled ? "Generating story" : "Generate interactive story"}
        </motion.button>
      </form>
    </PageTransition>
  );
}

export default ThemeInput;
