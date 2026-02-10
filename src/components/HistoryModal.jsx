import { useMemo } from "react";

function HistoryCard({ card }) {
  const imageSrc = useMemo(() => card?.imageSrc || "", [card?.imageSrc]);

  return (
    <div className="history-card">
      <img
        className="history-card-image"
        src={imageSrc}
        alt={card?.body || "Drawn card"}
      />
    </div>
  );
}

export default function HistoryModal({
  isOpen,
  onClose,
  onClearHistory,
  history,
  historyImages,
  modalRef,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="about-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="history-modal"
        onClick={(event) => event.stopPropagation()}
        ref={modalRef}
        tabIndex={-1}
      >
        <div className="modal-header">
          <div className="modal-header-left">
            <div className="history-title">Draw History</div>
            <button
              type="button"
              className="history-clear"
              onClick={onClearHistory}
            >
              (<span className="history-clear-label">Clear</span>)
            </button>
          </div>
          <button
            type="button"
            className="about-close"
            aria-label="Close Draw History popup"
            onClick={onClose}
          >
            <img src="/icons/close.svg" alt="" aria-hidden="true" />
          </button>
        </div>
        <div className="history-content">
          <div className="history-grid">
            {history.length ? (
              history.map((card, index) => (
                <HistoryCard
                  card={{
                    ...card,
                    imageSrc:
                      historyImages[card.historyKey] ||
                      historyImages[String(card.id)] ||
                      "",
                  }}
                  key={`${card.historyKey || card.id}-${index}`}
                />
              ))
            ) : (
              <div className="history-empty about-body">
                No cards to show. Your history will appear here after you draw a
                card.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
