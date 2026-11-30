import { useState } from "react";
import "./App.css";
import { BrowserRouter as Router, Routes, Route, NavLink, Link, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { Settings } from "lucide-react";
import { SettingsProvider, useSettings } from "./context/SettingsContext.jsx";
import { AmbientBackdrop } from "./components/MotionPrimitives.jsx";
import SettingsModal from "./components/SettingsModal.jsx";
import LandingPage from "./components/LandingPage.jsx";
import StoryLoader from "./components/StoryLoader.jsx";
import StoryGenerator from "./components/StoryGenerator.jsx";
import StoryLibrary from "./components/StoryLibrary.jsx";
import { playUiSound } from "./utils/sound.js";

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/create" element={<StoryGenerator />} />
        <Route path="/stories" element={<StoryLibrary />} />
        <Route path="/story/:id" element={<StoryLoader />} />
      </Routes>
    </AnimatePresence>
  );
}

function AppShell() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { settings } = useSettings();

  return (
    <div className="app-shell">
      <AmbientBackdrop />

      <nav className="navbar">
        <Link
          to="/"
          className="brand-link"
          onClick={() => playUiSound("click", settings.soundEnabled)}
        >
          <img
            src={`${import.meta.env.BASE_URL}Round-icon.svg`}
            alt="StoryVerse"
            className="brand-logo"
          />
          <span className="brand-name">StoryVerse</span>
        </Link>

        <div className="nav-right">
          <div className="nav-links">
            <NavLink
              to="/"
              end
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              Home
            </NavLink>
            <NavLink
              to="/create"
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              Create Story
            </NavLink>
            <NavLink
              to="/stories"
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              My Stories
            </NavLink>
          </div>

          <button
            type="button"
            className="icon-btn nav-settings-btn"
            onClick={() => {
              playUiSound("click", settings.soundEnabled);
              setSettingsOpen(true);
            }}
            aria-label="Open settings"
            title="Settings"
          >
            <Settings size={18} strokeWidth={1.5} />
          </button>
        </div>
      </nav>

      <main className="app-main">
        <AnimatedRoutes />
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <p className="footer-brand">
            StoryVerse — Interactive branching fiction
          </p>
          <div className="footer-links">
            <Link to="/">Home</Link>
            <Link to="/create">Create Story</Link>
            <Link to="/stories">My Stories</Link>
            <button
              type="button"
              className="footer-text-btn"
              onClick={() => setSettingsOpen(true)}
            >
              Settings
            </button>
            <a
              href="https://github.com/Senthamil735826/Choose_Your_Own_Adventure"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>

      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

function App() {
  return (
    <SettingsProvider>
      <Router basename={import.meta.env.BASE_URL}>
        <AppShell />
      </Router>
    </SettingsProvider>
  );
}

export default App;
