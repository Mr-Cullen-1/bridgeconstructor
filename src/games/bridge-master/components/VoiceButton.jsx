import PackIcon from "./PackIcon.jsx";

// The round speaker button of the voiced build: tap it to hear the sentence again. It always speaks, even
// when the automatic voice is switched off with the sound button.
export default function VoiceButton({ label, onClick, size = 28, className = "" }) {
  return (
    <button type="button" className={`voice-btn ${className}`} aria-label={label} title={label} onClick={onClick}>
      <PackIcon name="sound-on" size={size} />
    </button>
  );
}
