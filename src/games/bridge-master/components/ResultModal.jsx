import { MaterialBar } from "./StarRules.jsx";
import Modal from "./Modal.jsx";
import Icon from "./Icon.jsx";
import PackIcon from "./PackIcon.jsx";
import Mascot from "./Mascot.jsx";
import VoiceButton from "./VoiceButton.jsx";
const confetti = Array.from({ length: 24 }, (_, i) => ({
  // Start along both shoulders of the panel, outside the reading column.
  left: i % 2 ? 2 + ((i * 5) % 9) : 88 + ((i * 7) % 9),
  delay: i * 0.036,
  fall: 1.55 + ((i * 7) % 13) * 0.08,
  color: ["#ffd54a", "#ff6b4a", "#5fe08a", "#6c9bff", "#ff8bd0"][i % 5],
  spin: (i % 2 ? 1 : -1) * (240 + i * 23),
  size: 6 + (i % 5),
}));
export default function ResultModal({
  result,
  level,
  t,
  onRetry,
  onReplay,
  onNext,
  onSelect,
  isLast,
  allCompleted,
  reasonCode,
  saveLine,
  onSpeak,
  speakLabel,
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
      {success && (
        <div className="result-meter">
          <MaterialBar used={result.materialUsed} level={level} />
        </div>
      )}
      <p className="result-say">
        {success
          ? (t.levelSuccess[level.id] ?? t.successBody)
          : (t.failureReasons?.[reasonCode] ?? t.failedBody)}
      </p>
      {success && result.stars < 3 && <p className="result-hint">{t.starGuide.hints[result.stars - 1]}</p>}
      {success && allCompleted && <p className="result-say result-done">{t.allDone}</p>}
      {saveLine}
      <div className="modal-actions">
        {success ? (
          <>
            <button className="primary" onClick={isLast ? onSelect : onNext}>
              {isLast ? t.levels : t.next}
              <PackIcon name="arrow-right" />
            </button>
            <button className="secondary" onClick={onReplay}>
              <Icon name="reset" className="replay-arrow" strokeWidth={2.5} />
              {t.replay}
            </button>
          </>
        ) : (
          <button className="primary" onClick={onRetry}>
            <Icon name="reset" className="replay-arrow" strokeWidth={2.5} />
            {t.retry}
          </button>
        )}
        {(!success || !isLast) && <button className="text-button" onClick={onSelect}>{t.levels}</button>}
      </div>
      {onSpeak && <VoiceButton className="modal-speak" label={speakLabel} onClick={onSpeak} />}
    </Modal>
  );
}
