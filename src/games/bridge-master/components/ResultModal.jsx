import Modal from "./Modal.jsx";
import Icon from "./Icon.jsx";
import PackIcon from "./PackIcon.jsx";
import Mascot from "./Mascot.jsx";
const confetti = Array.from({ length: 30 }, (_, i) => ({
  // Only the outer 7% on each side: the text and the buttons in the middle are never covered.
  left: i % 2 ? 1 + ((i * 37 + 11) % 6) : 93 + ((i * 37 + 11) % 6),
  delay: (i % 10) * 0.07,
  fall: 1.7 + (i % 5) * 0.28,
  color: ["#ffd54a", "#ff6b4a", "#5fe08a", "#6c9bff", "#ff8bd0"][i % 5],
  spin: (i % 2 ? 1 : -1) * (240 + i * 23),
  size: 7 + (i % 4) * 2,
}));
// For grades 1-2 the result is the robot, the stars and one sentence. The numbers (score, material,
// strength) are still reported to the platform, but a child does not need to read them.
export default function ResultModal({
  result,
  t,
  onRetry,
  onReplay,
  onNext,
  onSelect,
  isLast,
  reasonCode,
  saveLine,
}) {
  const success = result.status === "completed";
  return (
    <Modal title={success ? t.success : t.failed} className={`result-modal ${success ? "result-success" : "result-failed"}`}>
      {success && (
        <div className="confetti" aria-hidden="true">
          {confetti.map((c, i) => (
            <i key={i} style={{ left: `${c.left}%`, background: c.color, width: c.size, height: c.size * 1.6, "--delay": `${c.delay}s`, "--fall": `${c.fall}s`, "--spin": `${c.spin}deg` }} />
          ))}
        </div>
      )}
      <Mascot pose={success ? "success" : "retry"} className="modal-mascot" />
      <div className="stars" aria-label={t.stars(result.stars)}>
        {[1, 2, 3].map((n) => (
          <Icon
            key={n}
            name="star"
            size={40}
            className={n <= result.stars ? "earned" : "empty"}
            style={{ "--i": n }}
          />
        ))}
      </div>
      <p className="result-say">
        {success
          ? t.successBody
          : (t.failureReasons?.[reasonCode] ?? t.failedBody)}
      </p>
      {success && isLast && <p className="result-say result-done">{t.allDone}</p>}
      {saveLine}
      <div className="modal-actions">
        {success ? (
          <>
            <button className="primary" onClick={isLast ? onSelect : onNext}>
              {isLast ? t.levels : t.next}
              <PackIcon name="arrow-right" />
            </button>
            <button className="secondary" onClick={onReplay}>
              <PackIcon name="restart" />
              {t.replay}
            </button>
          </>
        ) : (
          <button className="primary" onClick={onRetry}>
            <PackIcon name="restart" />
            {t.retry}
          </button>
        )}
        {(!success || !isLast) && <button className="text-button" onClick={onSelect}>{t.levels}</button>}
      </div>
    </Modal>
  );
}
