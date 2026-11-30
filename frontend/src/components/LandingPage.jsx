import { useNavigate } from "react-router-dom";

const FEATURED_CATEGORIES = [
  {
    genre: "Fantasy",
    emoji: "🐉",
    description: "Ancient prophecies, enchanted realms, and mythical quests.",
  },
  {
    genre: "Science Fiction",
    emoji: "🚀",
    description: "Deep space expeditions, AI uprisings, and distant worlds.",
  },
  {
    genre: "Mystery",
    emoji: "🕵️",
    description: "Hidden clues, locked-room puzzles, and gripping twists.",
  },
  {
    genre: "Horror",
    emoji: "🕯️",
    description: "Haunted manors, eerie whispers, and survival choices.",
  },
  {
    genre: "Adventure",
    emoji: "🧭",
    description: "Lost temples, uncharted islands, and daring escapes.",
  },
  {
    genre: "Cyberpunk",
    emoji: "⚡",
    description: "Neon megacities, rogue hackers, and corporate intrigue.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Craft Your World",
    description:
      "Choose a genre, theme, protagonist, personality, and setting—or add your own custom twists.",
  },
  {
    step: "02",
    title: "AI Builds the Branching Plot",
    description:
      "Google Gemini generates an interactive narrative with consistent characters and meaningful stakes.",
  },
  {
    step: "03",
    title: "Shape Your Destiny",
    description:
      "Every decision alters the storyline, leading to distinct consequences and multiple possible endings.",
  },
];

function LandingPage() {
  const navigate = useNavigate();

  const handleStartAdventure = (genre) => {
    if (genre) {
      navigate(`/create?genre=${encodeURIComponent(genre)}`);
    } else {
      navigate("/create");
    }
  };

  return (
    <div className="landing-page">
      <section className="hero-section">
        <div className="hero-badge">AI-Powered Interactive Fiction</div>
        <h1>Step Inside Your Own Living Story</h1>
        <p className="hero-subtitle">
          StoryVerse transforms your ideas into branching, playable adventures.
          Define your hero, shape the world, and make choices that truly matter.
        </p>
        <div className="hero-actions">
          <button
            className="primary-cta-btn"
            onClick={() => handleStartAdventure()}
          >
            Start Your Adventure
          </button>
          <button
            className="secondary-cta-btn"
            onClick={() => navigate("/stories")}
          >
            Browse My Stories
          </button>
        </div>
      </section>

      <section className="categories-section">
        <div className="section-header">
          <h2>Featured Story Genres</h2>
          <p>Pick a genre to jump straight into story creation</p>
        </div>
        <div className="categories-grid">
          {FEATURED_CATEGORIES.map((cat) => (
            <button
              key={cat.genre}
              type="button"
              className="category-card"
              onClick={() => handleStartAdventure(cat.genre)}
            >
              <span className="category-emoji" aria-hidden="true">
                {cat.emoji}
              </span>
              <h3>{cat.genre}</h3>
              <p>{cat.description}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="how-it-works-section">
        <div className="section-header">
          <h2>How StoryVerse Works</h2>
          <p>From your imagination to an interactive adventure in seconds</p>
        </div>
        <div className="steps-grid">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="step-card">
              <span className="step-number">{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
