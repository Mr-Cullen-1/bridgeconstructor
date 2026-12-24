import { useLayoutEffect, useRef, useState } from "react";
import Modal from "./Modal.jsx";
import PackIcon from "./PackIcon.jsx";
import Mascot from "./Mascot.jsx";
import Hand from "./Hand.jsx";
import VoiceButton from "./VoiceButton.jsx";
import { img } from "../assets/design/index.js";
import { timberDeck } from "../scene/bridgeArt.js";

// Fit the content first, then let the landscape and bottom panel fill spare room.
const DESIGN = { wide: [1600, 900], tall: [340, 600] };

function useFit(sectionRef) {
  const [fit, setFit] = useState({ layout: "wide", scale: 1, width: 1600, extra: 0 });
  useLayoutEffect(() => {
    const backdrop = sectionRef.current?.parentElement;
    if (!backdrop) return;
    const measure = () => {
      const w = backdrop.clientWidth,
        h = backdrop.clientHeight;
      if (!w || !h) return;
      const layout = w / h < 1.05 ? "tall" : "wide";
      const [dw, dh] = DESIGN[layout];
      const scale = Math.max(0.12, Math.min(w / dw, h / dh));
      const width = Math.min(layout === "wide" ? 2180 : 490, w / scale);
      const extra = Math.max(0, h / scale - dh);
      setFit({ layout, scale, width, extra });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(backdrop);
    return () => observer.disconnect();
  }, [sectionRef]);
  return fit;
}

// The banner and the second instruction show the same four spans as level one.
const span = timberDeck(145, true);
function IntroBridge() {
  return (
    <span className="ki-bridge" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <img key={i} alt="" src={span.src} />
      ))}
    </span>
  );
}

// Each picture is drawn in a 260 x 128 box (`ki-art-in`); portrait screens shrink the whole box.
function StepArt({ index }) {
  let picture;
  if (index === 0)
    picture = (
      <>
        <svg viewBox="0 0 260 128" width="260" height="128" focusable="false">
          <path d="M112 50H190" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeDasharray="2 14" />
          <circle cx="84" cy="50" r="25" fill="#ffd335" stroke="#fff6a3" strokeWidth="5" />
          <circle cx="84" cy="50" r="13" fill="#ffe97a" />
          <circle cx="214" cy="50" r="22" fill="#ffd335" stroke="#fff6a3" strokeWidth="5" />
          <path d="M62 18l8 12M84 10v16M106 18l-8 12" stroke="#ffd335" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <Hand className="ki-hand" width={58} height={72} />
      </>
    );
  else if (index === 1)
    picture = (
      <>
        <img className="ki-rock ki-rock-l" src={img("rock-large")} alt="" />
        <img className="ki-rock ki-rock-r" src={img("rock-large")} alt="" />
        <IntroBridge />
      </>
    );
  else
    picture = (
      <>
        <i className="ki-speed" />
        <img className="ki-mini-truck" src={img("truck")} alt="" />
      </>
    );
  return (
    <span className={`ki-art ki-art-${["dots", "bridge", "truck"][index]}`} aria-hidden="true">
      <span className="ki-art-in">{picture}</span>
    </span>
  );
}

// `onListen` (voiced build only) reads the welcome aloud; browsers allow speech only after a tap.
export default function IntroModal({ t, onStart, onListen, listenLabel }) {
  const sectionRef = useRef(null);
  const { layout, scale, width, extra } = useFit(sectionRef);
  const { intro } = t;
  const [word, ...rest] = intro.title.split(" ");
  return (
    <Modal
      custom
      title={intro.title}
      className={`ki ki-${layout}`}
      backdropClassName="ki-backdrop"
      backdropStyle={{ "--ki-bg": `url("${img("backdrop")}")` }}
      style={{ "--fit": scale, "--sheet": `${width}px`, "--extra": `${extra}px` }}
      sectionRef={sectionRef}
    >
      <h2 className="ki-title">
        <span>{word}</span> <em>{rest.join(" ")}</em>
      </h2>
      <p className="ki-lead">{intro.lead}</p>
      <div className="ki-scene" aria-hidden="true">
        <IntroBridge />
        <img className="ki-truck" src={img("truck")} alt="" />
        <Mascot pose="wave" className="ki-mascot" />
        <img className="ki-flag" src={img("flag")} alt="" />
      </div>
      <div className="ki-panel">
        <ol className="ki-steps">
          {intro.steps.map((step, i) => (
            <li key={step.title}>
              <StepArt index={i} />
              <b>{step.title}</b>
            </li>
          ))}
        </ol>
        <button type="button" className="gl-cta ki-cta" onClick={onStart}>
          <PackIcon name="play" size={64} />
          {t.start}
        </button>
      </div>
      {onListen && <VoiceButton className="ki-listen" size={64} label={listenLabel} onClick={onListen} />}
    </Modal>
  );
}
