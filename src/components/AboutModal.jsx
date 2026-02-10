export default function AboutModal({ isOpen, onClose, modalRef }) {
  if (!isOpen) return null;

  return (
    <div
      className="about-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="about-modal"
        onClick={(event) => event.stopPropagation()}
        ref={modalRef}
        tabIndex={-1}
      >
        <div className="modal-header">
          <div className="about-title">About Oblique Strategies</div>
          <button
            type="button"
            className="about-close"
            aria-label="Close About popup"
            onClick={onClose}
          >
            <img src="/icons/close.svg" alt="" aria-hidden="true" />
          </button>
        </div>
        <div className="about-content">
          <div className="about-block">
            <div className="about-subheading">What is Oblique Strategies?</div>
            <div className="about-body">
              Oblique Strategies is a set of creative prompts conceived by
              Brian Eno and Peter Schmidt, first published in 1975. Each card
              offers a brief, often cryptic instruction meant to jolt you out
              of habitual thinking. The deck has been a quiet companion to
              musicians, writers, designers, and others for decades, helping
              them find unexpected paths forward in creative pursuits.
              <br />
              <br />
              Curious? Read more about the history of Oblique Strategies on
              Wikipedia:
              <br />
              <a
                className="about-link"
                href="https://en.wikipedia.org/wiki/Oblique_Strategies"
                target="_blank"
                rel="noreferrer"
              >
                https://en.wikipedia.org/wiki/Oblique_Strategies
              </a>
              <br />
              <br />
              Want a real deck? You can buy the official Fifth Edition here:
              <br />
              <a
                className="about-link"
                href="https://enoshop.co.uk/products/oblique-strategies"
                target="_blank"
                rel="noreferrer"
              >
                https://enoshop.co.uk/products/oblique-strategies
              </a>
            </div>
          </div>
          <div className="about-block">
            <div className="about-subheading">How to use this app?</div>
            <div className="about-body">
              Tap or click the deck to reveal a prompt. Sit with it for a
              moment, and see how it might apply to what you&apos;re working on.
              Use it as a nudge to shift your perspective, make a choice, or
              get unstuck. If it doesn&apos;t spark anything, draw again. There are
              no &quot;correct&quot; readings, only new directions and possibilities.
            </div>
          </div>
          <div className="about-block">
            <div className="about-subheading">Credits and copyright</div>
            <div className="about-body">
              All credit for the original Oblique Strategies and subsequent
              editions goes to Brian Eno and Peter Schmidt. This is an
              unofficial, non-commercial digital adaptation of the First
              Edition and is not affiliated with or endorsed by the original
              creators or rights holders.
            </div>
          </div>
          <div className="about-block">
            <div className="about-subheading">Who built this app?</div>
            <div className="about-body">
              This app was built by Iren Can Kuyucu as a small passion project.
              I came across the strategies a while back, and wanted a simple,
              beautiful way to carry them with me.
              <br />
              <br />
              Questions, thoughts, or just want to say hi? You can reach me at{" "}
              <a className="about-link" href="mailto:icankuyucu@gmail.com">
                icankuyucu@gmail.com
              </a>
              .
              <br />
              <br />
              Made with love in Istanbul, January 2026.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
