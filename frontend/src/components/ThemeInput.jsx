import { useState } from "react";
import { useSearchParams } from "react-router-dom";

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

function ThemeInput({ onSubmit, disabled = false }) {
  const [searchParams] = useSearchParams();
  const initialGenre = searchParams.get("genre");

  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState(
    initialGenre && GENRES.includes(initialGenre) ? initialGenre : "Fantasy"
  );
  const [theme, setTheme] = useState("");
  const [characterName, setCharacterName] = useState("");
  const [characterPersonality, setCharacterPersonality] = useState("");
  const [environment, setEnvironment] = useState("");
  const [difficulty, setDifficulty] = useState("Medium");
  const [customInstructions, setCustomInstructions] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!theme.trim()) {
      setError("Please enter a story theme or premise to begin.");
      return;
    }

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
    <div className="theme-input-container">
      <h2>Configure Your Adventure</h2>
      <p>Customize the world, hero, and stakes—then let StoryVerse AI bring it to life.</p>

      <form onSubmit={handleSubmit} className="story-config-form">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="story-title">Story Title (Optional)</label>
            <input
              id="story-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Echoes of the Sunken Spire"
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
            Story Theme / Core Premise <span className="required-mark">*</span>
          </label>
          <input
            id="story-theme"
            type="text"
            value={theme}
            onChange={(e) => {
              setTheme(e.target.value);
              if (error) setError("");
            }}
            placeholder="e.g. A clockmaker discovers a portal hidden inside an antique grandfather clock"
            className={error ? "error" : ""}
            disabled={disabled}
          />
          {error && <p className="error-text">{error}</p>}

          <div className="quick-themes">
            <span>Ideas:</span>
            {QUICK_THEMES.map((sample) => (
              <button
                key={sample}
                type="button"
                className="chip-btn"
                onClick={() => {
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
            <label htmlFor="character-name">Main Character Name</label>
            <input
              id="character-name"
              type="text"
              value={characterName}
              onChange={(e) => setCharacterName(e.target.value)}
              placeholder="e.g. Lyra Vance"
              disabled={disabled}
            />
          </div>

          <div className="form-field">
            <label htmlFor="character-personality">Character Personality</label>
            <input
              id="character-personality"
              type="text"
              value={characterPersonality}
              onChange={(e) => setCharacterPersonality(e.target.value)}
              placeholder="e.g. Clever, cautious, fiercely loyal"
              disabled={disabled}
            />
          </div>
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="story-environment">Environment / Setting</label>
            <input
              id="story-environment"
              type="text"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              placeholder="e.g. Fog-shrouded Victorian harbor"
              disabled={disabled}
            />
          </div>

          <div className="form-field">
            <label htmlFor="story-difficulty">Complexity / Difficulty</label>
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
          <label htmlFor="custom-instructions">Additional Custom Instructions (Optional)</label>
          <textarea
            id="custom-instructions"
            rows={3}
            value={customInstructions}
            onChange={(e) => setCustomInstructions(e.target.value)}
            placeholder="Any specific twists, companions, or tone preferences..."
            disabled={disabled}
          />
        </div>

        <button type="submit" className="generate-btn" disabled={disabled}>
          {disabled ? "Generating..." : "Generate Interactive Story"}
        </button>
      </form>
    </div>
  );
}

export default ThemeInput;
