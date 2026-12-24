// Recorded voice clips for the robot's pieces: `clips[lang][key]` = a `data:audio/mpeg;base64,…` URI and
// `clipHashes[lang][key]` = the fingerprint of the text it was recorded from.
// Written by `npm run voice:clips` (scripts/make-voice-clips.mjs); empty until then — the game then
// reads everything with the browser's synthetic voice.
export const clips = { uz: {}, ru: {} };
export const clipHashes = { uz: {}, ru: {} };
