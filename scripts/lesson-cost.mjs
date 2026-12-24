import { readFile, readdir } from "node:fs/promises";
import { lessonAudio } from "../src/lesson/speech.js";

// The price of the voice of the lesson package. Only counts; nothing is sent anywhere.
// Rates (override with EL_CREDITS_PER_CHAR, EL_USD_PER_1000_CREDITS, EL_TAX): eleven_v4_turbo ≈ 0.244 credits per character,
// $0.165 per 1000 credits, 12% tax.
const num = (name, fallback) => (process.env[name] && Number.isFinite(Number(process.env[name])) ? Number(process.env[name]) : fallback);
const rate = { credits: num("EL_CREDITS_PER_CHAR", 0.244), usd: num("EL_USD_PER_1000_CREDITS", 0.165), tax: num("EL_TAX", 0.12) };
const dir = new URL("../src/games/bridge-master/levels/", import.meta.url);
const levels = await Promise.all((await readdir(dir)).filter((n) => /^bridge-\d+\.json$/.test(n)).sort().map(async (n) => JSON.parse(await readFile(new URL(n, dir), "utf8"))));
const { speeches } = lessonAudio(levels);
const tagLength = (text) => text.match(/^(\[[^\]]*\]\s*)+/)?.[0].length ?? 0;
const rows = ["uz", "ru"].map((lang) => {
  const own = speeches.filter((s) => s.lang === lang);
  const chars = own.reduce((n, s) => n + s.text.length, 0);
  const tags = own.reduce((n, s) => n + tagLength(s.text), 0);
  return { lang, speeches: own.length, chars, words: chars - tags };
});
const cost = (chars) => {
  const credits = chars * rate.credits, usd = (credits / 1000) * rate.usd;
  return { credits: Math.round(credits), usd, withTax: usd * (1 + rate.tax) };
};
const line = (label, count, chars, words) => {
  const c = cost(chars);
  console.log(`${label.padEnd(5)} ${String(count).padStart(7)} ${String(chars).padStart(11)} ${String(words).padStart(10)} ${String(c.credits).padStart(8)} ${("$" + c.usd.toFixed(2)).padStart(8)} ${("$" + c.withTax.toFixed(2)).padStart(10)}`);
};
console.log("lang  speeches  characters  of words  credits      USD  USD+tax 12%");
for (const r of rows) line(r.lang, r.speeches, r.chars, r.words);
line("all", rows.reduce((n, r) => n + r.speeches, 0), rows.reduce((n, r) => n + r.chars, 0), rows.reduce((n, r) => n + r.words, 0));
console.log(`(${rate.credits} credits per character, $${rate.usd} per 1000 credits, tax ${rate.tax * 100}%; "characters" includes the [tags] the platform reads, "of words" is the sentence text alone)`);
