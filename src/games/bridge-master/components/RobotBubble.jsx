import Mascot from "./Mascot.jsx";
import PackIcon from "./PackIcon.jsx";
import VoiceButton from "./VoiceButton.jsx";

// The robot and what it says: one short, big sentence in a speech bubble. The same piece shows the
// guide's sentence while building and warnings after a mistake, so the child always looks at one place.
//   open     the bubble is shown; the × closes the hint for this level only
//   closed   only the robot is left, with a "?" badge: tapping it brings the hint back
//   onSpeak  (voiced build) a speaker button that says the sentence again
export default function RobotBubble({
  pose = "point",
  warning = false,
  className = "",
  open = true,
  onClose,
  onOpen,
  closeLabel,
  openLabel,
  onSpeak,
  speakLabel,
  children,
  ...rest
}) {
  if (!open) {
    return (
      <div className={`robot-bubble is-closed ${className}`} {...rest}>
        <button type="button" className="robot-reopen" onClick={onOpen} aria-label={openLabel} title={openLabel}>
          <Mascot pose={pose} className="robot-bubble-mascot" />
          <span className="robot-help" aria-hidden="true">?</span>
        </button>
      </div>
    );
  }
  return (
    <div className={`robot-bubble ${warning ? "warning" : ""} ${className}`} {...rest}>
      <Mascot pose={pose} className="robot-bubble-mascot" />
      <div className="robot-bubble-say">
        <span className="robot-bubble-text">{children}</span>
        {onSpeak && <VoiceButton className="bubble-speak" label={speakLabel} onClick={onSpeak} />}
        {onClose && (
          <button type="button" className="robot-close" onClick={onClose} aria-label={closeLabel} title={closeLabel}>
            <PackIcon name="close" />
          </button>
        )}
      </div>
    </div>
  );
}
