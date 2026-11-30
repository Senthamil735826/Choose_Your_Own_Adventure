import "./App.css";
import { BrowserRouter as Router, Routes, Route, NavLink, Link } from "react-router-dom";
import LandingPage from "./components/LandingPage.jsx";
import StoryLoader from "./components/StoryLoader.jsx";
import StoryGenerator from "./components/StoryGenerator.jsx";
import StoryLibrary from "./components/StoryLibrary.jsx";

function App() {
  const logoSrc = `${import.meta.env.BASE_URL}Round-icon.svg`;

  return (
    <Router basename={import.meta.env.BASE_URL}>
      <div className="app-shell">
        <nav className="navbar">
          <div className="navbar-inner">
            <Link to="/" className="brand-link">
              <img src={logoSrc} alt="StoryVerse logo" className="brand-logo" />
              <span className="brand-name">StoryVerse</span>
            </Link>

            <div className="nav-links">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                Home
              </NavLink>
              <NavLink
                to="/create"
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                Create Story
              </NavLink>
              <NavLink
                to="/stories"
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                My Stories
              </NavLink>
            </div>
          </div>
        </nav>

        <main className="app-container">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/create" element={<StoryGenerator />} />
            <Route path="/stories" element={<StoryLibrary />} />
            <Route path="/story/:id" element={<StoryLoader />} />
          </Routes>
        </main>

        <footer className="site-footer">
          <div className="footer-inner">
            <p className="footer-brand">
              <strong>StoryVerse</strong> — AI-Powered Choose Your Own Adventure
            </p>
            <div className="footer-links">
              <Link to="/">Home</Link>
              <Link to="/create">Create</Link>
              <Link to="/stories">Library</Link>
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
      </div>
    </Router>
  );
}

export default App;
