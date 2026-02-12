export default function FooterNav({
  isShuffling,
  onOpenAbout,
  onShuffle,
  onOpenHistory,
}) {
  return (
    <footer className="overlay footer-overlay">
      <div className="footer-left">© 1975 Brian Eno / Peter Schmidt</div>
      <div className="footer-links" aria-label="Footer links">
        <button
          type="button"
          className="footer-link"
          onClick={onOpenAbout}
          disabled={isShuffling}
        >
          <span className="footer-link-label">About</span>
        </button>
        <button
          type="button"
          className={`footer-link footer-link--shuffle${
            isShuffling ? " is-shuffling" : ""
          }`}
          onClick={onShuffle}
          disabled={isShuffling}
        >
          <span className="footer-link-label">
            {isShuffling ? "Shuffling..." : "Shuffle Deck"}
          </span>
        </button>
        <button
          type="button"
          className="footer-link"
          disabled={isShuffling}
          onClick={onOpenHistory}
        >
          <span className="footer-link-label">History</span>
        </button>
      </div>
    </footer>
  );
}
