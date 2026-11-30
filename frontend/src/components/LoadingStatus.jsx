function LoadingStatus({ theme, message }) {
  return (
    <div className="loading-container">
      <h2>Generating Your {theme ? `"${theme}"` : ""} Story</h2>

      <div className="loading-animation">
        <div className="spinner"></div>
      </div>

      <p className="loading-info">
        {message || "Please wait while StoryVerse AI crafts your interactive adventure..."}
      </p>
    </div>
  );
}

export default LoadingStatus;
