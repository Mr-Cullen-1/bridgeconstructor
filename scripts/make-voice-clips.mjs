// Makes the recorded voice clips of the robot with ElevenLabs text-to-speech (Uzbek and Russian) and embeds
// them in src/games/bridge-master/voice/clips.generated.js, which the voiced build plays piece by piece.
//
//   npm run voice:clips:dry        list the pieces, the characters and the price; sends nothing
//   npm run voice:clips            generate what is missing or changed, then embed
//   node scripts/make-voice-clips.mjs --force          generate everything again
//   node scripts/make-voice-clips.mjs --lang=uz         only one language
//
// Environment (the key is never stored in the project):
//   ELEVENLABS_API_KEY            required for generating
//   ELEVENLABS_VOICE_UZ / _RU     the voice ids to use for each language (pick child-friendly, warm voices)
//   ELEVENLABS_MODEL              default eleven_v4_turbo
//   ELEVENLABS_BASE_URL           default https://api.elevenlabs.io (a local stand-in is used to test this script)
//   ELEVENLABS_FORMAT             default mp3_22050_32 (small; speech needs no more). mp3_44100_64 is larger.
//   EL_CREDITS_PER_CHAR (0.244), EL_USD_PER_1000_CREDITS (0.165), EL_TAX (0.12)   only for the price estimate
// Only the sentences of the game are sent to ElevenLabs, and only when you run this script. The audio
// cache is voice-clips/<lang>/ (keep it: it was paid for); a piece is generated again only when its text changes.
import { mkdir, readFile, readdir, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { allSegments, hashText, spokenText } from "../src/games/bridge-master/voice/segments.js";

const args = process.argv.slice(2);
const dry = args.includes("--dry"), force = args.includes("--force");
const only = args.find((a) => a.startsWith("--lang="))?.slice(7).split(",");
const langs = (only ?? ["uz", "ru"]).filter((l) => ["uz", "ru"].includes(l));
const env = process.env;
const num = (name, fallback) => (Number.isFinite(Number(env[name])) && env[name] ? Number(env[name]) : fallback);
const rate = { credits: num("EL_CREDITS_PER_CHAR", 0.244), usd: num("EL_USD_PER_1000_CREDITS", 0.165), tax: num("EL_TAX", 0.12) };
const apiBase = env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io"; // only changed to test the script against a local stand-in
const model = env.ELEVENLABS_MODEL || "eleven_v4_turbo", format = env.ELEVENLABS_FORMAT || "mp3_22050_32";

const root = new URL("../", import.meta.url);
const levelDirectory = new URL("src/games/bridge-master/levels/", root);
const levels = await Promise.all(
  (await readdir(levelDirectory)).filter((n) => /^bridge-\d+\.json$/.test(n)).sort()
    .map(async (n) => JSON.parse(await readFile(new URL(n, levelDirectory), "utf8"))),
);
const safe = (key) => key.replace(/[^a-z0-9.-]/gi, "_");
const exists = (url) => access(url).then(() => true, () => false);

// ---- the plan and the price ----
const plan = {};
for (const lang of langs) {
  const pieces = [...allSegments(lang, levels)].map(([key, text]) => ({ key, text, spoken: spokenText(text, lang), hash: hashText(text) }));
  plan[lang] = { pieces, chars: pieces.reduce((n, p) => n + p.spoken.length, 0) };
}
const usd = (chars) => (chars * rate.credits / 1000) * rate.usd;
console.log("lang  pieces  characters  credits   USD    USD with tax");
let total = 0;
for (const lang of langs) {
  const { pieces, chars } = plan[lang];
  total += chars;
  console.log(`${lang.padEnd(5)} ${String(pieces.length).padStart(6)}  ${String(chars).padStart(10)}  ${String(Math.round(chars * rate.credits)).padStart(7)}  ${usd(chars).toFixed(2).padStart(5)}  ${(usd(chars) * (1 + rate.tax)).toFixed(2).padStart(7)}`);
}
console.log(`all   ${String(langs.reduce((n, l) => n + plan[l].pieces.length, 0)).padStart(6)}  ${String(total).padStart(10)}  ${String(Math.round(total * rate.credits)).padStart(7)}  ${usd(total).toFixed(2).padStart(5)}  ${(usd(total) * (1 + rate.tax)).toFixed(2).padStart(7)}`);
if (dry) process.exit(0);

// ---- generate what is missing or changed ----
const cacheRoot = new URL("voice-clips/", root);
const indexOf = async (lang) => {
  try {
    return JSON.parse(await readFile(new URL(`${lang}/index.json`, cacheRoot), "utf8"));
  } catch {
    return {};
  }
};
async function synthesize(text, voiceId) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const response = await fetch(`${apiBase}/v1/text-to-speech/${voiceId}?output_format=${format}`, {
      method: "POST",
      headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: model, voice_settings: { stability: 0.6, similarity_boost: 0.75, style: 0 } }),
    });
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    if ((response.status === 429 || response.status >= 500) && attempt < 4) {
      await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
      continue;
    }
    throw new Error(`ElevenLabs ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
}
const clips = { uz: {}, ru: {} }, clipHashes = { uz: {}, ru: {} };
let missing = 0;
for (const lang of langs) {
  await mkdir(new URL(`${lang}/`, cacheRoot), { recursive: true });
  const index = await indexOf(lang);
  const voiceId = env[`ELEVENLABS_VOICE_${lang.toUpperCase()}`];
  let made = 0;
  for (const piece of plan[lang].pieces) {
    const file = new URL(`${lang}/${safe(piece.key)}.mp3`, cacheRoot);
    const fresh = !force && index[piece.key]?.hash === piece.hash && (await exists(file));
    if (!fresh) {
      if (!env.ELEVENLABS_API_KEY || !voiceId) {
        missing += 1;
        continue;
      }
      await writeFile(file, await synthesize(piece.spoken, voiceId));
      index[piece.key] = { hash: piece.hash, text: piece.spoken, model, format };
      made += 1;
      if (made % 20 === 0) console.log(`  ${lang}: ${made} generated…`);
    }
    if (await exists(file)) {
      clips[lang][piece.key] = `data:audio/mpeg;base64,${(await readFile(file)).toString("base64")}`;
      clipHashes[lang][piece.key] = piece.hash;
    }
  }
  await writeFile(new URL(`${lang}/index.json`, cacheRoot), JSON.stringify(index, null, 1));
  console.log(`${lang}: ${made} generated, ${Object.keys(clips[lang]).length}/${plan[lang].pieces.length} embedded`);
}
if (missing) console.warn(`${missing} pieces have no recording (set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_UZ / ELEVENLABS_VOICE_RU); the game reads them with the synthetic voice.`);
const target = new URL("src/games/bridge-master/voice/clips.generated.js", root);
await writeFile(target, `// Recorded voice clips for the robot's pieces: \`clips[lang][key]\` = a \`data:audio/mpeg;base64,…\` URI and
// \`clipHashes[lang][key]\` = the fingerprint of the text it was recorded from.
// Written by \`npm run voice:clips\` (scripts/make-voice-clips.mjs); do not edit by hand.
export const clips = ${JSON.stringify(clips)};
export const clipHashes = ${JSON.stringify(clipHashes)};
`);
console.log(`Wrote ${fileURLToPath(target)} (${Object.values(clips).reduce((n, c) => n + Object.values(c).join("").length, 0)} bytes of audio data)`);
