import Icon from "./Icon.jsx";
import Modal from "./Modal.jsx";
import VoiceButton from "./VoiceButton.jsx";
import { starsForCrossing } from "../engine/scoring.js";

// The fill and the target use the same scale in the HUD and the result.
// The examples in the help dialog have a wider end zone for readability.
export function MaterialBar({ used, level }) {
  const tier = starsForCrossing(level, used);
  return (
    <span className="kid-bar" data-tier={tier} aria-hidden="true">
      <span className="kid-bar-fill" style={{ width: (100 * used / level.budget) + "%" }} />
      <span className="kid-star" style={{ left: (100 * level.parBudget / level.budget) + "%" }}>
        <Icon name="star" size={26} />
      </span>
    </span>
  );
}

const example = { budget: 100, parBudget: 64 };
const examples = [100, 83, 52];

export default function StarRules({ t, used, level, onClose, onSpeak, speakLabel }) {
  const text = t.starGuide;
  const current = used > 0 ? starsForCrossing(level, used) : 0;
  return (
    <Modal title={text.title} className="star-rules">
      <p className="star-intro">{text.cross}</p>
      <div className="star-list">
        {[3, 2, 1].map(n => (
          <div className="star-rule" key={n} aria-current={current === n ? "true" : undefined}>
            <div className="rule-sample">
              <span className="rule-stars" role="img" aria-label={t.stars(n)}>
                {[1, 2, 3].map(i => <Icon key={i} name="star" className={i <= n ? "gold" : ""} />)}
              </span>
              <MaterialBar used={examples[n-1]} level={example} />
            </div>
            <div>
              {current === n && <strong className="rule-current">{text.current}</strong>}
              {text.rules[n-1]}
            </div>
          </div>
        ))}
      </div>
      <p className="star-again">{text.again}</p>
      <button type="button" className="primary" onClick={onClose}>{text.done}</button>
      {onSpeak && <VoiceButton className="modal-speak" label={speakLabel} onClick={onSpeak} />}
    </Modal>
  );
}
