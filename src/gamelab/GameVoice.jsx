import { useEffect, useMemo, useState } from "react";
import GameBase from "./GameBase.jsx";
import { createSpeaker } from "../games/bridge-master/voice/speaker.js";
import { voiceTexts } from "../games/bridge-master/i18n/voice.js";
import { clips } from "../games/bridge-master/voice/clips.generated.js";
import { normalizeLang } from "../games/bridge-master/i18n/index.js";

// The delivery with the robot's voice: `delivery/gamelab/Game.voice.jsx`. It is the same game; it only
// hands the game a voice controller. Switching the language switches the voice too.
export default function GameVoice(props) {
  const lang = normalizeLang(props.lang);
  const [speaker] = useState(() => createSpeaker({ clips }));
  useEffect(() => {
    speaker.attach();
    return () => speaker.detach();
  }, [speaker]);
  const voice = useMemo(
    () => ({
      texts: voiceTexts[lang],
      speak: (line, options) => speaker.speak(line, { lang, ...options }),
      cancel: speaker.cancel,
      status: () => speaker.status(lang),
    }),
    [speaker, lang],
  );
  return <GameBase {...props} voice={voice} />;
}
