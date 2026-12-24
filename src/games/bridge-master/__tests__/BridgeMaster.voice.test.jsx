// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import BridgeMaster from "../BridgeMaster.jsx";
import { uz } from "../i18n/uz.js";
import { voiceTexts } from "../i18n/voice.js";
import { solutions } from "./fixtures/solutions.js";
import { levels } from "../levels/index.js";
import { allSegments } from "../voice/segments.js";
import { introLine, lineText } from "../onboarding/voiceLines.js";

const makeVoice = () => ({ texts: voiceTexts.uz, speak: vi.fn(), cancel: vi.fn() });
const start = () => fireEvent.click(screen.getByRole("button", { name: "Boshlash" }));
const node = (id) => fireEvent.click(screen.getByRole("button", { name: `Nuqta ${id.toUpperCase()}`, exact: true }));
const connect = (pairs) => pairs.forEach(([a, b]) => { node(a); node(b); });
const go = () => screen.getByRole("button", { name: "Yurgizing" });
// Every piece the robot speaks must be on the list of recordable pieces, with exactly that text.
const known = allSegments("uz", levels);
const said = (voice) =>
  voice.speak.mock.calls.map(([line]) => {
    for (const { key, text } of line) expect(known.get(key), `unknown piece ${key}`).toBe(text);
    return lineText(line);
  });

// Reduced motion keeps the truck's test short enough for a unit test.
beforeEach(() => {
  window.matchMedia = (query) => ({ matches: query.includes("reduce"), addEventListener() {}, removeEventListener() {} });
});
afterEach(() => vi.useRealTimers());

it("the silent build shows no speaker button and starts with sound off", () => {
  const { container } = render(<BridgeMaster />);
  expect(container.querySelector(".voice-btn")).toBeNull();
  expect(screen.getByRole("button", { name: uz.soundOn })).toBeVisible();
});

it("welcomes the child with a speaker button and reads the idea of the game aloud", async () => {
  const voice = makeVoice();
  render(<BridgeMaster voice={voice} />);
  expect(screen.getByRole("button", { name: "Tinglash" })).toBeVisible();
  await waitFor(() => expect(said(voice)).toEqual([voiceTexts.uz.intro])); // automatic, once the player has tapped
  fireEvent.click(screen.getByRole("button", { name: "Tinglash" }));
  expect(said(voice)).toEqual([voiceTexts.uz.intro, voiceTexts.uz.intro]);
  expect(voice.speak).toHaveBeenLastCalledWith(introLine(voiceTexts.uz), { user: true }); // the tap is the user's action
});

it("says the robot's sentence with the stage number, then every new sentence once", async () => {
  const voice = makeVoice();
  render(<BridgeMaster voice={voice} />);
  start();
  await waitFor(() => expect(said(voice)).toContain("1-bosqich! Sariq nuqtani bosing!"));
  voice.speak.mockClear();
  node("a");
  await waitFor(() => expect(said(voice)).toEqual(["Endi B ni bosing!"]));
  // the speaker button in the bubble says it again, even though nothing changed
  fireEvent.click(screen.getByRole("button", { name: "Takrorlash" }));
  expect(said(voice).at(-1)).toBe("Endi B ni bosing!");
});

it("the sound button is the master switch: off means silent and quiet now", async () => {
  const voice = makeVoice();
  render(<BridgeMaster voice={voice} />);
  start();
  await waitFor(() => expect(voice.speak).toHaveBeenCalled());
  voice.speak.mockClear();
  fireEvent.click(screen.getByRole("button", { name: uz.soundOff }));
  expect(voice.cancel).toHaveBeenCalled();
  node("a");
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 400)); });
  expect(voice.speak).not.toHaveBeenCalled();
  // the speaker button still answers a tap while muted
  fireEvent.click(screen.getByRole("button", { name: "Takrorlash" }));
  expect(voice.speak).toHaveBeenCalledTimes(1);
});

it("congratulates a passed stage with its lesson and the stars, and can say it again", async () => {
  const voice = makeVoice();
  render(<BridgeMaster voice={voice} />);
  start();
  connect(solutions[0]);
  fireEvent.click(go());
  await screen.findByRole("dialog", { name: uz.success }, { timeout: 4000 });
  await waitFor(() => expect(said(voice).some((s) => s.includes(uz.levelSuccess["bridge-01"]))).toBe(true));
  const line = said(voice).find((s) => s.includes(uz.levelSuccess["bridge-01"]));
  expect(voiceTexts.uz.cheers.some((cheer) => line.startsWith(cheer))).toBe(true);
  expect(line).toContain("Ilk ko‘prigingizni qurdingiz! Siz 3 ta yulduz oldingiz!");
  voice.speak.mockClear();
  fireEvent.click(screen.getByRole("button", { name: "Takrorlash" }));
  expect(said(voice)).toEqual([line]);
}, 10000);

it("comforts the child when the bridge does not hold, and says what to fix", async () => {
  const voice = makeVoice();
  render(<BridgeMaster voice={voice} config={{ onboarding: false }} />);
  start();
  fireEvent.click(screen.getByRole("button", { name: "Tanaffus" }));
  fireEvent.click(screen.getByRole("button", { name: "Bosqichlar" }));
  fireEvent.click(screen.getByRole("button", { name: "2-bosqich: Tayanchli ko‘prik" }));
  fireEvent.click(go()); // nothing built: the truck cannot cross
  await screen.findByRole("dialog", { name: uz.failed }, { timeout: 4000 });
  const comforting = (s) => voiceTexts.uz.comfort.some((word) => s.startsWith(word));
  await waitFor(() => expect(said(voice).some(comforting)).toBe(true));
  const line = said(voice).find(comforting);
  expect(line).toContain(voiceTexts.uz.tryAgain);
  expect(line).not.toMatch(/xato|yomon|noto‘g‘ri/i); // no blame
}, 10000);

it("reads the star rules and the stage list, and falls silent when the game is closed", async () => {
  const voice = makeVoice();
  const { unmount } = render(<BridgeMaster voice={voice} />);
  start();
  fireEvent.click(screen.getByRole("button", { name: /Yulduzlarni qanday olasiz/ }));
  await waitFor(() => expect(said(voice).some((s) => s.startsWith("Yulduzlarni qanday olasiz?"))).toBe(true));
  fireEvent.click(screen.getByRole("button", { name: uz.starGuide.done }));
  expect(voice.cancel).toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Tanaffus" }));
  await waitFor(() => expect(said(voice)).toContain(`${uz.paused} ${uz.pausedBody}`));
  fireEvent.click(screen.getByRole("button", { name: "Bosqichlar" }));
  await waitFor(() => expect(said(voice)).toContain(`${uz.chooseLevel} ${uz.chooseLevelBody}`));
  voice.cancel.mockClear();
  unmount();
  expect(voice.cancel).toHaveBeenCalled();
});
