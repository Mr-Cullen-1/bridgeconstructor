import assert from "node:assert/strict";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { parseAst } from "rolldown/parseAst";
import { createZip } from "./zip.mjs";
import { lessonAudio } from "../src/lesson/speech.js";

// Builds the lesson package for the lesson platform (ZIP v2): lesson.json, lesson.analytics.json, src/Lesson.jsx.
// The platform makes the audio from LESSON_AUDIO. The game has no key and makes no request of its own.
const root = fileURLToPath(new URL("../", import.meta.url));
const levelDirectory = new URL("../src/games/bridge-master/levels/", import.meta.url);
const levels = await Promise.all(
  (await readdir(levelDirectory)).filter((n) => /^bridge-\d+\.json$/.test(n)).sort().map(async (n) => JSON.parse(await readFile(new URL(n, levelDirectory), "utf8"))),
);
const result = await build({
  root,
  configFile: false,
  logLevel: "warn",
  oxc: { jsx: { runtime: "classic" }, jsxInject: 'import * as React from "react";' },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [
    {
      name: "lesson-inline-styles",
      enforce: "pre",
      transform(code, id) {
        if (id.replaceAll("\\", "/").endsWith("/src/games/bridge-master/BridgeMaster.jsx")) {
          // src/lesson/LessonEntry.jsx embeds this same stylesheet in a <style> element; page-reset.css is never included.
          const cssImport = 'import "./styles/bridge-master.css";';
          assert(code.includes(cssImport), "Update the exporter if the game CSS import changes");
          return { code: code.replace(cssImport, ""), map: null };
        }
      },
    },
  ],
  build: {
    write: false,
    minify: false,
    sourcemap: false,
    target: "es2022",
    lib: { entry: "src/lesson/LessonEntry.jsx", formats: ["es"] },
    rolldownOptions: { external: ["react", "@lesson/runtime"], output: { codeSplitting: false } },
  },
});
const outputs = Array.isArray(result) ? result : [result];
assert.equal(outputs.length, 1);
assert("output" in outputs[0]);
assert.equal(outputs[0].output.length, 1, "The lesson must not emit separate CSS, assets or chunks");
const chunk = outputs[0].output[0];
assert.equal(chunk.type, "chunk");
assert(chunk.imports.every((name) => name === "react" || name === "@lesson/runtime"), "Only React and the platform runtime may stay external");
assert(chunk.imports.includes("@lesson/runtime"));
assert.equal(chunk.dynamicImports.length, 0);
assert(chunk.code.includes(".bridge-app") && chunk.code.includes("AudioContext"));

// The platform wants a plain `export default`; the bundler may end with `export { x as default }`.
const last = parseAst(chunk.code).body.at(-1);
let body = chunk.code;
if (last.type === "ExportNamedDeclaration") {
  assert(last.specifiers.length === 1 && last.specifiers[0].exported.name === "default", "Only the default export is expected");
  body = chunk.code.slice(0, last.start) + `export default ${last.specifiers[0].local.name};\n`;
} else assert.equal(last.type, "ExportDefaultDeclaration");

const audio = lessonAudio(levels);
const chars = audio.speeches.reduce((n, s) => n + s.text.length, 0);
const header = `// DIQQAT: bu fayl AVTOMATIK yig'ilgan (npm run export:lesson), ZIP v2, manba — src/lesson/LessonEntry.jsx + src/games/bridge-master/.
// Tahrir MANBAGA kiritiladi.
//
// Ko'prik quramiz! (Bridge Master, Junior GameLab), 1–2-sinf (6–8 yosh). LESSON_AUDIO (required: false) + useAudio([{ speechId }]): ovozni platforma ElevenLabs bilan o'zi yasaydi.
// O'yin ichida kalit, so'rov, tashqi manzil va o'zining audio fayli yo'q. Har bir gap — bir necha qayta ishlatiladigan bo'lak, platforma ularni ketma-ket o'ynaydi.
// Ovoz (VoiceLab): uz ${audio.speeches.find((s) => s.lang === "uz").voiceId}, ru ${audio.speeches.find((s) => s.lang === "ru").voiceId}. Tillar: uz, ru (${audio.speeches.length} ta nutq, ${chars} belgi).
// Yakunlash: JSX kontrakt v1 — onFinished({ contractVersion: 1, passed, results, analytics, meta }), birinchi chidagan ko'prikda bir marta.
`;
const file = header + body + "\nexport const LESSON_AUDIO = " + JSON.stringify(audio, null, 1) + ";\n";
const ast = parseAst(file);
const imports = ast.body.filter((n) => n.type === "ImportDeclaration").map((n) => n.source.value);
assert(imports.every((name) => name === "react" || name === "@lesson/runtime"));
for (const forbidden of ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon", "localStorage", "sessionStorage", "indexedDB", "createRoot", "speechSynthesis", "xi-api-key", "ELEVENLABS"])
  assert(!file.includes(forbidden), `The lesson file must not contain: ${forbidden}`);
const exportsOf = ast.body.flatMap((n) => (n.type === "ExportDefaultDeclaration" ? ["default"] : n.type === "ExportNamedDeclaration" ? (n.declaration?.declarations ?? []).map((d) => d.id.name) : []));
assert.deepEqual(exportsOf.sort(), ["LESSON_AUDIO", "default"]);
assert(Buffer.byteLength(file) <= 10 * 1024 * 1024);

const manifest = { format: "coddy-lesson", version: 1, runtimeVersion: 1, entry: "src/Lesson.jsx", languages: ["uz", "ru"], resources: { "lesson.analytics.json": "lesson.analytics.json" } };
const analytics = { schemaVersion: 1, screens: [{ screenIdx: 0, screenId: "s1", screenType: "game", scored: false, itemsTotal: 0 }] };
const json = (value) => JSON.stringify(value, null, 2) + "\n";
const files = [
  { name: "lesson.json", data: Buffer.from(json(manifest)) },
  { name: "lesson.analytics.json", data: Buffer.from(json(analytics)) },
  { name: "src/Lesson.jsx", data: Buffer.from(file) },
];
const folder = new URL("../delivery/lesson/", import.meta.url);
await mkdir(new URL("src/", folder), { recursive: true });
for (const { name, data } of files) await writeFile(new URL(name, folder), data);
await writeFile(new URL("../delivery/BridgeMasterLesson.zip", import.meta.url), createZip(files));
console.log(`Created delivery/BridgeMasterLesson.zip (src/Lesson.jsx ${Buffer.byteLength(file)} bytes, ${audio.speeches.length} speeches, ${chars} characters; react and @lesson/runtime external)`);
